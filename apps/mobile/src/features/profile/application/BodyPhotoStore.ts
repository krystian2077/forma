import type { IdGenerator } from '@/core/application/IdGenerator';

import type { BodyPhoto, Pose } from '../domain/bodyPhoto';

export type PhotoSource = 'camera' | 'library';

/** What the system picker gave: a temporary file, nothing, or no permission for the camera. */
export type Picked =
  | { readonly kind: 'picked'; readonly uri: string }
  | { readonly kind: 'canceled' }
  | { readonly kind: 'denied' };

export interface PhotoPicker {
  pick(source: PhotoSource): Promise<Picked>;
}

/** Files of the app on this phone; nothing here is ever sent anywhere. */
export interface PhotoFiles {
  /** Copies a temporary file in and returns its name among the photos of the account. */
  keep(temporary: string, id: string): Promise<string>;
  /** Where the file is now: iOS moves the folder of the app with every update. */
  uriOf(file: string): string;
  remove(file: string): void;
  /** Every photo of the account, when the account leaves the phone. */
  removeAll(): void;
}

/** A row of a photo: the name of its file, never a path that an update would break. */
export interface StoredPhoto {
  readonly id: string;
  readonly date: string;
  readonly file: string;
  readonly pose: Pose;
}

/** Local rows only: body photos are never queued for the server. */
export interface BodyPhotoRepository {
  /** The oldest first. */
  all(): readonly StoredPhoto[];
  insert(photo: StoredPhoto): void;
  setPose(id: string, pose: Pose): void;
  remove(id: string): void;
}

export type Added = 'added' | 'canceled' | 'denied' | 'failed';

interface Dependencies {
  readonly repository: BodyPhotoRepository;
  readonly files: PhotoFiles;
  readonly picker: PhotoPicker;
  readonly ids: IdGenerator;
  /** YYYY-MM-DD on this phone. */
  readonly today: () => string;
}

/** Zdjęcia sylwetki (C5): taken or picked, kept as files of the app, compared within a pose. */
export class BodyPhotoStore {
  private readonly listeners = new Set<() => void>();
  private photos: readonly BodyPhoto[] | null = null;

  constructor(private readonly deps: Dependencies) {}

  /** The oldest first; the same array until something changes. */
  readonly all = (): readonly BodyPhoto[] =>
    (this.photos ??= this.deps.repository
      .all()
      .map(({ file, ...photo }) => ({ ...photo, uri: this.deps.files.uriOf(file) })));

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  async add(source: PhotoSource, pose: Pose): Promise<Added> {
    const picked = await this.deps.picker.pick(source);
    if (picked.kind !== 'picked') return picked.kind;
    const id = this.deps.ids.next();
    let file: string;
    try {
      file = await this.deps.files.keep(picked.uri, id);
    } catch {
      return 'failed';
    }
    this.deps.repository.insert({ id, date: this.deps.today(), file, pose });
    this.changed();
    return 'added';
  }

  setPose(id: string, pose: Pose): void {
    this.deps.repository.setPose(id, pose);
    this.changed();
  }

  remove(id: string): void {
    const photo = this.deps.repository.all().find((one) => one.id === id);
    if (!photo) return;
    this.deps.repository.remove(id);
    this.deps.files.remove(photo.file);
    this.changed();
  }

  /** The rows go with the database file; the photos have to be removed on their own. */
  erase(): void {
    this.deps.files.removeAll();
  }

  private changed(): void {
    this.photos = null;
    this.listeners.forEach((listener) => listener());
  }
}
