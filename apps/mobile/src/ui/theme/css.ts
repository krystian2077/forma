import { effects, type Gradient } from '@forma/design';

interface Shadow {
  readonly y: number;
  readonly blur: number;
  readonly spread: number;
}

/** The one-point line of light along the top edge of every surface. */
export const topHighlight = (color: string): string => `inset 0px 1px 0px ${color}`;

export const dropShadow = ({ y, blur, spread }: Shadow, color: string): string =>
  `0px ${y}px ${blur}px ${spread}px ${color}`;

export const verticalGradient = ([from, to]: Gradient): string =>
  `linear-gradient(180deg, ${from} 0%, ${to} 100%)`;

/** The accent from the top left corner, giving way to the card. */
export const cornerWash = (color: string, card: string): string =>
  `linear-gradient(${effects.cornerWash.angle}deg, ${color} 0%, ${card} ${effects.cornerWash.end * 100}%)`;

interface Sheen {
  readonly from: string;
  readonly to: string;
  readonly end: number;
}

export const sheenGradient = ({ from, to, end }: Sheen): string =>
  `linear-gradient(180deg, ${from} 0%, ${to} ${end * 100}%)`;

export const radialGlow = (color: string): string =>
  `radial-gradient(closest-side, ${color} 0%, transparent 100%)`;

export function screenGlow(color: string): string {
  const { radiusX, radiusY, centerY, fade } = effects.screenGlow;
  const percent = (value: number): string => `${Math.round(value * 100)}%`;
  const shape = `${percent(radiusX)} ${percent(radiusY)} at 50% ${percent(centerY)}`;
  return `radial-gradient(${shape}, ${color} 0%, transparent ${percent(fade)})`;
}
