import {
  ACCENT_NAMES,
  MIN_FONT_SIZE,
  accentColors,
  contrast,
  createTheme,
  darken,
  palettes,
  recordColor,
  typography,
  withAlpha,
  type AccentName,
  type Hex,
  type ThemeColors,
} from './index';

const BACKGROUNDS = ['black', 'graphite', 'light'] as const;
const TEXT_CONTRAST = 4.5;
const GRAPHIC_CONTRAST = 3;

describe('color math', () => {
  it('writes opacity the way the mockup does', () => {
    expect(withAlpha('#3D7BFF', 0.15)).toBe('#3D7BFF26');
  });

  it('matches the WCAG reference values', () => {
    expect(contrast('#FFFFFF', '#000000')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
  });

  it('darkens proportionally', () => {
    expect(darken('#FF8000', 0.25)).toBe('#BF6000');
  });
});

describe('themes', () => {
  it('define the same tokens in every background', () => {
    const keys = Object.keys(palettes.black).sort();
    for (const name of BACKGROUNDS) expect(Object.keys(palettes[name]).sort()).toEqual(keys);
  });

  it.each(BACKGROUNDS)('%s resolves every accent', (background) => {
    for (const accent of ACCENT_NAMES) {
      const { colors } = createTheme({ accent, background });
      expect(Object.values(colors).every(Boolean)).toBe(true);
    }
  });

  it('only darkens bright accents, and only in the light theme', () => {
    expect(accentColors('orange', 'dark').accent).toBe('#FF9F0A');
    expect(accentColors('orange', 'light').accent).toBe('#BF7708');
    expect(accentColors('blue', 'light').accent).toBe('#3D7BFF');
  });

  it('keeps records distinguishable from a pink accent', () => {
    expect(recordColor('pink')).toBe('#FF9F0A');
    expect(recordColor('blue')).toBe('#FF4F8B');
  });
});

describe('contrast of text', () => {
  // Cards of every palette are solid colors, as the accent check above reads them.
  const surfaces = ({ bg, card }: ThemeColors): Hex[] => [bg, ...(card as readonly Hex[])];

  it.each(BACKGROUNDS)('secondary text reads at 4.5:1, tertiary at 3:1, on %s', (background) => {
    const { colors } = createTheme({ accent: 'blue', background });
    for (const surface of surfaces(colors)) {
      expect(contrast(colors.textSecondary, surface)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
      expect(contrast(colors.textTertiary, surface)).toBeGreaterThanOrEqual(GRAPHIC_CONTRAST);
    }
  });

  it.each(BACKGROUNDS)('with "Increase Contrast" every text reads at 4.5:1 on %s', (background) => {
    const { colors } = createTheme({ accent: 'blue', background }, true);
    for (const surface of surfaces(colors))
      for (const text of [colors.text, colors.textSecondary, colors.textTertiary])
        expect(contrast(text, surface)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
  });

  it('keeps fields of the light theme visible on the background and on cards', () => {
    const { fill1, bg, card } = palettes.light;
    expect(contrast(fill1, bg)).toBeGreaterThanOrEqual(1.1);
    expect(contrast(fill1, card[0])).toBeGreaterThanOrEqual(1.2);
  });
});

describe('contrast', () => {
  it.each(ACCENT_NAMES)('%s is a legible graphic on both dark backgrounds', (name) => {
    const { accent } = accentColors(name, 'dark');
    expect(contrast(accent, palettes.black.bg)).toBeGreaterThanOrEqual(GRAPHIC_CONTRAST);
    expect(contrast(accent, palettes.graphite.bg)).toBeGreaterThanOrEqual(GRAPHIC_CONTRAST);
  });

  it.each(ACCENT_NAMES)('%s reads at 4.5:1 everywhere with "Increase Contrast"', (name) => {
    for (const background of ['black', 'graphite', 'light'] as const) {
      const { colors } = createTheme({ accent: name, background }, true);
      for (const surface of [colors.bg, ...colors.card] as Hex[])
        expect(contrast(colors.accent, surface)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
      expect(contrast(colors.onAccent, colors.accent)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
    }
  });

  // Known gaps in the approved palette. A new gap, or a fixed one, must update this list.
  it('lists accents that miss 4.5:1, so the palette cannot get worse unnoticed', () => {
    const misses = (check: (name: AccentName) => number) =>
      ACCENT_NAMES.filter((name) => check(name) < TEXT_CONTRAST);
    const dark = (name: AccentName) => accentColors(name, 'dark');
    const light = (name: AccentName) => accentColors(name, 'light');

    expect({
      accentOnBlack: misses((n) => contrast(dark(n).accent, palettes.black.bg)),
      accentOnGraphite: misses((n) => contrast(dark(n).accent, palettes.graphite.bg)),
      labelOnAccent: misses((n) => contrast(dark(n).onAccent, dark(n).accent)),
      accentOnLight: misses((n) => contrast(light(n).accent, palettes.light.bg)),
    }).toMatchInlineSnapshot(`
      {
        "accentOnBlack": [
          "indigo",
        ],
        "accentOnGraphite": [
          "indigo",
        ],
        "accentOnLight": [
          "blue",
          "pink",
          "purple",
          "mint",
          "green",
          "orange",
          "red",
        ],
        "labelOnAccent": [
          "blue",
          "pink",
          "purple",
          "red",
        ],
      }
    `);
  });
});

describe('typography', () => {
  it.each(Object.entries(typography))('%s is never smaller than the minimum', (_, token) => {
    expect(token.fontSize).toBeGreaterThanOrEqual(MIN_FONT_SIZE);
    expect(token.lineHeight).toBeGreaterThanOrEqual(token.fontSize);
  });

  it('converts tracking from em to points', () => {
    expect(typography.largeTitle.letterSpacing).toBe(-1.02);
    expect(typography.title1.letterSpacing).toBe(-0.9);
  });
});
