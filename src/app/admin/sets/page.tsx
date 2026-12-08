import Link from "next/link";
import { listSetsForAdmin } from "@/server/admin/sets";
import { CardSyncAll, CardSyncOne } from "@/components/admin/CardSync";

export const metadata = { title: "Admin · Market sets" };
/** Card sync server actions run under this page: allow a full set per call on Vercel. */
export const maxDuration = 60;

export default async function AdminSetsPage() {
  const sets = await listSetsForAdmin();
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Market sets & reports</h1>
        <Link href="/admin/sets/new" className="btn-primary px-3 py-1.5 text-sm">+ New set</Link>
      </div>
      <p className="text-sm text-muted">Each set groups products on the <Link href="/market" className="text-accent">Market</Link> page and carries a report. Attach products to a set (and give them a ticker) from the product editor.</p>
      <CardSyncAll />
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-muted"><tr><th className="p-3">Code</th><th className="p-3">Set</th><th className="p-3">Lang</th><th className="p-3">Released</th><th className="p-3 text-right">Products</th><th className="p-3 text-right">Cards</th><th className="p-3">Report</th><th className="p-3">Published</th><th className="p-3"></th></tr></thead>
          <tbody className="divide-y divide-border">
            {sets.map((s) => (
              <tr key={s.id} className={s.isPublished ? "" : "opacity-50"}>
                <td className="p-3 font-mono font-bold" style={{ color: s.accentColor }}>{s.code}</td>
                <td className="p-3"><p className="font-medium">{s.name}</p><p className="text-xs text-muted">{s.series}</p></td>
                <td className="p-3">{s.language}</td>
                <td className="p-3 text-muted">{s.releaseDate?.toLocaleDateString("en-US") ?? "—"}</td>
                <td className="p-3 text-right font-mono">{s._count.products}</td>
                <td className="p-3 text-right text-xs">
                  <span className="font-mono">{s._count.cards}</span>
                  {s.tcgGroupId ? <span className="ml-2"><CardSyncOne tcgGroupId={s.tcgGroupId} /></span> : <span className="ml-2 text-muted">no TCGplayer link</span>}
                  {s.cardsSyncedAt && <span className="ml-1 text-muted">· {s.cardsSyncedAt.toLocaleDateString("en-US")}</span>}
                </td>
                <td className="p-3 text-xs text-muted">{s.article ? `${s.article.trim().split(/\s+/).length} words` : <span className="text-warning">none</span>}</td>
                <td className="p-3">{s.isPublished ? "yes" : "no"}</td>
                <td className="p-3 text-right"><Link href={`/admin/sets/${s.id}`} className="text-accent">Edit</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
