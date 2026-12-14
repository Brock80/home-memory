"use client";

import Link from "next/link";
import type { CompletionItem } from "@/lib/home";
import { openQuickAdd, type AddKind } from "./QuickAdd";

const ACTION: Record<CompletionItem["key"], AddKind | null> = {
  rooms: null,
  water: null,
  panel: null,
  shutoffPhoto: "photo",
  outlets: "outlet",
  paint: "paint",
  job: "job",
  appliance: "appliance",
};

export default function CompletionCard({ items, percent }: { items: CompletionItem[]; percent: number }) {
  const missing = items.filter((i) => !i.done);
  if (!missing.length) return null;
  return (
    <section className="mt-4 rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
      <div className="flex items-center justify-between gap-3">
        <b>Your home record is {percent}% done</b>
        <span className="text-sm opacity-60">
          {items.length - missing.length} of {items.length}
        </span>
      </div>
      <div className="my-3 h-2.5 overflow-hidden rounded-full bg-slate-300 dark:bg-slate-700">
        <div className="h-full bg-orange-500" style={{ width: `${percent}%` }} />
      </div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1">
        {missing.map((i) =>
          ACTION[i.key] ? (
            <button
              key={i.key}
              onClick={() => openQuickAdd(ACTION[i.key])}
              className="min-h-11 flex-none rounded-full bg-white px-4 text-sm dark:bg-slate-900"
            >
              + {i.label}
            </button>
          ) : (
            <Link
              key={i.key}
              href="/setup"
              className="flex min-h-11 flex-none items-center rounded-full bg-white px-4 text-sm dark:bg-slate-900"
            >
              + {i.label}
            </Link>
          ),
        )}
      </div>
    </section>
  );
}
