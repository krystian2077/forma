import { AccessibilityInfo } from 'react-native';

import { prepareDatabase } from './database';

const off = () => Promise.resolve(false);

// What a browser does not know about a person, and the app asks for.
Object.assign(AccessibilityInfo, { isDarkerSystemColorsEnabled: off });

// A pane that is not being painted gets no frames, and every animation would stand still.
const FRAME_MS = 16;
window.requestAnimationFrame = (draw) => window.setTimeout(() => draw(performance.now()), FRAME_MS);
window.cancelAnimationFrame = (frame) => window.clearTimeout(frame);

// Animations of the browser itself wait for being painted as well.
if (!new URLSearchParams(window.location.search).has('motion')) {
  const still = document.createElement('style');
  still.textContent = '* { animation-duration: 0s !important; animation-delay: 0s !important }';
  document.head.append(still);
}

// The engine starts asynchronously, the app opens its database synchronously.
void prepareDatabase().then(() => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('expo-router/entry-classic');
});
