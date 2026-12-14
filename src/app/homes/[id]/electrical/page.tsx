import { Suspense } from "react";
import { notFound } from "next/navigation";
import HomeNav from "@/components/HomeNav";
import { reminders } from "@/lib/upkeep";
import PanelMap from "@/components/PanelMap";
import { DEMO_USER, getHomeSection } from "@/lib/data";
import { itemsByRoom, ungroundedOutlets } from "@/lib/home";

export default function ElectricalPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 sm:pb-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Electrical panel</h1>
      <Suspense fallback={<p className="mt-4 opacity-60">Loading panel…</p>}>
        <Electrical params={params} />
      </Suspense>
      <p className="mt-8 text-sm opacity-60">Sample data only.</p>
    </main>
  );
}

// Private data: fetched fresh on every request, never cached, and every view is logged.
async function Electrical({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // TODO: replace DEMO_USER with the signed-in user once Supabase auth is added.
  const home = await getHomeSection(id, DEMO_USER, "electrical");
  if (!home) notFound();
  const ungrounded = ungroundedOutlets(home);

  return (
    <>
      <p className="mt-1 opacity-70">
        {home.nickname} · {home.panel?.brand}, {home.panel?.mainAmps}A main · {home.panel?.location}
      </p>
      <HomeNav id={home.id} current="electrical" due={reminders(home).length} />
      {ungrounded.length > 0 && (
        <p className="mt-4 rounded-xl bg-amber-100 px-4 py-3 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
          {ungrounded.length} outlets are ungrounded (marked with a warning sign). Use a surge protector for electronics
          there.
        </p>
      )}
      <div className="mt-6">
        <PanelMap
          brand={home.panel?.brand}
          mainAmps={home.panel?.mainAmps}
          breakers={home.breakers}
          rooms={itemsByRoom(home)}
        />
      </div>
    </>
  );
}
