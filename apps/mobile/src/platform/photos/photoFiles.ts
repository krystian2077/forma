import { Directory, File, Paths } from 'expo-file-system';

/** Fits the PhotoFiles port of the profile; the platform knows no features. */
export interface AppPhotoFiles {
  keep(temporary: string, id: string): Promise<string>;
  uriOf(file: string): string;
  remove(file: string): void;
  removeAll(): void;
}

const EXTENSION = /\.(jpe?g|png|heic)$/i;

/**
 * One folder of the app per account (like its database, ADR 0034). Documents are not cleared by
 * the system; they are part of the phone's own encrypted backup, and never of anything Forma sends
 * (R-192).
 */
export function createPhotoFiles(userId: string): AppPhotoFiles {
  const folder = new Directory(Paths.document, 'body-photos', userId);
  return {
    async keep(temporary, id) {
      folder.create({ intermediates: true, idempotent: true });
      const extension = EXTENSION.exec(temporary)?.[0].toLowerCase() ?? '.jpg';
      const kept = new File(folder, `${id}${extension}`);
      await new File(temporary).copy(kept);
      return kept.name;
    },
    // iOS gives the app a new container path with every update: only the name is stored.
    uriOf: (file) => new File(folder, file).uri,
    remove(name) {
      const file = new File(folder, name);
      if (file.exists) file.delete();
    },
    removeAll() {
      if (folder.exists) folder.delete();
    },
  };
}
