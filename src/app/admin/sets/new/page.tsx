import { SetForm } from "@/components/admin/SetForm";

export const metadata = { title: "Admin · New set" };

export default function NewSetPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">New market set</h1>
      <SetForm initial={{ slug: "", code: "", name: "", series: "", language: "EN", releaseDate: "", summary: "", articleTitle: "", article: "", accentColor: "#22d3ee", isPublished: false, sortOrder: 0, tcgGroupId: "" }} />
    </div>
  );
}
