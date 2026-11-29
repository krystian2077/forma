/** docs/10. Framework-free: the app turns these into Reanimated configs. */
export const spring = {
  press: { damping: 18, stiffness: 420, mass: 0.6 },
  snappy: { damping: 20, stiffness: 300, mass: 0.8 },
  smooth: { damping: 26, stiffness: 220, mass: 1 },
  gentle: { damping: 30, stiffness: 160, mass: 1 },
} as const;

export const duration = {
  key: 80,
  fast: 150,
  base: 250,
  slow: 400,
  crossfade: 200,
  chartDraw: 600,
  cascade: 30,
} as const;

/** iOS-like cubic bezier control points. */
export const easing = { standard: [0.32, 0.72, 0, 1] } as const;

export const pressScale = { primary: 0.97, button: 0.95, card: 0.98, none: 1 } as const;

export const enterOffset = 6;
export const tabIconSelectScale = 0.9;
