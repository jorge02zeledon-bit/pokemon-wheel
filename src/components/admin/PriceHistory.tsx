"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { recordPriceAction } from "@/app/admin/actions";
import { formatCents, parseDollarsToCents } from "@/lib/money";
import { Alert } from "@/components/ui/Alert";

interface Rec { id: string; priceCents: number; recordedAt: string; source: string; note: string | null }

/** Price history list plus a back-fill form for dated historical prices. */
export function PriceHistory({ productId, ticker, history }: { productId: string; ticker: string | null; history: Rec[] }) {
  const router = useRouter();
  const [price, setPrice] = useState("");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ kind: "success" | "danger"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const submit = () => {
    let cents: number;
    try { cents = parseDollarsToCents(price); } catch { return setMsg({ kind: "danger", text: "Enter a dollar amount" }); }
    start(async () => {
      const r = await recordPriceAction(productId, cents, `${date}T12:00:00Z`, note);
      setMsg(r.ok ? { kind: "success", text: "Price point recorded." } : { kind: "danger", text: r.error });
      if (r.ok) { setPrice(""); setDate(""); setNote(""); }
      router.refresh();
    });
  };
  return (
    <div className="card space-y-3 p-5 text-sm">
      <h3 className="text-lg font-bold">Price history {ticker && <span className="font-mono text-xs text-accent">{ticker}</span>}</h3>
      <p className="text-xs text-muted">Every change to the listed value is recorded automatically and drives the market charts. Use the form to back-fill a known historical price without changing the current value.</p>
      <div className="grid gap-2 sm:grid-cols-[7rem_10rem_1fr_auto]">
        <input className="input font-mono" placeholder="$" value={price} onChange={(e) => setPrice(e.target.value)} aria-label="Historical price" />
        <input className="input font-mono" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
        <input className="input" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" />
        <button type="button" className="btn-secondary" onClick={submit} disabled={pending || !price || !date}>Record</button>
      </div>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <ul className="max-h-64 divide-y divide-border overflow-auto text-xs">
        {history.length === 0 && <li className="py-2 text-muted">No history yet.</li>}
        {history.map((h) => (
          <li key={h.id} className="flex items-center justify-between gap-2 py-1.5">
            <span className="text-muted">{new Date(h.recordedAt).toLocaleDateString("en-US")}</span>
            <span className="font-mono">{formatCents(h.priceCents)}</span>
            <span className="flex-1 truncate text-muted">{h.note}</span>
            <span className="badge border border-border">{h.source}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
