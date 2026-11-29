import type { FontFamily } from '@forma/design';
import type { FontSource } from 'expo-font';

export const fonts: Record<FontFamily, FontSource> = {
  'FormaInter-Regular': require('@assets/fonts/FormaInter-Regular.ttf'),
  'FormaInter-Medium': require('@assets/fonts/FormaInter-Medium.ttf'),
  'FormaInter-SemiBold': require('@assets/fonts/FormaInter-SemiBold.ttf'),
  'FormaInter-Bold': require('@assets/fonts/FormaInter-Bold.ttf'),
  'FormaInter-ExtraBold': require('@assets/fonts/FormaInter-ExtraBold.ttf'),
  'FormaInterDisplay-SemiBold': require('@assets/fonts/FormaInterDisplay-SemiBold.ttf'),
  'FormaInterDisplay-Bold': require('@assets/fonts/FormaInterDisplay-Bold.ttf'),
};
