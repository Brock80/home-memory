import Link from "next/link";
import { Suspense } from "react";
import { DEMO_USER, listHomes } from "@/lib/data";

const FEATURES = [
  ["Find any breaker", "Pick the room, tap the outlet, see the breaker."],
  ["Shutoffs in one tap", "Water, gas and power, with photos, for you or a house sitter."],
  ["Never lose a paint color", "Brand, name, code and where the leftover can is."],
  ["Reminders that matter", "Filters, detectors and warranties before they lapse."],
  ["Ask your house", "“When was the water heater serviced?”"],
  ["Hand it to the buyer", "House facts go with the sale. Your personal details stay with you."],
];

export default function Landing() {
  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6">
      <section className="rounded-3xl bg-teal-900 p-8 text-white sm:p-14">
        <h1 className="max-w-[16ch] text-4xl font-bold leading-tight sm:text-5xl">The owner&apos;s manual your house never came with</h1>
        <p className="mt-4 max-w-[52ch] text-lg opacity-90">
          Breaker map, shutoffs, paint colors, appliances and every repair, in one private place. Set it up on your computer, look it up on your phone.
        </p>
        <Link href="/setup" className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-orange-500 px-6 font-semibold text-white">
          Start free
        </Link>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Your homes</h2>
        <Suspense fallback={<p className="mt-2 opacity-60">Loading…</p>}>
          <HomeList />
        </Suspense>
      </section>

      <div className="mt-8 grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr))]">
        {FEATURES.map(([t, d]) => (
          <div key={t} className="rounded-2xl bg-slate-100 p-5 dark:bg-slate-800">
            <h3 className="font-bold">{t}</h3>
            <p className="mt-1">{d}</p>
          </div>
        ))}
      </div>

      <section className="mt-10 max-w-md rounded-3xl border-2 border-orange-500 p-6">
        <h2 className="text-xl font-bold">Pricing</h2>
        <p className="mt-2 text-4xl font-bold">
          $39<span className="text-lg font-medium"> a year per home</span>
        </p>
        <p className="mt-2">Free for 30 days. No card needed. Cancel any time, and export everything when you go.</p>
        <Link href="/setup" className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-orange-500 px-6 font-semibold text-white">
          Start free trial
        </Link>
        <p className="mt-3 text-sm opacity-60">Sample price for the prototype. Not decided.</p>
      </section>

      <p className="mt-8 opacity-70">
        Private by default: no public pages, nothing searchable by address, no ad trackers. We never collect alarm codes, Wi-Fi passwords or lock codes.
      </p>
      <p className="mt-4 text-sm opacity-60">Early prototype on sample data. Not secure and not ready for real homes.</p>
    </main>
  );
}

async function HomeList() {
  const homes = await listHomes(DEMO_USER);
  if (!homes.length) return <p className="mt-2 opacity-70">No homes yet.</p>;
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {homes.map((h) => (
        <li key={h.id}>
          <Link href={`/homes/${h.id}`} className="flex min-h-11 items-center rounded-full bg-slate-100 px-4 font-medium dark:bg-slate-800">
            {h.nickname}
          </Link>
        </li>
      ))}
    </ul>
  );
}
