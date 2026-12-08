import { contrast, darken, lighten, withAlpha, type Hex } from './color';

export const ACCENT_NAMES = [
  'blue',
  'pink',
  'purple',
  'indigo',
  'mint',
  'green',
  'orange',
  'red',
] as const;

export type AccentName = (typeof ACCENT_NAMES)[number];

export const DEFAULT_ACCENT: AccentName = 'blue';

interface AccentDefinition {
  readonly base: Hex;
  readonly onAccent: Hex;
  /** Bright accents are darkened in the light theme (docs/03 §2.1). */
  readonly isBright: boolean;
}

const LIGHT_THEME_DARKENING = 0.25;
const WHITE = '#FFFFFF';
const INK = '#0A0A0A';

const DEFINITIONS: Readonly<Record<AccentName, AccentDefinition>> = {
  blue: { base: '#3D7BFF', onAccent: WHITE, isBright: false },
  pink: { base: '#FF4F8B', onAccent: WHITE, isBright: false },
  purple: { base: '#9B7BFF', onAccent: WHITE, isBright: false },
  indigo: { base: '#5E5CE6', onAccent: WHITE, isBright: false },
  mint: { base: '#63E6E2', onAccent: INK, isBright: true },
  green: { base: '#2FD8A0', onAccent: INK, isBright: true },
  orange: { base: '#FF9F0A', onAccent: INK, isBright: true },
  red: { base: '#FF453A', onAccent: WHITE, isBright: false },
};

export interface AccentColors {
  readonly accent: Hex;
  readonly onAccent: Hex;
  readonly accentTint: Hex;
  readonly accentTintStrong: Hex;
  readonly accentGlow: Hex;
  readonly accentSoft: Hex;
  /** Washes a card from its corner (UdostepnijPlan). */
  readonly accentWash: Hex;
  readonly accentMuted: Hex;
  readonly accentMutedStrong: Hex;
  readonly accentInProgress: Hex;
  readonly accentChartFill: Hex;
}

const ALPHA = {
  tint: 0x26 / 255,
  tintStrong: 0x38 / 255,
  glow: 0x29 / 255,
  soft: 0x66 / 255,
  wash: 0x40 / 255,
  muted: 0x55 / 255,
  mutedStrong: 0x88 / 255,
  inProgress: 0.45,
  chartFill: 0.13,
} as const;

const derive = (accent: Hex, onAccent: Hex): AccentColors => ({
  accent,
  onAccent,
  accentTint: withAlpha(accent, ALPHA.tint),
  accentTintStrong: withAlpha(accent, ALPHA.tintStrong),
  accentGlow: withAlpha(accent, ALPHA.glow),
  accentSoft: withAlpha(accent, ALPHA.soft),
  accentWash: withAlpha(accent, ALPHA.wash),
  accentMuted: withAlpha(accent, ALPHA.muted),
  accentMutedStrong: withAlpha(accent, ALPHA.mutedStrong),
  accentInProgress: withAlpha(accent, ALPHA.inProgress),
  accentChartFill: withAlpha(accent, ALPHA.chartFill),
});

export function accentColors(name: AccentName, scheme: 'dark' | 'light'): AccentColors {
  const { base, onAccent, isBright } = DEFINITIONS[name];
  const accent = scheme === 'light' && isBright ? darken(base, LIGHT_THEME_DARKENING) : base;
  return derive(accent, onAccent);
}

/** WCAG 2 for text. */
const LEGIBLE = 4.5;
const STEP = 0.04;
const MOST_STEPS = 25;

/** The label that reads better on this accent: white or ink. */
const labelFor = (accent: Hex): Hex =>
  contrast(WHITE, accent) >= contrast(INK, accent) ? WHITE : INK;

/**
 * For "Increase Contrast" of iOS: the accent moved, in its own hue, until it reads as text on the
 * background (4.5:1), with the label that reads on it. The palette as approved stays for everyone else.
 */
export function legibleAccentColors(
  name: AccentName,
  scheme: 'dark' | 'light',
  backgrounds: readonly Hex[],
): AccentColors {
  let { accent } = accentColors(name, scheme);
  const move = scheme === 'light' ? darken : lighten;
  // Against the background and the cards on it, whichever is the hardest.
  const least = (color: Hex) => Math.min(...backgrounds.map((one) => contrast(color, one)));
  for (let step = 0; step < MOST_STEPS && least(accent) < LEGIBLE; step += 1) {
    accent = move(accent, STEP);
  }
  // Whichever reads better: for the eight accents one of white and ink always does (tested).
  return derive(accent, labelFor(accent));
}
