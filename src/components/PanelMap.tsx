"use client";

import { useState } from "react";
import type { Breaker, CircuitItem } from "@/lib/home";
import WithTerms from "./Term";

type RoomItems = { room: string; items: (CircuitItem & { breaker: number })[] };

function Warn({ label }: { label: string }) {
  return (
    <span title={label} className="ml-1 inline-flex align-[-3px] text-amber-600 dark:text-amber-400">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor">
        <path d="M12 3 2 21h20L12 3zm-1 7h2v5h-2v-5zm0 7h2v2h-2v-2z" />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}

const KIND: Record<CircuitItem["kind"], string> = {
  outlet: "Outlet",
  light: "Light",
  appliance: "Appliance",
  switch: "Switch",
  other: "Other",
};

export default function PanelMap({
  brand,
  mainAmps,
  breakers,
  rooms,
}: {
  brand?: string;
  mainAmps?: number;
  breakers: Breaker[];
  rooms: RoomItems[];
}) {
  const [sel, setSel] = useState<number | null>(null);
  const [room, setRoom] = useState(rooms[0]?.room ?? "");
  const current = breakers.find((b) => b.position === sel);
  const roomItems = rooms.find((r) => r.room === room)?.items ?? [];
  const pick = (n: number) => {
    setSel((s) => (s === n ? null : n));
    // Wait for the detail card to render, then bring it into view above the tab bar.
    requestAnimationFrame(() =>
      document.getElementById("breaker-detail")?.scrollIntoView({
        block: "center",
        inline: "nearest",
        behavior: "smooth",
      }),
    );
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.1fr]">
      {/* Which room? Most people start from an outlet that stopped working. */}
      <section className="min-w-0 rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
        <h2 className="text-lg font-bold">Which room?</h2>
        <div className="-mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1">
          {rooms.map((r) => (
            <button
              key={r.room}
              onClick={() => setRoom(r.room)}
              aria-pressed={r.room === room}
              className={`min-h-11 flex-none rounded-full px-4 text-sm font-medium ${r.room === room ? "bg-orange-500 text-white" : "bg-white dark:bg-slate-900"}`}
            >
              {r.room}
            </button>
          ))}
        </div>
        <ul className="mt-3 divide-y divide-slate-200 rounded-xl bg-white dark:divide-slate-700 dark:bg-slate-900">
          {roomItems.map((i, k) => (
            <li key={k} className="flex items-center justify-between gap-3 px-4 py-2">
              <span>
                <WithTerms text={i.description} />
                {i.kind === "outlet" && i.grounded === false && <Warn label="Ungrounded outlet" />}
                <span className="block text-sm opacity-60">{KIND[i.kind]}</span>
              </span>
              <button
                onClick={() => pick(i.breaker)}
                aria-pressed={i.breaker === sel}
                className={`min-h-11 flex-none rounded-lg px-3 text-sm font-semibold ${i.breaker === sel ? "bg-orange-500 text-white" : "bg-slate-100 dark:bg-slate-800"}`}
              >
                Breaker {i.breaker}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <div className="min-w-0">
        <div className="rounded-2xl bg-gradient-to-b from-slate-400 to-slate-500 p-3 shadow-md sm:p-4">
          <div className="mb-2 flex justify-between text-sm font-semibold text-white">
            <span>{brand}</span>
            <span>Main {mainAmps}A</span>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-xl bg-slate-800 p-2 sm:p-3">
            {breakers.map((b) => {
              const on = b.position === sel;
              const even = b.position % 2 === 0;
              return (
                <button
                  key={b.position}
                  onClick={() => pick(b.position)}
                  aria-pressed={on}
                  aria-label={`Breaker ${b.position}, ${b.label ?? ""}, ${b.amps} amps`}
                  className={`flex min-h-11 items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm leading-tight text-slate-50 transition-colors ${even ? "flex-row-reverse text-right" : ""} ${on ? "bg-orange-500" : sel ? "bg-slate-700 opacity-50" : "bg-slate-700 hover:bg-slate-600"}`}
                >
                  <span className="h-4 w-6 flex-none rounded-sm bg-slate-950 p-0.5">
                    <span className="block h-full w-1/2 rounded-sm bg-slate-200" />
                  </span>
                  <span>
                    <b>{b.position}</b> {b.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div id="breaker-detail" className="mt-3 scroll-mb-24" aria-live="polite">
          {current ? (
            <div className="rounded-2xl border-2 border-orange-500 p-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">
                  Breaker {current.position} · {current.amps} amps
                </h2>
                <button onClick={() => setSel(null)} className="min-h-11 rounded-lg px-3 text-sm underline">
                  Close
                </button>
              </div>
              <p className="opacity-70">
                <WithTerms text={current.label ?? ""} />
              </p>
              {current.items.length ? (
                <ul className="mt-2 space-y-1">
                  {current.items.map((i, k) => (
                    <li key={k}>
                      <b>{i.room}:</b> <WithTerms text={i.description} />
                      {i.kind === "outlet" && i.grounded === false && <Warn label="Ungrounded outlet" />}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2">
                  Nothing listed here. It&apos;s usually the second half of a <WithTerms text="240V" /> double breaker.
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm opacity-70">Tap a breaker to see what it runs.</p>
          )}
        </div>
      </div>
    </div>
  );
}
