/** Two optical cuts: the mockup's variable Inter switches to Display shapes at large sizes. */
export const fontFamily = {
  regular: 'FormaInter-Regular',
  medium: 'FormaInter-Medium',
  semiBold: 'FormaInter-SemiBold',
  bold: 'FormaInter-Bold',
  extraBold: 'FormaInter-ExtraBold',
  displaySemiBold: 'FormaInterDisplay-SemiBold',
  displayBold: 'FormaInterDisplay-Bold',
} as const;

export type FontFamily = (typeof fontFamily)[keyof typeof fontFamily];

export interface TextStyleToken {
  readonly fontFamily: FontFamily;
  readonly fontSize: number;
  /** In points, as React Native expects: em × fontSize. */
  readonly letterSpacing: number;
  readonly lineHeight: number;
  readonly maxFontSizeMultiplier?: number;
}

interface StyleSpec {
  readonly size: number;
  readonly family: FontFamily;
  readonly em?: number;
  readonly lineHeightRatio?: number;
  readonly maxScale?: number;
}

/** Inter's own ascent + descent, used by browsers for `line-height: normal`. */
const NORMAL_LINE_HEIGHT = 1.21;
const PARAGRAPH_LINE_HEIGHT = 1.45;
const LARGE_TEXT_MAX_SCALE = 1.35;

export const MIN_FONT_SIZE = 11;

function style({ size, family, em = 0, lineHeightRatio, maxScale }: StyleSpec): TextStyleToken {
  return {
    fontFamily: family,
    fontSize: size,
    letterSpacing: Math.round(em * size * 100) / 100,
    lineHeight: Math.round(size * (lineHeightRatio ?? NORMAL_LINE_HEIGHT)),
    ...(maxScale === undefined ? {} : { maxFontSizeMultiplier: maxScale }),
  };
}

const f = fontFamily;

export const typography = {
  display: style({ size: 44, family: f.extraBold, em: -0.02, maxScale: LARGE_TEXT_MAX_SCALE }),
  largeTitle: style({ size: 34, family: f.displayBold, em: -0.03, maxScale: LARGE_TEXT_MAX_SCALE }),
  title1: style({ size: 30, family: f.displayBold, em: -0.03 }),
  title2: style({ size: 26, family: f.displayBold, em: -0.03 }),
  title2Small: style({ size: 24, family: f.displayBold, em: -0.02 }),
  title3: style({ size: 22, family: f.displayBold, em: -0.02 }),
  headline: style({ size: 18, family: f.bold, em: -0.02 }),
  /** What was said aloud, in quotes (Glos). */
  quote: style({ size: 20, family: f.semiBold, em: -0.02 }),
  body: style({ size: 17, family: f.semiBold }),
  lead: style({ size: 17, family: f.regular }),
  bodyRow: style({ size: 16, family: f.medium }),
  bodyRowStrong: style({ size: 16, family: f.semiBold }),
  subhead: style({ size: 15, family: f.regular }),
  subheadStrong: style({ size: 15, family: f.semiBold }),
  paragraph: style({ size: 15, family: f.regular, lineHeightRatio: PARAGRAPH_LINE_HEIGHT }),
  detail: style({ size: 14, family: f.regular, lineHeightRatio: 1.4 }),
  callout: style({ size: 14, family: f.medium }),
  calloutStrong: style({ size: 14, family: f.semiBold }),
  footnote: style({ size: 13, family: f.regular }),
  footnoteStrong: style({ size: 13, family: f.semiBold }),
  caption: style({ size: 12, family: f.medium }),
  captionStrong: style({ size: 12, family: f.semiBold }),
  captionCaps: style({ size: 12, family: f.semiBold, em: 0.06 }),
  eyebrowCaps: style({ size: 12, family: f.semiBold, em: 0.08 }),
  micro: style({ size: 11, family: f.semiBold }),
  setValueSide: style({ size: 20, family: f.displaySemiBold, maxScale: LARGE_TEXT_MAX_SCALE }),
  setValue: style({ size: 22, family: f.displaySemiBold, maxScale: LARGE_TEXT_MAX_SCALE }),
  keypad: style({ size: 22, family: f.medium }),
  timer: style({ size: 64, family: f.displayBold, maxScale: LARGE_TEXT_MAX_SCALE }),
} as const satisfies Record<string, TextStyleToken>;

export type TextVariant = keyof typeof typography;
