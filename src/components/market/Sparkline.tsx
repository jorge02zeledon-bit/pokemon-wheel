/** Tiny inline SVG line chart. Null points (before listing) are skipped. */
export function Sparkline({ points, up, width = 120, height = 32 }: { points: (number | null)[]; up: boolean | null; width?: number; height?: number }) {
  const vals = points.filter((p): p is number => p !== null);
  if (vals.length === 0) return <svg width={width} height={height} aria-hidden />;
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const step = width / Math.max(1, points.length - 1);
  const path = points
    .map((p, i) => (p === null ? null : `${(i * step).toFixed(1)},${(height - 3 - ((p - min) / span) * (height - 6)).toFixed(1)}`))
    .filter((x): x is string => x !== null)
    .map((pt, i) => `${i === 0 ? "M" : "L"}${pt}`)
    .join(" ");
  const color = up === null ? "var(--color-muted)" : up ? "var(--color-success)" : "var(--color-danger)";
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden className="shrink-0">
      <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
