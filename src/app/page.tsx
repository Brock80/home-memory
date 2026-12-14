import Link from "next/link";
import { Suspense } from "react";
import { DEMO_USER, listHomes } from "@/lib/data";

/** The first screen: one clear choice, set up a home or open one, before any details. */
export default function Start() {
  return (
    <main className="mx-auto max-w-xl px-4 pb-16 pt-[8vh] text-center sm:px-6">
      <svg
        width="64"
        height="64"
        viewBox="0 0 30 30"
        aria-hidden="true"
        className="mx-auto"
      >
        <path d="M3 14 15 4l12 10v13H3z" fill="#ff6b4a" />
        <path d="M15 4l12 10v13H15z" fill="#e0553a" />
        <rect x="11" y="17" width="8" height="10" rx="1" fill="#0f4c4a" />
      </svg>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
        Welcome to Home Memory
      </h1>
      <p className="mt-2 text-lg opacity-80">
        Everything about your house, in one place. What would you like to do?
      </p>

      <div className="mt-8 grid gap-4 text-left">
        <Link
          href="/setup"
          className="flex min-h-21 items-center gap-4 rounded-2xl border-2 border-slate-200 p-5 hover:border-orange-500 dark:border-slate-700"
        >
          <span className="grid h-13 w-13 flex-none place-items-center rounded-2xl bg-orange-500 text-3xl text-white">
            +
          </span>
          <span>
            <b className="block text-xl">Set up a home</b>
            <span className="opacity-70">
              About 5 minutes. We&apos;ll walk you through it one step at a
              time.
            </span>
          </span>
        </Link>

        <Suspense fallback={<p className="opacity-60">Loading your homes…</p>}>
          <YourHomes />
        </Suspense>
      </div>

      <p className="mt-8 text-sm opacity-60">
        Sample homes and data. Nothing here is real.{" "}
        <Link href="/about" className="underline">
          What is Home Memory?
        </Link>
      </p>
    </main>
  );
}

async function YourHomes() {
  const homes = await listHomes(DEMO_USER);
  if (!homes.length) return null;
  return (
    <section>
      <div className="flex items-center gap-4 px-5 pb-2 pt-4">
        <span
          className="grid h-13 w-13 flex-none place-items-center rounded-2xl bg-teal-900 text-2xl text-white"
          aria-hidden="true"
        >
          ⌂
        </span>
        <span>
          <h2 className="text-xl font-bold">Review a home I&apos;ve set up</h2>
          <span className="opacity-70">Pick one to open it.</span>
        </span>
      </div>
      <ul className="grid gap-3">
        {homes.map((h) => (
          <li key={h.id}>
            <Link
              href={`/homes/${h.id}`}
              className="flex min-h-16 items-center gap-3 rounded-2xl border border-slate-200 px-5 py-3 hover:border-orange-500 dark:border-slate-700"
            >
              <span>
                <b className="block text-lg">{h.nickname}</b>
                <span className="opacity-70">
                  {h.basicsDone} of {h.basicsTotal} basics filled in
                </span>
              </span>
              <span className="ml-auto text-2xl opacity-50" aria-hidden="true">
                ›
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
