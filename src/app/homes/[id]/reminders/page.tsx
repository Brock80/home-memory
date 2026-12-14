import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import DoneButton from "@/components/DoneButton";
import HomeNav from "@/components/HomeNav";
import { DEMO_USER, getHomeSection } from "@/lib/data";
import { monthLabel, reminders, schedule } from "@/lib/upkeep";

export default function RemindersPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 sm:pb-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Reminders</h1>
      <Suspense fallback={<p className="opacity-60">Loading…</p>}>
        <Reminders params={params} />
      </Suspense>
    </main>
  );
}

const dueTag = (d: number) =>
  d < 0 ? (
    <span className="rounded-full bg-red-100 px-3 text-sm font-semibold text-red-800 dark:bg-red-950 dark:text-red-200">
      {-d} days overdue
    </span>
  ) : (
    <span className="rounded-full bg-amber-100 px-3 text-sm font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
      {d === 0 ? "Due now" : `Due in ${d} days`}
    </span>
  );
const ymOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

async function Reminders({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // TODO: replace DEMO_USER with the signed-in user once Supabase auth is added.
  const home = await getHomeSection(id, DEMO_USER, "appliances");
  if (!home) notFound();
  const due = reminders(home);
  const all = schedule(home);
  return (
    <>
      <p className="mt-1 opacity-70">
        Upkeep coming up and warranties about to end. Email and phone notifications come with sign-in.
      </p>
      <HomeNav id={home.id} current="reminders" due={due.length} />
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm p-5 dark:border-slate-700 dark:bg-slate-900">
          <h2 className="text-xl font-bold">Needs attention</h2>
          {due.length === 0 && <p className="mt-2 opacity-70">Nothing due in the next 30 days.</p>}
          <ul>
            {due.map((r, i) => (
              <li
                key={i}
                className="flex items-center justify-between gap-3 border-t border-slate-300 py-3 first:border-0 dark:border-slate-600"
              >
                <div>
                  <b>{r.title}</b>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                    {r.kind === "warranty" ? (
                      <span className="rounded-full bg-amber-100 px-3 font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                        Ends {r.label}
                      </span>
                    ) : (
                      dueTag(r.days)
                    )}
                    {r.who && (
                      <span className="opacity-70">
                        {r.who}
                        {r.phone && ` · ${r.phone}`}
                      </span>
                    )}
                  </div>
                </div>
                {r.ref ? (
                  <DoneButton homeId={home.id} kind={r.ref.kind} index={r.ref.index} />
                ) : (
                  <Link
                    href={`/homes/${home.id}/appliances`}
                    className="flex min-h-11 items-center rounded-xl border border-slate-300 px-4 dark:border-slate-600"
                  >
                    View
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm p-5 dark:border-slate-700 dark:bg-slate-900">
          <h2 className="text-xl font-bold">Upkeep schedule</h2>
          <ul>
            {all.map((s, i) => (
              <li
                key={i}
                className="flex items-center justify-between gap-3 border-t border-slate-300 py-3 first:border-0 dark:border-slate-600"
              >
                <div>
                  <b>{s.title}</b>
                  <p className="text-sm opacity-70">
                    Every {s.everyMonths} months · last {s.last ? monthLabel(s.last) : "never recorded"}
                  </p>
                </div>
                {s.days < 0 ? (
                  <span className="text-sm font-semibold text-red-700 dark:text-red-400">Overdue</span>
                ) : (
                  <span className="text-sm opacity-70">{monthLabel(ymOf(s.due))}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
