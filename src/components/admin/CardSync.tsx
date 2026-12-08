"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { registerSetsAction, syncSetCardsAction } from "@/app/admin/actions";
import { Alert } from "@/components/ui/Alert";

/**
 * "Sync all" runs set by set from the browser so each server call stays short
 * (serverless time limits), with a live progress log.
 */
export function CardSyncAll() {
  const router = useRouter();
  const [log, setLog] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState<{ ok: number; failed: number } | null>(null);

  const start = async () => {
    setRunning(true); setDone(null); setLog(["Registering sets from TCGCSV…"]);
    const reg = await registerSetsAction();
    if (!reg.ok) { setLog((l) => [...l, `Error: ${reg.error}`]); setRunning(false); return; }
    setLog((l) => [...l, `${reg.data!.total} sets registered. Syncing…`]);
    let ok = 0, failed = 0;
    for (const s of reg.data!.pending) {
      const r = await syncSetCardsAction(s.tcgGroupId);
      if (r.ok) { ok++; setLog((l) => [...l.slice(-30), `✓ ${s.name}: ${r.data!.cards} cards, ${r.data!.sealed} sealed, ${r.data!.changed} price changes`]); }
      else { failed++; setLog((l) => [...l.slice(-30), `✗ ${s.name}: ${r.error}`]); }
    }
    setDone({ ok, failed }); setRunning(false); router.refresh();
  };

  return (
    <div className="card space-y-3 p-5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">Cards & prices from TCGplayer</h2>
          <p className="text-xs text-muted">Imports every set, card and sealed listing with current market prices via TCGCSV (daily data). Text only; no images. Runs one set at a time; keep this tab open.</p>
        </div>
        <button type="button" className="btn-primary" onClick={start} disabled={running}>{running ? "Syncing…" : "Sync all sets now"}</button>
      </div>
      {done && <Alert kind={done.failed ? "warning" : "success"}>Finished: {done.ok} sets synced{done.failed ? `, ${done.failed} failed` : ""}.</Alert>}
      {log.length > 0 && <pre className="max-h-56 overflow-auto rounded-lg bg-bg/60 p-3 font-mono text-xs">{log.join("\n")}</pre>}
    </div>
  );
}

export function CardSyncOne({ tcgGroupId }: { tcgGroupId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" className="btn-secondary px-2 py-1 text-xs" disabled={busy} onClick={async () => { setBusy(true); const r = await syncSetCardsAction(tcgGroupId); setMsg(r.ok ? `${r.data!.cards} cards, ${r.data!.changed} changes` : r.error); setBusy(false); router.refresh(); }}>
        {busy ? "Syncing…" : "Sync cards"}
      </button>
      {msg && <span className="text-xs text-muted">{msg}</span>}
    </span>
  );
}
