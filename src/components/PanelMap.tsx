"use client";

import { useState } from "react";
import type { Breaker, CircuitItem } from "@/lib/home";

type RoomItems = { room: string; items: (CircuitItem & { breaker: number })[] };

export default function PanelMap({ brand, mainAmps, breakers, rooms }: { brand?: string; mainAmps?: number; breakers: Breaker[]; rooms: RoomItems[] }) {
  const [sel, setSel] = useState<number | null>(null);
  const toggle = (n: number) => setSel((s) => (s === n ? null : n));
  const current = breakers.find((b) => b.position === sel);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] items-start">
      <div>
        <div className="rounded-2xl bg-gradient-to-b from-slate-400 to-slate-500 p-4 shadow-md">
          <div className="mb-2 flex justify-between text-sm font-semibold text-white">
            <span>{brand}</span>
            <span>Main {mainAmps}A</span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-xl bg-slate-800 p-3">
            {breakers.map((b) => {
              const on = b.position === sel;
              const even = b.position % 2 === 0;
              return (
                <button
                  key={b.position}
                  onClick={() => toggle(b.position)}
                  aria-pressed={on}
                  className={`flex min-h-11 items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm leading-tight text-slate-50 transition-colors ${even ? "flex-row-reverse text-right" : ""} ${on ? "bg-orange-500" : sel ? "bg-slate-700 opacity-50" : "bg-slate-700 hover:bg-slate-600"}`}
                >
                  <span className="h-4 w-6 flex-none rounded-sm bg-slate-950 p-0.5">
                    <span className="block h-full w-1/2 rounded-sm bg-slate-200" />
                  </span>
                  <span>
                    <b>{b.position}</b> {b.label}
                    <span className="block text-xs opacity-70">{b.amps}A</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <p className="mt-3 text-sm opacity-70">Tap a breaker to see everything on it. Tap an outlet or light to find its breaker.</p>
      </div>

      <section className="rounded-2xl bg-slate-100 p-5 dark:bg-slate-800">
        {current ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold">
                Breaker {current.position} · {current.amps}A
              </h2>
              <button onClick={() => setSel(null)} className="min-h-11 rounded-lg border border-slate-300 px-3 dark:border-slate-600">
                Show all
              </button>
            </div>
            <p className="opacity-70">{current.label}</p>
            {current.items.length ? (
              <ul className="mt-3 list-disc pl-5">
                {current.items.map((i, k) => (
                  <li key={k}>
                    <b>{i.room}</b>: {i.kind}, {i.description}
                    {i.kind === "outlet" && i.grounded !== undefined && (
                      <span className={i.grounded ? "text-green-700 dark:text-green-400" : "font-semibold text-red-700 dark:text-red-400"}> {i.grounded ? "grounded" : "ungrounded"}</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3">Nothing listed. Often the second half of a 240V double breaker.</p>
            )}
          </>
        ) : (
          <>
            <h2 className="text-xl font-bold">By room</h2>
            {rooms.map((r) => (
              <div key={r.room} className="border-b border-slate-300 py-3 dark:border-slate-600">
                <h3 className="font-semibold">{r.room}</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {r.items.map((i, k) => (
                    <button key={k} onClick={() => toggle(i.breaker)} className="min-h-9 rounded-full border border-slate-300 bg-white px-3 text-sm dark:border-slate-600 dark:bg-slate-900">
                      {i.description} · #{i.breaker}
                      {i.kind === "outlet" && i.grounded === false && <span className="ml-1 text-xs font-semibold text-red-700 dark:text-red-400">ungrounded</span>}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </>
        )}
      </section>
    </div>
  );
}
