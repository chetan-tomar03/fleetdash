// Canvas cannot read CSS variables cheaply, so the palette is repeated here.
// Values match the "Deep Ocean" tokens in styles/dashboard.css.
export const MAP_COLORS = {
  moving: '#2dd4bf', // --fd-success (legend: Moving)
  idle: '#60a5fa', // --fd-info (legend: Idle)
  zoneInside: '#38bdf8', // "stay inside" zones
  zoneOutside: '#a78bfa', // "stay outside" (restricted) zones
  zoneDisabled: '#8299b0',
  breachActive: '#f87171', // --fd-error
  breachAcknowledged: '#fbbf24', // --fd-warning
  selected: '#ffffff',
  label: '#e5eef8',
  labelShadow: 'rgba(7, 26, 43, 0.9)',
} as const;
