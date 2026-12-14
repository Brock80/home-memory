import { Suspense } from "react";
import ImportForm from "@/components/ImportForm";
import HomeNav from "@/components/HomeNav";
import { CSV_COLUMNS } from "@/lib/csv";

export default function ImportPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto max-w-4xl px-4 pb-28 pt-6 sm:px-6 sm:pb-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Import a spreadsheet</h1>
      <p className="mt-1 opacity-70">
        Already keep a list of appliances? Paste it or choose a CSV file. Columns: {CSV_COLUMNS.join(", ")}.
      </p>
      <Suspense fallback={null}>
        <Body params={params} />
      </Suspense>
    </main>
  );
}

async function Body({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <>
      <HomeNav id={id} current="appliances" />
      <ImportForm homeId={id} />
    </>
  );
}
