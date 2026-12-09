import {
  getAppIconName,
  setAlternateAppIcon,
  supportsAlternateIcons,
} from 'expo-alternate-app-icons';

/** The accents of `packages/design`; blue is the icon of the app itself. */
type Accent = 'blue' | 'pink' | 'purple' | 'indigo' | 'mint' | 'green' | 'orange' | 'red';

const DEFAULT: Accent = 'blue';

/** As the config plugin names them: `assets/icons/pink.png` becomes "Pink". */
const iconOf = (accent: Accent): string | null =>
  accent === DEFAULT ? null : accent.charAt(0).toUpperCase() + accent.slice(1);

/**
 * Only after a tap of the person: iOS answers every change with its own alert, which cannot be
 * avoided (docs/06, R-201). Nothing happens when the icon is already the right one.
 */
export async function followAccent(accent: Accent, isOn: boolean): Promise<void> {
  if (!supportsAlternateIcons) return;
  const wanted = isOn ? iconOf(accent) : null;
  if (getAppIconName() === wanted) return;
  try {
    await setAlternateAppIcon(wanted);
  } catch {
    // The icon stays as it was; nothing else depends on it.
  }
}
