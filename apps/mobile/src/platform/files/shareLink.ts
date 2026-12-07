import { setStringAsync } from 'expo-clipboard';
import { Share } from 'react-native';

/** Whether the text is on the clipboard; a failure only means no confirmation is shown. */
export async function copyText(text: string): Promise<boolean> {
  try {
    return await setStringAsync(text);
  } catch {
    return false;
  }
}

/**
 * The share sheet of the system with a link; Messages and Mail show its preview.
 * Whether it opened: the link stays on screen to copy if it did not.
 */
export async function shareLink(url: string, message: string): Promise<boolean> {
  try {
    await Share.share({ message, url });
    return true;
  } catch {
    return false;
  }
}
