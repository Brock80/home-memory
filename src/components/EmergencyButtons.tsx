"use client";

import { useState } from "react";
import type { Shutoff } from "@/lib/home";

const NAME: Record<Shutoff["kind"], string> = {
  water: "Water",
  gas: "Gas",
  power: "Power",
  other: "Other",
};
const ICON: Record<Shutoff["kind"], string> = {
  water: "M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z",
  gas: "M12 3c3 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3 0-5 1-8z",
  power: "M13 2 4 14h7l-1 8 9-12h-7z",
  other: "M12 4v16M4 12h16",
};

/** Three big buttons; tap one to see where that shutoff is. */
export default function EmergencyButtons({ shutoffs }: { shutoffs: (Shutoff & { photo?: string })[] }) {
  const [open, setOpen] = useState<Shutoff["kind"] | null>(null);
  const current = shutoffs.find((s) => s.kind === open);

  return (
    <section
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900"
      aria-labelledby="emg-h"
    >
      <h2 id="emg-h" className="text-lg font-semibold">
        Shut off
      </h2>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {shutoffs.map((s) => {
          const on = s.kind === open;
          return (
            <button
              key={s.kind}
              onClick={() => setOpen(on ? null : s.kind)}
              aria-expanded={on}
              aria-controls="emg-detail"
              className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl font-semibold ${on ? "bg-danger text-white dark:text-slate-950" : "bg-slate-100 text-danger dark:bg-slate-800"}`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              >
                <path d={ICON[s.kind]} />
              </svg>
              {NAME[s.kind]}
            </button>
          );
        })}
      </div>
      {current && (
        <div id="emg-detail" className="mt-3 rounded-xl bg-slate-100 p-4 dark:bg-slate-800">
          {current.photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={current.photo}
              alt={`Photo of the ${NAME[current.kind].toLowerCase()} shutoff`}
              className="mb-3 max-h-64 w-full rounded-lg object-cover"
            />
          )}
          <p className="text-lg">{current.location ?? "Not filled in yet."}</p>
          {current.kind === "gas" && (
            <p className="mt-2 text-sm font-semibold text-red-800 dark:text-red-300">
              Smell gas? Get everyone outside first, then call 911 and the gas company.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
