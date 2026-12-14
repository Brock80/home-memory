"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { answer, isQuestion, type Askable } from "@/lib/ask";
import { search, type SearchEntry } from "@/lib/search";

const LABEL: Record<SearchEntry["section"], string> = {
  shutoffs: "Shutoff",
  electrical: "Electrical",
  paints: "Paint",
  quirks: "Quirk",
  jobs: "Work done",
  appliances: "Appliance",
};

const EXAMPLES = ["Water shutoff", "When was the water heater serviced?", "Dishwasher warranty?", "Bedroom paint"];

export default function SearchBox({ index, ask }: { index: SearchEntry[]; ask?: Askable }) {
  const [q, setQ] = useState("");
  const results = useMemo(() => search(index, q), [index, q]);
  const reply = useMemo(() => (ask && isQuestion(q) ? answer(ask, q) : null), [ask, q]);

  return (
    <div>
      <label htmlFor="home-search" className="sr-only">
        Search this home
      </label>
      <div className="relative">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 opacity-50"
        >
          <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
        <input
          id="home-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search: dishwasher, water shutoff, bedroom paint…"
          autoComplete="off"
          enterKeyHint="search"
          className="h-14 w-full rounded-2xl border-2 border-slate-200 bg-white pl-12 pr-4 text-lg shadow-sm outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      {!q.trim() && (
        <div className="-mx-1 mt-2 flex gap-2 overflow-x-auto px-1">
          <span className="flex-none self-center text-sm opacity-60">Try</span>
          {EXAMPLES.map((x) => (
            <button
              key={x}
              onClick={() => setQ(x)}
              className="min-h-11 flex-none rounded-full bg-slate-100 px-4 text-sm dark:bg-slate-800"
            >
              {x}
            </button>
          ))}
        </div>
      )}

      {reply && (
        <div aria-live="polite" className="mt-3 rounded-2xl bg-teal-50 p-4 dark:bg-teal-950/50">
          <span className="block text-xs font-bold text-teal-800 dark:text-teal-300">Answer from your records</span>
          {reply}
        </div>
      )}

      {q.trim() && !(reply && results.length === 0) && (
        <ul
          className="mt-3 max-h-[60vh] overflow-y-auto divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 dark:divide-slate-700 dark:border-slate-700"
          aria-live="polite"
        >
          {results.length === 0 && (
            <li className="p-4 opacity-70">Nothing found for “{q}”. Try a room, an appliance or a company name.</li>
          )}
          {results.map((r, i) => (
            <li key={i}>
              <Link href={r.href} className="block p-4 hover:bg-slate-50 dark:hover:bg-slate-800">
                <span className="text-xs font-semibold uppercase text-orange-600 dark:text-orange-400">
                  {LABEL[r.section]}
                </span>
                <span className="block font-semibold">{r.title}</span>
                <span className="block text-sm opacity-75">{r.detail}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
