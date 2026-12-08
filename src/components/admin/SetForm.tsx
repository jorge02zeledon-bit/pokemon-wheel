"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveSetAction } from "@/app/admin/actions";
import { Alert } from "@/components/ui/Alert";

export interface SetFormValues { id?: string; slug: string; code: string; name: string; series: string; language: "EN" | "JA"; releaseDate: string; summary: string; articleTitle: string; article: string; accentColor: string; isPublished: boolean; sortOrder: number; tcgGroupId: string }

export function SetForm({ initial }: { initial: SetFormValues }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [msg, setMsg] = useState<{ kind: "success" | "danger"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof SetFormValues>(k: K, val: SetFormValues[K]) => setV((p) => ({ ...p, [k]: val }));
  const save = () =>
    start(async () => {
      const r = await saveSetAction({ ...v, tcgGroupId: v.tcgGroupId.trim() ? Number(v.tcgGroupId) : null });
      setMsg(r.ok ? { kind: "success", text: "Saved." } : { kind: "danger", text: r.error });
      if (r.ok && !v.id) router.replace(`/admin/sets/${r.data!.id}`);
      router.refresh();
    });
  const words = v.article.trim() ? v.article.trim().split(/\s+/).length : 0;
  return (
    <div className="card grid gap-4 p-5 sm:grid-cols-2">
      <label className="block text-sm sm:col-span-2"><span className="label">Set name</span><input className="input" value={v.name} onChange={(e) => set("name", e.target.value)} /></label>
      <label className="block text-sm"><span className="label">Slug (URL)</span><input className="input font-mono" value={v.slug} onChange={(e) => set("slug", e.target.value)} /></label>
      <label className="block text-sm"><span className="label">Ticker code (2-6 chars)</span><input className="input font-mono uppercase" value={v.code} onChange={(e) => set("code", e.target.value.toUpperCase())} /></label>
      <label className="block text-sm"><span className="label">Series / era</span><input className="input" value={v.series} onChange={(e) => set("series", e.target.value)} /></label>
      <label className="block text-sm"><span className="label">Language</span><select className="input" value={v.language} onChange={(e) => set("language", e.target.value as "EN" | "JA")}><option value="EN">English</option><option value="JA">Japanese</option></select></label>
      <label className="block text-sm"><span className="label">Release date</span><input className="input font-mono" type="date" value={v.releaseDate} onChange={(e) => set("releaseDate", e.target.value)} /></label>
      <label className="block text-sm"><span className="label">Accent colour</span><span className="flex gap-2"><input type="color" value={v.accentColor} onChange={(e) => set("accentColor", e.target.value)} className="h-10 w-12 rounded-lg border border-border bg-transparent" aria-label="Accent colour" /><input className="input font-mono" value={v.accentColor} onChange={(e) => set("accentColor", e.target.value)} /></span></label>
      <label className="block text-sm sm:col-span-2"><span className="label">Summary (one line, shown on cards and tickers)</span><input className="input" value={v.summary} onChange={(e) => set("summary", e.target.value)} /></label>
      <label className="block text-sm sm:col-span-2"><span className="label">Report headline</span><input className="input" value={v.articleTitle} onChange={(e) => set("articleTitle", e.target.value)} /></label>
      <label className="block text-sm sm:col-span-2"><span className="label">Report body ({words} words; blank line between paragraphs)</span><textarea className="input h-72 font-sans" value={v.article} onChange={(e) => set("article", e.target.value)} /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.isPublished} onChange={(e) => set("isPublished", e.target.checked)} /> Published on the market</label>
      <label className="block text-sm"><span className="label">TCGplayer group id (for card import)</span><input className="input font-mono" inputMode="numeric" value={v.tcgGroupId} onChange={(e) => set("tcgGroupId", e.target.value)} placeholder="e.g. 23237" /></label>
      <label className="block text-sm"><span className="label">Sort order (tie-breaker)</span><input className="input font-mono" type="number" value={v.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value))} /></label>
      <div className="sm:col-span-2 space-y-2">
        {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
        <button type="button" className="btn-primary" onClick={save} disabled={pending}>{pending ? "Saving…" : "Save set"}</button>
      </div>
    </div>
  );
}
