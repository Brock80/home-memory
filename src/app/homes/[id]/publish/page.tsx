import { notFound } from "next/navigation";
import { Suspense } from "react";
import HomeNav from "@/components/HomeNav";
import PublishForm from "@/components/PublishForm";
import { DEMO_USER, getHomeForEdit } from "@/lib/data";
import { formatAddress } from "@/lib/address";
import { defaultPublication } from "@/lib/home";
import { reminders } from "@/lib/upkeep";

export const metadata = { title: "Home Facts" };

export default function PublishPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto max-w-2xl px-4 pb-28 pt-6 sm:px-6 sm:pb-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Home Facts</h1>
      <p className="mt-1 opacity-70">
        A short public summary that buyers can find by address. You choose what is in it, and you can turn it off at any
        time.
      </p>
      <Suspense fallback={<p className="mt-4 opacity-60">Loading…</p>}>
        <Publish params={params} />
      </Suspense>
    </main>
  );
}

// Owner only. Private data, fetched fresh on every request.
async function Publish({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const h = await getHomeForEdit(id);
  // TODO: replace DEMO_USER with the signed-in user once Supabase auth is added.
  if (!h || !h.members.some((m) => m.userId === DEMO_USER && m.role === "owner" && !m.revokedAt)) notFound();
  const pub = h.publication ?? defaultPublication();
  return (
    <>
      <HomeNav id={h.id} current="" due={reminders(h).length} />
      <PublishForm
        homeId={h.id}
        address={formatAddress(h.address)}
        verified={!!pub.verifiedAt}
        published={pub.published}
        show={pub.show}
        counts={{
          appliances: (h.appliances ?? []).length,
          paints: h.paints.length,
          jobs: h.jobs.length,
          panel: h.panel ? 1 : 0,
          quirks: h.quirks.length,
        }}
        requests={(h.accessRequests ?? []).map((r) => ({
          id: r.id,
          name: r.name,
          message: r.message,
          at: r.at.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
          status: r.status,
          until: r.expiresAt?.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        }))}
      />
    </>
  );
}
