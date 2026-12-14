import { notFound } from "next/navigation";
import { Suspense } from "react";
import HomeNav from "@/components/HomeNav";
import { reminders } from "@/lib/upkeep";
import { DEMO_USER, getHomeSection } from "@/lib/data";
import { paintsByRoom, roomsMissingPaint } from "@/lib/home";

export default function PaintPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 sm:pb-10">
      <Suspense fallback={<p className="opacity-60">Loading paint colors…</p>}>
        <Paint params={params} />
      </Suspense>
      <p className="mt-8 text-sm opacity-60">Sample data only.</p>
    </main>
  );
}

const month = (ym?: string) => {
  if (!ym) return undefined;
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
};

// Private data: fetched fresh on every request and every view is logged.
async function Paint({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // TODO: replace DEMO_USER with the signed-in user once Supabase auth is added.
  const home = await getHomeSection(id, DEMO_USER, "paints");
  if (!home) notFound();
  const rooms = paintsByRoom(home);
  const missing = roomsMissingPaint(home);

  return (
    <>
      <h1 className="text-3xl font-bold sm:text-4xl">Paint colors</h1>
      <p className="mt-1 opacity-70">
        {home.paints.length} colors in {rooms.length} rooms · tap a color for where it was bought and where the leftover
        is
      </p>
      <HomeNav id={home.id} current="paint" due={reminders(home).length} />

      <div className="mt-6 grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr))]">
        {rooms.map((r) => (
          <section
            key={r.room}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900"
          >
            {/* The room's colors side by side, like a paint chip. */}
            <div className="flex h-16">
              {r.paints.map((p, i) => (
                <span key={i} className="flex-1" style={{ background: p.hex ?? "#ccc" }} />
              ))}
            </div>
            <h2 className="px-4 pt-3 text-lg font-bold">{r.room}</h2>
            <ul className="px-4 pb-2">
              {r.paints.map((p, i) => (
                <li key={i} className="border-b border-slate-200 py-2 last:border-0 dark:border-slate-700">
                  <details className="group">
                    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3">
                      <span
                        className="h-8 w-8 flex-none rounded-full border border-black/10"
                        style={{ background: p.hex ?? "#ccc" }}
                      />
                      <span className="flex-1">
                        <span className="text-sm opacity-60">{p.surface}</span>
                        <span className="block font-semibold">{p.colorName}</span>
                        <span className="block text-sm">
                          {p.brand}
                          {p.colorCode && ` · ${p.colorCode}`}
                          {p.sheen && ` · ${p.sheen}`}
                        </span>
                      </span>
                      <span aria-hidden="true" className="text-xl opacity-50 transition-transform group-open:rotate-90">
                        ›
                      </span>
                      <span className="sr-only">More details</span>
                    </summary>
                    <dl className="mb-1 ml-11 mt-1 text-sm opacity-80">
                      <div>
                        <dt className="inline">Bought: </dt>
                        <dd className="inline">
                          {[p.purchasedWhere, month(p.purchasedOn)].filter(Boolean).join(", ") || "Not recorded"}
                        </dd>
                      </div>
                      <div>
                        <dt className="inline">Leftover paint: </dt>
                        <dd className="inline">{p.leftoverLocation ?? "None kept"}</dd>
                      </div>
                    </dl>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {missing.length > 0 && <p className="mt-6 text-sm opacity-70">No paint recorded yet for {missing.join(", ")}.</p>}
    </>
  );
}
