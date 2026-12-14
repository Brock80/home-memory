import { Suspense } from "react";
import { notFound } from "next/navigation";
import BreakerPanel from "@/components/BreakerPanel";
import HomeNav from "@/components/HomeNav";
import { reminders } from "@/lib/upkeep";
import { DEMO_USER, getHomeSection } from "@/lib/data";

export default function ElectricalPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 sm:pb-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Electrical panel</h1>
      <Suspense fallback={<p className="mt-4 opacity-60">Loading panel…</p>}>
        <Electrical params={params} />
      </Suspense>
    </main>
  );
}

// Private data: fetched fresh on every request, never cached, and every view is logged.
async function Electrical({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // TODO: replace DEMO_USER with the signed-in user once Supabase auth is added.
  const home = await getHomeSection(id, DEMO_USER, "electrical");
  if (!home) notFound();
  const canEdit = home.members.some((m) => m.userId === DEMO_USER && m.canEdit && !m.revokedAt);
  const p = home.panel;
  return (
    <>
      <p className="mt-1 opacity-70">
        {[p?.brand, p?.mainAmps && `${p.mainAmps}A main`, p?.location].filter(Boolean).join(" · ")}
      </p>
      <HomeNav id={home.id} current="electrical" due={reminders(home).length} />
      <div className="mt-6">
        <BreakerPanel
          homeId={home.id}
          canEdit={canEdit}
          breakers={home.breakers.map((b) => ({
            position: b.position,
            label: b.label,
            amps: b.amps,
            double: b.double,
          }))}
        />
      </div>
    </>
  );
}
