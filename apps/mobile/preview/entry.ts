import { typography } from '@forma/design';
import { AccessibilityInfo, Dimensions } from 'react-native';

import { prepareDatabase } from './database';

interface ScaledFont {
  fontSize: number;
  letterSpacing: number;
  lineHeight?: number;
  maxFontSizeMultiplier?: number;
}

const off = () => Promise.resolve(false);

// What a browser does not know about a person, and the app asks for.
Object.assign(AccessibilityInfo, { isDarkerSystemColorsEnabled: off });

// A pane that is not being painted gets no frames, and every animation would stand still.
const FRAME_MS = 16;
window.requestAnimationFrame = (draw) => window.setTimeout(() => draw(performance.now()), FRAME_MS);
window.cancelAnimationFrame = (frame) => window.clearTimeout(frame);

// Animations of the browser itself wait for being painted as well.
const still = document.createElement('style');
still.textContent = `
  * { animation-duration: 0s !important; animation-delay: 0s !important }
  [style*='REA-ENTERING'] {
    position: relative !important; inset: auto !important;
    width: auto !important; height: auto !important;
  }
  [style*='REA-EXITING'] { display: none !important }
`;
document.head.append(still);

// `?text=1.4`: what the person chose in the settings of the phone. A browser cannot scale text alone.
const textScale = Number(new URLSearchParams(window.location.search).get('text') ?? 1);
for (const font of Object.values(typography) as ScaledFont[]) {
  const scale = Math.min(textScale, font.maxFontSizeMultiplier ?? textScale);
  font.fontSize *= scale;
  font.letterSpacing *= scale;
  if (font.lineHeight !== undefined) font.lineHeight *= scale;
}

// The app asks how large the text is.
const dimensionsOf = Dimensions.get.bind(Dimensions);
Dimensions.get = (which) => ({ ...dimensionsOf(which), fontScale: textScale });

// The engine starts asynchronously, the app opens its database synchronously.
void prepareDatabase().then(() => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('expo-router/entry-classic');
});
