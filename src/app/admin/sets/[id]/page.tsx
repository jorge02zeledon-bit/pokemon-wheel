import Link from "next/link";
import { notFound } from "next/navigation";
import { getSetForAdmin } from "@/server/admin/sets";
import { SetForm } from "@/components/admin/SetForm";
import { formatCents } from "@/lib/money";

export const metadata = { title: "Admin · Edit set" };

export default async function EditSetPage({ params }: PageProps<"/admin/sets/[id]">) {
  const { id } = await params;
  const s = await getSetForAdmin(id);
  if (!s) notFound();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Edit: {s.name}</h1>
        <Link href={`/market/${s.slug}`} className="btn-secondary px-3 py-1.5 text-xs">View on market →</Link>
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <SetForm initial={{ id: s.id, slug: s.slug, code: s.code, name: s.name, series: s.series ?? "", language: s.language, releaseDate: s.releaseDate ? s.releaseDate.toISOString().slice(0, 10) : "", summary: s.summary ?? "", articleTitle: s.articleTitle ?? "", article: s.article ?? "", accentColor: s.accentColor, isPublished: s.isPublished, sortOrder: s.sortOrder, tcgGroupId: s.tcgGroupId ? String(s.tcgGroupId) : "" }} />
        <div className="card h-fit p-5 text-sm">
          <h3 className="text-lg font-bold">Products in this set</h3>
          {s.products.length === 0 ? <p className="mt-2 text-muted">None yet. Open a product and choose this set.</p> : (
            <ul className="mt-2 space-y-1">
              {s.products.map((p) => <li key={p.id} className="flex justify-between gap-2"><Link href={`/admin/products/${p.id}`} className="truncate hover:text-accent"><span className="font-mono text-xs text-accent">{p.ticker ?? "—"}</span> {p.name}</Link><span className="font-mono">{formatCents(p.valueCents, { compact: true })}</span></li>)}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
