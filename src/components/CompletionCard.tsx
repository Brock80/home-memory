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

/** The basics still missing, as one-tap chips. Shown inside the home health card. */
export default function MissingChips({ items }: { items: CompletionItem[] }) {
  const missing = items.filter((i) => !i.done);
  if (!missing.length) return null;
  const cls =
    "flex min-h-10 flex-none items-center rounded-full border border-slate-200 bg-white px-4 text-sm dark:border-slate-700 dark:bg-slate-900";
  return (
    <div className="-mx-1 mt-1 flex gap-2 overflow-x-auto px-1">
      {missing.map((i) => {
        const kind = ACTION[i.key];
        return kind ? (
          <button key={i.key} onClick={() => openQuickAdd(kind)} className={cls}>
            + {i.label}
          </button>
        ) : (
          <Link key={i.key} href="/setup" className={cls}>
            + {i.label}
          </Link>
        );
      })}
    </div>
  );
}
