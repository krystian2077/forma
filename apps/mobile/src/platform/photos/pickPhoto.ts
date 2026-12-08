import {
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
  type ImagePickerOptions,
} from 'expo-image-picker';

/** Fits the PhotoPicker port of the profile; the platform knows no features. */
export type Picked =
  | { readonly kind: 'picked'; readonly uri: string }
  | { readonly kind: 'canceled' }
  | { readonly kind: 'denied' };

/** Sharp enough to compare, a third of the size of the original. */
const OPTIONS: ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8, exif: false };

/**
 * The system camera, or the system picker: it shows only the photos the person chooses, so the
 * library needs no permission. The camera asks once, when the person first taps it.
 */
export const imagePicker = {
  async pick(source: 'camera' | 'library'): Promise<Picked> {
    if (source === 'camera' && !(await requestCameraPermissionsAsync()).granted) {
      return { kind: 'denied' };
    }
    const result = await (source === 'camera' ? launchCameraAsync : launchImageLibraryAsync)(
      OPTIONS,
    );
    const uri = result.canceled ? undefined : result.assets[0]?.uri;
    return uri ? { kind: 'picked', uri } : { kind: 'canceled' };
  },
};
