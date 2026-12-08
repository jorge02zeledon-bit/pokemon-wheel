"use client";

import { useRouter, useSearchParams } from "next/navigation";

/** Language / search filters, kept in the URL so they are shareable. */
export function MarketFilters({ total }: { total: number }) {
  const router = useRouter();
  const sp = useSearchParams();
  const lang = sp.get("lang") ?? "all";
  const q = sp.get("q") ?? "";
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(sp.toString());
    if (v && v !== "all") next.set(k, v); else next.delete(k);
    router.replace(`/market${next.toString() ? `?${next}` : ""}`, { scroll: false });
  };
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <div role="group" aria-label="Language" className="flex overflow-hidden rounded-xl border border-border">
        {[["all", "All"], ["EN", "English"], ["JA", "Japan"]].map(([v, label]) => (
          <button key={v} type="button" onClick={() => set("lang", v)} className={`px-3 py-1.5 ${lang === v ? "bg-accent text-bg" : "text-muted hover:text-text"}`} aria-pressed={lang === v}>{label}</button>
        ))}
      </div>
      <input type="search" defaultValue={q} placeholder="Search sets or tickers…" aria-label="Search" className="input max-w-xs" onChange={(e) => set("q", e.target.value.trim())} />
      <span className="text-xs text-muted">{total} set{total === 1 ? "" : "s"}</span>
    </div>
  );
}
