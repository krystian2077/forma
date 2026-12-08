export const effects = {
  /** Light falling on the top of accent surfaces: white fading out at `end`. */
  accentSheen: { from: 'rgba(255,255,255,0.20)', to: 'rgba(255,255,255,0)', end: 0.55 },
  accentSheenStrong: { from: 'rgba(255,255,255,0.22)', to: 'rgba(255,255,255,0)', end: 0.6 },
  accentHighlight: 'rgba(255,255,255,0.35)',
  accentHighlightStrong: 'rgba(255,255,255,0.4)',
  primaryShadow: { y: 14, blur: 34, spread: -12 },
  heroIconShadow: { y: 20, blur: 50, spread: -18 },
  appIconShadow: { y: 20, blur: 50, spread: 0, color: 'rgba(0,0,0,0.5)' },
  tabBarShadow: { y: 12, blur: 40, spread: 0 },
  blur: { glass: 40, tabBar: 60 },
  /** radial-gradient(120% 40% at 50% -8%, accentGlow 0%, transparent 70%) */
  screenGlow: { radiusX: 1.2, radiusY: 0.4, centerY: -0.08, fade: 0.7 },
  glow: { soft: 0.16, medium: 0.22, strong: 0.25, blur: 60 },
  tabBarFade: { opacity: 0.85, at: 0.55 },
  disabledOpacity: 0.4,
  /** A row that cannot be switched on here, with a note why (PlanEdycja). */
  unavailableOpacity: 0.55,
  selectedRing: 2,
  /** linear-gradient(135deg, accentWash, card end 70%) */
  cornerWash: { angle: 135, end: 0.7 },
} as const;
