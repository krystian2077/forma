import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';

import type { ModuleId } from '@/core/domain/ModuleId';
import { useSettings } from '@/features/settings';
import type { SlotName } from '@/modules/contract/ModuleManifest';
import type { Modules } from '@/modules/contract/Modules';

// The registry arrives from the root: importing it here would let the core reach every module.
const ModulesContext = createContext<Modules | null>(null);

interface ModulesProviderProps {
  readonly modules: Modules;
  readonly children: ReactNode;
}

export const ModulesProvider = ({ modules, children }: ModulesProviderProps) => (
  <ModulesContext value={modules}>{children}</ModulesContext>
);

export function useModules(): Modules {
  const modules = useContext(ModulesContext);
  if (!modules) throw new Error('useModules needs a ModulesProvider above');
  return modules;
}

interface ModuleControls {
  readonly isEnabled: boolean;
  readonly setEnabled: (isEnabled: boolean) => void;
}

export function useModule(id: ModuleId): ModuleControls {
  const modules = useModules();
  const isEnabled = useSyncExternalStore(useSettings().subscribe, () => modules.isActive(id));
  return { isEnabled, setEnabled: (next) => modules.setOn(id, next) };
}

interface ModuleGateProps {
  readonly id: ModuleId;
  readonly children: ReactNode;
}

/** A module that is off disappears: it is not dimmed and takes no space (docs/01). */
export const ModuleGate = ({ id, children }: ModuleGateProps) =>
  useModule(id).isEnabled ? children : null;

/** How many modules fill a place now. */
export function useContributions(name: SlotName): number {
  const modules = useModules();
  return useSyncExternalStore(useSettings().subscribe, () => modules.contributions(name).length);
}

/** A place in the core that modules fill. */
export function Slot({ name }: { readonly name: SlotName }) {
  const modules = useModules();
  const ids = useSyncExternalStore(useSettings().subscribe, () =>
    modules
      .contributions(name)
      .map(({ id }) => id)
      .join(),
  );
  if (!ids) return null;
  return modules.contributions(name).map(({ id, Component }) => <Component key={id} />);
}
