import type { ModuleLine, ModuleManifest, Preset, SlotName, Stage } from './ModuleManifest';
import type { ComponentType } from 'react';

import type { ModuleId } from '@/core/domain/ModuleId';

export interface ModuleFlags {
  getFlag(key: string): boolean | undefined;
  setFlag(key: string, value: boolean): void;
}

interface ModulesDependencies {
  readonly manifests: readonly ModuleManifest[];
  readonly released: readonly Stage[];
  readonly flags: ModuleFlags;
}

interface Contribution {
  readonly id: ModuleId;
  readonly Component: ComponentType;
}

const PRESETS: readonly Preset[] = ['simple', 'gym', 'all'];
const keyOf = (id: ModuleId) => `modules.${id}`;

/** Which modules exist, which are on, and what they add to the screens. */
export class Modules {
  constructor(private readonly deps: ModulesDependencies) {}

  /** In the order of the registry, without those that are not finished yet. */
  available(): readonly ModuleManifest[] {
    return this.deps.manifests.filter(({ stage }) => this.deps.released.includes(stage));
  }

  /** On, released and with everything it stands on. */
  isActive(id: ModuleId): boolean {
    const manifest = this.available().find((candidate) => candidate.id === id);
    if (!manifest || !this.isOn(manifest)) return false;
    return (manifest.requires ?? []).every((required) => this.isActive(required));
  }

  /** Switching off keeps the data, and the switches of modules that depended on this one. */
  setOn(id: ModuleId, isOn: boolean): void {
    if (isOn) this.manifestOf(id).requires?.forEach((required) => this.setOn(required, true));
    this.deps.flags.setFlag(keyOf(id), isOn);
  }

  applyPreset(preset: Preset): void {
    // What is not finished stays untouched: a new module is always off (docs/06 §1).
    for (const { id, presets } of this.available()) {
      this.deps.flags.setFlag(keyOf(id), presets.includes(preset));
    }
  }

  /** Only those that differ, as long as many modules are not finished yet. */
  presets(): readonly Preset[] {
    const contents = (preset: Preset) =>
      this.available()
        .filter(({ presets }) => presets.includes(preset))
        .map(({ id }) => id)
        .join();
    return PRESETS.filter(
      (preset, index) =>
        PRESETS.findIndex((other) => contents(other) === contents(preset)) === index,
    );
  }

  /** What a preset would switch, of what there is. */
  changesOf(preset: Preset): {
    readonly on: readonly ModuleId[];
    readonly off: readonly ModuleId[];
  } {
    const changing = this.available().filter(
      (manifest) => this.isOn(manifest) !== manifest.presets.includes(preset),
    );
    const [on, off] = [true, false].map((isIn) =>
      changing.filter(({ presets }) => presets.includes(preset) === isIn).map(({ id }) => id),
    );
    return { on: on ?? [], off: off ?? [] };
  }

  /** Null for an arrangement of the person's own. Modules nobody can see do not count. */
  currentPreset(): Preset | null {
    const manifests = this.available();
    const matches = (preset: Preset) =>
      manifests.every((manifest) => this.isOn(manifest) === manifest.presets.includes(preset));
    return PRESETS.find(matches) ?? null;
  }

  contributions(slot: SlotName): readonly Contribution[] {
    return this.available().flatMap(({ id, slots }) => {
      const Component = slots?.[slot];
      return Component && this.isActive(id) ? [{ id, Component }] : [];
    });
  }

  /** Lines of the day of the modules that are on, the first to speak first. */
  lines(): readonly (ModuleLine & { readonly id: ModuleId })[] {
    return this.available()
      .flatMap(({ id, line }) => (line && this.isActive(id) ? [{ id, ...line }] : []))
      .sort((a, b) => a.order - b.order);
  }

  private isOn({ id, isOnByDefault }: ModuleManifest): boolean {
    return this.deps.flags.getFlag(keyOf(id)) ?? isOnByDefault;
  }

  private manifestOf(id: ModuleId): ModuleManifest {
    const manifest = this.deps.manifests.find((candidate) => candidate.id === id);
    if (!manifest) throw new Error(`Module ${id} is not registered`);
    return manifest;
  }
}
