/** Small, dependency-free color math shared by the tokens, their tests and the web panel. */
export type Hex = `#${string}`;

interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

const CHANNEL_MAX = 255;

export function toRgb(hex: Hex): Rgb {
  const channel = (from: number): number => Number.parseInt(hex.slice(from, from + 2), 16);
  return { r: channel(1), g: channel(3), b: channel(5) };
}

/** Opacity as a hex suffix, e.g. 0.15 -> "26", the way the mockup writes it. */
export function withAlpha(hex: Hex, alpha: number): Hex {
  const suffix = Math.round(alpha * CHANNEL_MAX)
    .toString(16)
    .padStart(2, '0');
  return `${hex.slice(0, 7) as Hex}${suffix}`;
}

/** Scales every channel, which scales HSL lightness and keeps the hue. */
export function darken(hex: Hex, amount: number): Hex {
  const { r, g, b } = toRgb(hex);
  const scaled = (value: number): string =>
    Math.round(value * (1 - amount))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${scaled(r)}${scaled(g)}${scaled(b)}`;
}

/** Moves every channel towards white, which keeps the hue. */
export function lighten(hex: Hex, amount: number): Hex {
  const { r, g, b } = toRgb(hex);
  const raised = (value: number): string =>
    Math.round(value + (CHANNEL_MAX - value) * amount)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${raised(r)}${raised(g)}${raised(b)}`;
}

function relativeLuminance(hex: Hex): number {
  const linear = (value: number): number => {
    const share = value / CHANNEL_MAX;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  };
  const { r, g, b } = toRgb(hex);
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** WCAG 2 contrast ratio, from 1 to 21. */
export function contrast(a: Hex, b: Hex): number {
  const first = relativeLuminance(a);
  const second = relativeLuminance(b);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}
