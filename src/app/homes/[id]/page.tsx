import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import CompletionCard from "@/components/CompletionCard";
import EmergencyButtons from "@/components/EmergencyButtons";
import HomeNav from "@/components/HomeNav";
import { healthScore, reminders } from "@/lib/upkeep";
import HealthCard from "@/components/HealthCard";
import SearchBox from "@/components/SearchBox";
import { DEMO_USER, getHomeSection } from "@/lib/data";
import { canView, completion } from "@/lib/home";
import { buildIndex } from "@/lib/search";

export default function HomeOverview({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto max-w-4xl px-4 pb-28 pt-6 sm:px-6 sm:pb-10">
      <Suspense fallback={<p className="opacity-60">Loading…</p>}>
        <Overview params={params} />
      </Suspense>
      <p className="mt-8 text-sm opacity-60">Sample data only.</p>
    </main>
  );
}

// Private data: fetched fresh on every request and every view is logged.
async function Overview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // TODO: replace DEMO_USER with the signed-in user once Supabase auth is added.
  const home = await getHomeSection(id, DEMO_USER, "shutoffs");
  if (!home) notFound();
  const may = (s: Parameters<typeof canView>[2]) => canView(home, DEMO_USER, s);
  // The search index only holds sections this person may see.
  const index = buildIndex(home).filter((e) => may(e.section));
  const open = !may("quirks") ? [] : home.quirks.filter((q) => q.status !== "fixed");
  const recent = !may("jobs")
    ? []
    : [...home.jobs].sort((a, b) => (b.doneOn ?? "").localeCompare(a.doneOn ?? "")).slice(0, 3);

  return (
    <>
      <h1 className="text-3xl font-bold sm:text-4xl">{home.nickname}</h1>
      <HomeNav id={home.id} current="" due={reminders(home).length} />
      <HealthCard {...healthScore(home)} due={reminders(home)} homeId={home.id} />
      <CompletionCard {...completion(home)} />

      {/* Pinned on phones so search is always one tap away. */}
      <div className="sticky top-0 z-10 -mx-4 mt-3 bg-white/95 px-4 py-2 backdrop-blur sm:static sm:mx-0 sm:mt-5 sm:bg-transparent sm:p-0 dark:bg-slate-950/95 sm:dark:bg-transparent">
        <SearchBox
          index={index}
          ask={{
            appliances: may("appliances") ? home.appliances : [],
            jobs: may("jobs") ? home.jobs : [],
            breakers: may("electrical") ? home.breakers : [],
            paints: may("paints") ? home.paints : [],
            shutoffs: home.shutoffs,
          }}
        />
      </div>

      <div className="mt-6">
        <EmergencyButtons
          shutoffs={home.shutoffs.map((s) => ({
            ...s,
            photo: home.photos?.find((p) => p.id === s.photoId)?.src,
          }))}
        />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link
          href={`/homes/${home.id}/electrical`}
          className="rounded-2xl bg-slate-100 p-5 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
        >
          <h2 className="text-xl font-bold">Electrical panel</h2>
          <p className="opacity-75">
            {home.breakers.length} breakers · {home.breakers.reduce((n, b) => n + b.items.length, 0)} outlets, lights
            and appliances
          </p>
        </Link>
        <Link
          href={`/homes/${home.id}/paint`}
          className="rounded-2xl bg-slate-100 p-5 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
        >
          <h2 className="text-xl font-bold">Paint colors</h2>
          <div className="mt-2 flex gap-1">
            {home.paints.slice(0, 8).map((p, i) => (
              <span
                key={i}
                title={p.colorName}
                className="h-6 w-6 rounded-full border border-black/10"
                style={{ background: p.hex ?? "#ccc" }}
              />
            ))}
          </div>
          <p className="mt-1 opacity-75">
            {home.paints.length} color{home.paints.length === 1 ? "" : "s"}
          </p>
        </Link>
      </div>

      {open.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-bold">Open issues</h2>
          <ul className="mt-2 space-y-2">
            {open.map((q, i) => (
              <li key={i} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <b>{q.area}</b>{" "}
                <span className="text-sm opacity-60">· {q.status === "watching" ? "watching" : "open"}</span>
                <p className="mt-1">{q.description}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {recent.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-bold">Recent work</h2>
          <ul className="mt-2 space-y-2">
            {recent.map((j, i) => (
              <li key={i} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <b>{j.area}</b>{" "}
                <span className="text-sm opacity-60">
                  · {j.kind} · {j.doneOn?.slice(0, 7)}
                </span>
                <p className="mt-1">{j.description}</p>
                {j.company && <p className="text-sm opacity-75">{j.company}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
