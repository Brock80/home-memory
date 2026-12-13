import { notFound } from "next/navigation";
import { Suspense } from "react";
import HomeNav from "@/components/HomeNav";
import { DEMO_USER, getHomeSection } from "@/lib/data";
import { paintsByRoom, roomsMissingPaint, swatchInk } from "@/lib/home";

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
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString("en-US", { month: "short", year: "numeric" });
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
        {home.nickname} · {home.paints.length} colors in {rooms.length} rooms
      </p>
      <HomeNav id={home.id} current="paint" />

      {rooms.map((r) => (
        <section key={r.room} className="mt-8">
          <h2 className="text-xl font-bold">{r.room}</h2>
          <div className="mt-3 grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr))]">
            {r.paints.map((p, i) => (
              <article key={i} className="overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800">
                <div className="flex h-28 items-end p-3 text-sm font-semibold" style={{ background: p.hex ?? "#ccc", color: swatchInk(p.hex ?? "#ccc") }}>
                  {p.surface}
                </div>
                <div className="p-4 text-sm">
                  <p className="text-base font-bold">{p.colorName}</p>
                  <p>
                    {p.brand}
                    {p.colorCode && ` · ${p.colorCode}`}
                  </p>
                  {p.sheen && <p>{p.sheen}</p>}
                  <dl className="mt-2 opacity-75">
                    {(p.purchasedWhere || p.purchasedOn) && (
                      <div>
                        <dt className="inline">Bought: </dt>
                        <dd className="inline">{[p.purchasedWhere, month(p.purchasedOn)].filter(Boolean).join(", ")}</dd>
                      </div>
                    )}
                    <div>
                      <dt className="inline">Leftover: </dt>
                      <dd className="inline">{p.leftoverLocation ?? "None kept"}</dd>
                    </div>
                  </dl>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}

      {missing.length > 0 && (
        <section className="mt-10 rounded-2xl border border-dashed border-slate-300 p-5 dark:border-slate-600">
          <h2 className="font-bold">No paint recorded yet</h2>
          <p className="mt-1 opacity-75">{missing.join(", ")}</p>
        </section>
      )}
    </>
  );
}
