import type { PriceChange } from "@/lib/market";
import { formatPercent } from "@/lib/market";

/** Green/red percentage pill in the style of a stock quote. */
export function ChangeBadge({ change, label }: { change: PriceChange; label?: string }) {
  const p = change.percent;
  const tone = p === null ? "bg-surface-2 text-muted" : p > 0 ? "bg-success/15 text-success" : p < 0 ? "bg-danger/15 text-danger" : "bg-surface-2 text-muted";
  const arrow = p === null ? "" : p > 0 ? "▲ " : p < 0 ? "▼ " : "■ ";
  return (
    <span className={`badge font-mono ${tone}`} title={p === null ? "No earlier price on record" : undefined}>
      {arrow}{formatPercent(p)}{label && <span className="ml-1 font-sans text-[10px] opacity-70">{label}</span>}
    </span>
  );
}
