"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { labelBreakerAction, setBreakerAction } from "@/app/actions";

type Slot = { position: number; label?: string; amps?: number; double?: boolean };
const AMPS = [15, 20, 30, 40, 50];

// The + button adds a breaker; once the page refreshes, the new label strip takes the cursor.
let focusOnMount: number | null = null;
export const focusBreakerWhenShown = (n: number) => {
  focusOnMount = n;
};

/** Grow a label strip to fit its text, so long labels wrap instead of being cut off. */
const fit = (t: HTMLTextAreaElement | null) => {
  if (!t) return;
  t.style.minHeight = "0";
  t.style.minHeight = `${t.scrollHeight}px`;
};

/** The paper strip beside a breaker. Type to label it; it saves when you leave the box. */
function Strip({
  homeId,
  slot,
  side,
  canEdit,
  style,
}: {
  homeId: string;
  slot: Slot;
  side: "l" | "r";
  canEdit: boolean;
  style: React.CSSProperties;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const saved = useRef(slot.label ?? "");
  const [value, setValue] = useState(slot.label ?? "");
  const [note, setNote] = useState("");

  useEffect(() => {
    const t = ref.current;
    fit(t);
    const onResize = () => fit(t);
    window.addEventListener("resize", onResize);
    document.fonts?.ready.then(onResize);
    if (focusOnMount === slot.position) {
      focusOnMount = null;
      t?.scrollIntoView({ block: "center" });
      t?.focus();
    }
    return () => window.removeEventListener("resize", onResize);
  }, [slot.position]);
  // Joining a double can bring over the label from the slot below.
  useEffect(() => {
    if ((slot.label ?? "") !== saved.current && document.activeElement !== ref.current) {
      saved.current = slot.label ?? "";
      setValue(saved.current);
    }
  }, [slot.label]);

  const save = async () => {
    const v = value.trim();
    if (v === saved.current) return;
    const r = await labelBreakerAction(homeId, slot.position, v);
    if (r.ok) saved.current = v;
    else setValue(saved.current);
    setNote(r.ok ? "Saved" : r.error);
    setTimeout(() => setNote(""), r.ok ? 1500 : 4000);
  };

  const name = slot.double ? `Breakers ${slot.position} and ${slot.position + 2}` : `Breaker ${slot.position}`;
  const cls = `block w-full min-w-0 resize-none overflow-hidden border-0 border-b border-[#d9d0bb] bg-[#f7f2e6] p-2 text-[15px] leading-tight text-neutral-900 focus:bg-white focus:outline-3 focus:-outline-offset-3 focus:outline-orange-500 ${side === "r" ? "rounded-r-md text-right" : "rounded-l-md"}`;
  return (
    <div className="relative min-w-0" style={style}>
      {canEdit ? (
        <textarea
          ref={ref}
          rows={1}
          maxLength={40}
          value={value}
          enterKeyHint="done"
          aria-label={`${name} label`}
          onChange={(e) => {
            setValue(e.target.value);
            fit(e.target);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
          onBlur={save}
          className={`${cls} h-full`}
        />
      ) : (
        <span className={`${cls} h-full`}>{value}</span>
      )}
      {note && (
        <span
          role="status"
          className="absolute left-1 right-1 top-full z-10 mt-1 rounded bg-slate-900 px-2 py-1 text-xs text-white"
        >
          {note}
        </span>
      )}
    </div>
  );
}

/** Amps and the double option for one breaker. */
function Options({
  homeId,
  slot,
  canDouble,
  onClose,
}: {
  homeId: string;
  slot: Slot;
  canDouble: boolean;
  onClose: () => void;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  // Shown at once; put back if the save fails.
  const [amps, setAmps] = useState(slot.amps);
  const [double, setDouble] = useState(!!slot.double);
  const change = (c: { amps?: number | null; double?: boolean }) => {
    const before = { amps, double };
    if (c.amps !== undefined) setAmps(c.amps ?? undefined);
    if (c.double !== undefined) setDouble(c.double);
    start(async () => {
      const r = await setBreakerAction(homeId, slot.position, c);
      setError(r.ok ? "" : r.error);
      if (!r.ok) {
        setAmps(before.amps);
        setDouble(before.double);
      }
    });
  };
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  const n = slot.position;
  return (
    <div
      className="fixed inset-0 z-30 flex items-end justify-center bg-black/45 sm:items-center"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Breaker ${n}`}
        className="w-full max-w-md rounded-t-3xl bg-white p-5 pb-[calc(20px+env(safe-area-inset-bottom))] sm:rounded-3xl dark:bg-slate-950"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">{double ? `Breakers ${n} and ${n + 2}` : `Breaker ${n}`}</h2>
          <button onClick={onClose} className="min-h-11 rounded-xl bg-orange-500 px-5 font-semibold text-white">
            Done
          </button>
        </div>
        <p className="mt-4 font-semibold">Amps</p>
        <div className="mt-2 flex flex-wrap gap-2" aria-busy={pending}>
          {AMPS.map((a) => (
            <button
              key={a}
              aria-pressed={amps === a}
              onClick={() => change({ amps: amps === a ? null : a })}
              className={`min-h-12 min-w-14 rounded-xl border-2 text-lg font-bold ${amps === a ? "border-orange-500 bg-orange-500 text-white" : "border-slate-200 dark:border-slate-700"}`}
            >
              {a}
            </button>
          ))}
        </div>
        <p className="mt-1 text-sm opacity-70">The number printed on the switch. Most are 15 or 20.</p>
        {(canDouble || double) && (
          <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
            <input
              type="checkbox"
              checked={double}
              onChange={(e) => change({ double: e.target.checked })}
              className="mt-0.5 h-6 w-6 accent-orange-500"
            />
            <span>
              <b>Double breaker</b>
              <span className="block text-sm opacity-70">
                Joins breakers {n} and {n + 2} under one label. Used for a range, dryer, A/C or water heater.
              </span>
            </span>
          </label>
        )}
        {error && <p className="mt-3 text-red-700 dark:text-red-400">{error}</p>}
      </div>
    </div>
  );
}

/**
 * Looks like the panel door: breakers numbered odd down the left and even down the right,
 * with a paper label strip on the outside of each column. A double spans two slots.
 */
export default function BreakerPanel({
  homeId,
  breakers,
  canEdit,
}: {
  homeId: string;
  breakers: Slot[];
  canEdit: boolean;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const by = new Map(breakers.map((b) => [b.position, b]));
  const max = Math.max(0, ...breakers.map((b) => b.position));
  const covered = (n: number) => !!by.get(n - 2)?.double;
  const cells = [];
  for (let n = 1; n <= max; n++) {
    const b = by.get(n);
    if (!b || covered(n)) continue;
    const left = n % 2 === 1;
    const gridRow = `${Math.ceil(n / 2)} / span ${b.double ? 2 : 1}`;
    cells.push(
      <Strip
        key={`l${n}`}
        homeId={homeId}
        slot={b}
        side={left ? "l" : "r"}
        canEdit={canEdit}
        style={{ gridRow, gridColumn: left ? 1 : 5 }}
      />,
      <button
        key={`b${n}`}
        type="button"
        disabled={!canEdit}
        onClick={() => setOpen(n)}
        style={{ gridRow, gridColumn: left ? 2 : 4 }}
        aria-label={`Breaker ${n}${b.double ? ` and ${n + 2}, double` : ""}${b.amps ? `, ${b.amps} amps` : ""}. Set amps`}
        className="flex items-center justify-between gap-0.5 rounded-sm bg-[#1d2124] px-1.5 text-xs font-bold text-slate-100 shadow-[inset_0_0_0_2px_#2c3236] focus-visible:outline-3 focus-visible:outline-orange-500"
      >
        <span className="min-w-4 text-center leading-tight">
          {n}
          {b.double && (
            <>
              <br />
              {n + 2}
            </>
          )}
        </span>
        <span
          aria-hidden="true"
          className={`w-3.5 rounded-xs bg-slate-200 shadow-[0_2px_0_#99a] ${b.double ? "h-[calc(100%-22px)] min-h-10 w-4" : "h-6"}`}
        />
        <span className="min-w-4 text-center text-white">{b.amps ?? ""}</span>
      </button>,
    );
  }
  const slot = open === null ? undefined : by.get(open);
  const below = open === null ? undefined : by.get(open + 2);
  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-xl bg-[#9aa1a5] px-2.5 py-3.5 shadow-[inset_0_0_0_3px_#7d8589]">
        {breakers.length === 0 && (
          <p className="p-6 text-center text-white">No breakers yet. Tap + to add the first one.</p>
        )}
        <div
          className="grid grid-cols-[minmax(0,1fr)_58px_10px_58px_minmax(0,1fr)] gap-y-[3px]"
          style={{ gridTemplateRows: `repeat(${Math.ceil(max / 2)}, minmax(46px, auto))` }}
        >
          {cells}
        </div>
      </div>
      {canEdit && (
        <p className="mt-3 text-center text-sm opacity-70">
          Type on the paper strip to label a breaker. Tap a breaker to set its amps or make it a double.
        </p>
      )}
      {slot && (
        <Options homeId={homeId} slot={slot} canDouble={!!below && !below.double} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}
