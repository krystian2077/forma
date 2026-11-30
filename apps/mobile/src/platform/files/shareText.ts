import { File, Paths } from 'expo-file-system';
import { Share } from 'react-native';

/** Opens the share sheet of the system with a file. Nothing leaves the phone by itself. */
export async function shareText(name: string, text: string): Promise<void> {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(text);
  await Share.share({ url: file.uri });
}
