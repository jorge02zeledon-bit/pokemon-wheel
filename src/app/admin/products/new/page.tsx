import { ProductForm } from "@/components/admin/ProductForm";
import { prisma } from "@/server/db";

export const metadata = { title: "Admin · New product" };

export default async function NewProductPage() {
  const sets = await prisma.cardSet.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, code: true } });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">New product</h1>
      <ProductForm initial={{ slug: "", name: "", category: "BOOSTER_PACK", value: "", description: "", isActive: true, initialStock: "0", setId: "", ticker: "" }} sets={sets} />
    </div>
  );
}
