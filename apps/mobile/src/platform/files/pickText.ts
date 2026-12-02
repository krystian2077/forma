import { File } from 'expo-file-system';

/** The text of a file the person picks; null when they changed their mind. */
export async function pickText(): Promise<string | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json'] });
  if (picked.canceled) return null;
  return picked.result.text();
}
