import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import HomeNav from "@/components/HomeNav";
import { DEMO_USER, getHomeSection } from "@/lib/data";
import { monthLabel, reminders, warranty } from "@/lib/upkeep";

export default function AppliancesPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 sm:pb-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Appliances & warranties</h1>
      <Suspense fallback={<p className="opacity-60">Loading…</p>}>
        <Appliances params={params} />
      </Suspense>
      <p className="mt-8 text-sm opacity-60">Sample data only. Sample phone numbers use 555.</p>
    </main>
  );
}

const TAG = {
  ended: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
  ending: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  active: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200",
};

// Private data: fetched fresh on every request and every view is logged.
async function Appliances({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // TODO: replace DEMO_USER with the signed-in user once Supabase auth is added.
  const home = await getHomeSection(id, DEMO_USER, "appliances");
  if (!home) notFound();
  const list = home.appliances ?? [];
  return (
    <>
      <p className="mt-1 opacity-70">Model numbers, warranty dates and who to call, for everything that can break.</p>
      <HomeNav id={home.id} current="appliances" due={reminders(home).length} />
      <p className="mt-4">
        <Link href={`/homes/${home.id}/import`} className="underline">
          Import from a spreadsheet
        </Link>
      </p>
      {list.length === 0 && (
        <p className="mt-6 opacity-70">No appliances yet. Tap + and choose Appliance or Scan a receipt.</p>
      )}
      <div className="mt-4 grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))]">
        {list.map((a, i) => {
          const w = warranty(a);
          return (
            <article key={i} className="rounded-2xl bg-slate-100 p-5 dark:bg-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold">{a.name}</h2>
                {w.state !== "none" && (
                  <span className={`rounded-full px-3 text-sm font-semibold ${TAG[w.state]}`}>
                    {w.state === "ended"
                      ? "Warranty ended"
                      : w.state === "ending"
                        ? `Warranty ends in ${w.days} days`
                        : "Under warranty"}
                  </span>
                )}
              </div>
              <p className="mt-1">{[a.brand, a.model].filter(Boolean).join(" · ")}</p>
              <p className="text-sm opacity-70">
                {a.room}
                {a.installedOn && ` · installed ${monthLabel(a.installedOn)}`}
              </p>
              <p className="mt-2 text-sm">
                {w.state === "none"
                  ? "No warranty recorded"
                  : w.state === "ended"
                    ? `Warranty ended ${w.label}`
                    : `Warranty until ${w.label}`}
              </p>
              {a.serviceEveryMonths ? (
                <p className="text-sm">
                  Service every {a.serviceEveryMonths} months · last{" "}
                  {a.lastServiced ? monthLabel(a.lastServiced) : "never recorded"}
                </p>
              ) : null}
              <p className="mt-3">
                <b>Who to call:</b> {a.installer ?? "Not recorded"}
                {a.installerPhone && (
                  <>
                    {" · "}
                    <a href={`tel:${a.installerPhone}`} className="underline">
                      {a.installerPhone}
                    </a>
                  </>
                )}
              </p>
            </article>
          );
        })}
      </div>
    </>
  );
}
