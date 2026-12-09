import type { Hex } from './color';

type Color = Hex | `rgba(${string})` | 'transparent';
export type Gradient = readonly [Color, Color];

export interface Palette {
  readonly bg: Hex;
  readonly bgTransparent: Color;
  /** Background at 85%, the middle stop of the fade under the tab bar. */
  readonly bgFade: Color;
  readonly card: Gradient;
  readonly cardBorder: Color;
  readonly cardBorderHighContrast: Color;
  readonly cardHighlight: Color;
  readonly fill1: Hex;
  readonly fill2: Hex;
  readonly fill3: Hex;
  readonly keyPressed: Hex;
  readonly separator: Hex;
  readonly sheet: Hex;
  readonly sheetBorder: Color;
  readonly sheetHandle: Hex;
  readonly scrim: Color;
  readonly glass: Color;
  readonly glassBorder: Color;
  readonly glassHighlight: Color;
  readonly tabBar: Color;
  readonly tabBarBorder: Color;
  readonly tabBarHighlight: Color;
  readonly tabBarActive: Color;
  readonly tabBarInactive: Hex;
  readonly tabBarShadow: Color;
  readonly exerciseThumb: Gradient;
  readonly exerciseThumbBorder: Color;
  readonly text: Hex;
  readonly textSecondary: Hex;
  readonly textTertiary: Hex;
  readonly textQuaternary: Hex;
  readonly textOnCardDim: Hex;
  readonly textBody2: Hex;
}

const DARK_SHARED = {
  cardBorder: 'rgba(255,255,255,0.07)',
  cardBorderHighContrast: 'rgba(255,255,255,0.18)',
  cardHighlight: 'rgba(255,255,255,0.06)',
  keyPressed: '#2C2C2E',
  sheetBorder: 'rgba(255,255,255,0.1)',
  sheetHandle: '#48484A',
  scrim: 'rgba(0,0,0,0.5)',
  glass: 'rgba(120,120,128,0.18)',
  glassBorder: 'rgba(255,255,255,0.12)',
  glassHighlight: 'rgba(255,255,255,0.12)',
  tabBar: 'rgba(44,44,48,0.62)',
  tabBarBorder: 'rgba(255,255,255,0.18)',
  tabBarHighlight: 'rgba(255,255,255,0.14)',
  tabBarActive: 'rgba(255,255,255,0.09)',
  tabBarInactive: '#8E8E93',
  tabBarShadow: 'rgba(0,0,0,0.55)',
  exerciseThumb: ['#1A1A1D', '#111113'],
  exerciseThumbBorder: 'rgba(255,255,255,0.08)',
  text: '#FFFFFF',
  textSecondary: '#8E8E93',
  // 3:1 on every dark surface (#636366 of the mock-up fell to 2.8 on graphite cards).
  textTertiary: '#707075',
  textQuaternary: '#48484A',
  textOnCardDim: '#C7C7CC',
  textBody2: '#E5E5EA',
} as const;

export const palettes = {
  black: {
    ...DARK_SHARED,
    bg: '#000000',
    bgTransparent: 'rgba(0,0,0,0)',
    bgFade: 'rgba(0,0,0,0.85)',
    card: ['#161618', '#0F0F11'],
    fill1: '#1C1C1E',
    fill2: '#2C2C2E',
    fill3: '#3A3A3C',
    separator: '#232326',
    sheet: '#111113',
  },
  graphite: {
    ...DARK_SHARED,
    bg: '#111113',
    bgTransparent: 'rgba(17,17,19,0)',
    bgFade: 'rgba(17,17,19,0.85)',
    card: ['#1E1E21', '#18181B'],
    fill1: '#26262A',
    fill2: '#323236',
    fill3: '#3F3F44',
    separator: '#2A2A2E',
    sheet: '#1C1C1E',
  },
  // docs/03 §2.6 fixes the surfaces and text; glass and sheet values are working decisions.
  light: {
    bg: '#F2F2F7',
    bgTransparent: 'rgba(242,242,247,0)',
    bgFade: 'rgba(242,242,247,0.85)',
    card: ['#FFFFFF', '#FFFFFF'],
    cardBorder: 'rgba(0,0,0,0.06)',
    cardBorderHighContrast: 'rgba(0,0,0,0.3)',
    cardHighlight: 'transparent',
    // #EDEDF0 of docs/03 was 1.05:1 against the background: fields and keys disappeared.
    fill1: '#E5E5EA',
    fill2: '#DCDCE1',
    fill3: '#C7C7CC',
    keyPressed: '#D1D1D6',
    separator: '#E5E5EA',
    sheet: '#F2F2F7',
    sheetBorder: 'rgba(0,0,0,0.06)',
    sheetHandle: '#C7C7CC',
    scrim: 'rgba(0,0,0,0.5)',
    glass: 'rgba(120,120,128,0.12)',
    glassBorder: 'rgba(0,0,0,0.06)',
    glassHighlight: 'rgba(255,255,255,0.5)',
    tabBar: 'rgba(255,255,255,0.72)',
    tabBarBorder: 'rgba(0,0,0,0.08)',
    tabBarHighlight: 'rgba(255,255,255,0.8)',
    tabBarActive: 'rgba(0,0,0,0.06)',
    tabBarInactive: '#8E8E93',
    tabBarShadow: 'rgba(0,0,0,0.16)',
    exerciseThumb: ['#F7F7FA', '#EDEDF0'],
    exerciseThumbBorder: 'rgba(0,0,0,0.06)',
    text: '#000000',
    // 4.5:1 and 3:1 on the background and cards; the dark grey of iOS reads at 2.9:1 here.
    textSecondary: '#636366',
    textTertiary: '#7E7E83',
    textQuaternary: '#C7C7CC',
    textOnCardDim: '#3A3A3C',
    textBody2: '#1C1C1E',
  },
} as const satisfies Record<string, Palette>;

export type BackgroundName = keyof typeof palettes;

/** iOS "Increase Contrast": the quieter texts read at 4.5:1 on every surface too. */
export const legibleText = {
  dark: { textSecondary: '#AEAEB2', textTertiary: '#98989D' },
  light: { textSecondary: '#48484D', textTertiary: '#5C5C61' },
} as const satisfies Record<'dark' | 'light', Pick<Palette, 'textSecondary' | 'textTertiary'>>;

/** Icon tiles in Settings (docs/03 §2.5). `null` follows the chosen accent. */
export const settingsIconColors = {
  appearance: null,
  modules: '#5E5CE6',
  haptics: '#FF6482',
  language: '#22C3E6',
  start: null,
  keepAwake: '#FFB340',
  warmup: '#FF4D5E',
  supersets: '#9B7BFF',
  units: '#2FD8A0',
  rest: '#FF8A3D',
  summary: '#2FD8A0',
  reminders: '#FF4F8B',
  watch: '#3A3A3C',
  accessibility: '#636366',
  account: '#3D7BFF',
  help: '#30C77B',
} as const;

export const semanticColors = {
  success: '#30D158',
  warning: '#FF9F0A',
  danger: '#FF453A',
  heart: '#FF4D5E',
  white: '#FFFFFF',
} as const;

/** A code is read by cameras: black on white in every theme. */
export const codeColors = {
  ink: '#000000',
  paper: '#FFFFFF',
} as const;

const RECORD = '#FF4F8B';

/** Records are pink, unless pink already is the accent: they must stand out. */
export const recordColor = (accentName: string): Hex =>
  accentName === 'pink' ? semanticColors.warning : RECORD;
