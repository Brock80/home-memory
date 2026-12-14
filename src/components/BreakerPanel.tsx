"use client";

import { useEffect, useRef, useState } from "react";
import { labelBreakerAction } from "@/app/actions";

type Slot = { position: number; label?: string };

// The + button adds a breaker; once the page refreshes, the new label box takes the cursor.
let focusOnMount: number | null = null;
export const focusBreakerWhenShown = (n: number) => {
  focusOnMount = n;
};

/** Size a label box to its text, so long labels wrap instead of being cut off. */
const fit = (t: HTMLTextAreaElement | null) => {
  if (!t) return;
  t.style.height = "auto";
  t.style.height = `${t.scrollHeight}px`;
};

function Label({ homeId, slot, side, canEdit }: { homeId: string; slot: Slot; side: "l" | "r"; canEdit: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const saved = useRef(slot.label ?? "");
  const [value, setValue] = useState(slot.label ?? "");
  const [note, setNote] = useState("");

  useEffect(() => {
    fit(ref.current);
    const t = ref.current;
    const onResize = () => fit(t);
    window.addEventListener("resize", onResize);
    document.fonts?.ready.then(onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  useEffect(() => {
    if (focusOnMount !== slot.position) return;
    focusOnMount = null;
    ref.current?.scrollIntoView({ block: "center" });
    ref.current?.focus();
  }, [slot.position]);

  const save = async () => {
    const v = value.trim();
    if (v === saved.current) return;
    const r = await labelBreakerAction(homeId, slot.position, v);
    if (r.ok) {
      saved.current = v;
      setNote("Saved");
      setTimeout(() => setNote(""), 1500);
    } else {
      setValue(saved.current);
      setNote(r.error);
      setTimeout(() => setNote(""), 4000);
    }
  };

  const box = `block min-h-10 w-full min-w-0 resize-none overflow-hidden rounded-md bg-slate-50 px-2 py-2 text-[15px] leading-tight text-slate-900 placeholder:italic placeholder:text-slate-500 focus:outline-3 focus:outline-orange-500 sm:px-3 sm:text-base ${side === "r" ? "text-right" : ""}`;
  return (
    <label
      className={`flex min-h-13 items-center gap-1.5 rounded-lg bg-slate-700 p-1.5 sm:gap-2 ${side === "r" ? "flex-row-reverse" : ""}`}
    >
      <span className="w-5 flex-none text-center text-sm font-bold text-white sm:w-6 sm:text-base">
        {slot.position}
      </span>
      <span aria-hidden="true" className="hidden h-4 w-5.5 flex-none rounded-sm bg-slate-950 p-0.5 sm:block">
        <span className={`block h-full w-2.5 rounded-xs bg-slate-300 ${side === "r" ? "ml-auto" : ""}`} />
      </span>
      <span className="relative min-w-0 flex-1">
        {canEdit ? (
          <textarea
            ref={ref}
            rows={1}
            maxLength={40}
            value={value}
            enterKeyHint="done"
            placeholder="Add label"
            aria-label={`Breaker ${slot.position} label`}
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
            className={box}
          />
        ) : (
          <span className={`${box} flex items-center ${side === "r" ? "justify-end" : ""}`}>
            {value || <span className="italic text-slate-500">Not labeled</span>}
          </span>
        )}
        {note && (
          <span
            role="status"
            className="absolute -bottom-1 left-1 right-1 translate-y-full rounded bg-slate-900 px-2 py-1 text-xs text-white z-10"
          >
            {note}
          </span>
        )}
      </span>
    </label>
  );
}

/** A panel door: breakers numbered odd down the left, even down the right, a label box beside each. */
export default function BreakerPanel({
  homeId,
  mainAmps,
  breakers,
  canEdit,
}: {
  homeId: string;
  mainAmps?: number;
  breakers: Slot[];
  canEdit: boolean;
}) {
  const by = new Map(breakers.map((b) => [b.position, b]));
  const rows = Math.ceil(Math.max(0, ...breakers.map((b) => b.position)) / 2);
  const cell = (n: number, side: "l" | "r") => {
    const b = by.get(n);
    return b ? <Label key={n} homeId={homeId} slot={b} side={side} canEdit={canEdit} /> : <span key={n} />;
  };
  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-2xl bg-slate-500 p-2.5 shadow-inner dark:bg-slate-600">
        <p className="pb-2.5 pt-1 text-center text-sm font-semibold tracking-wide text-slate-50">
          Main {mainAmps ? `${mainAmps}A` : ""}
        </p>
        {breakers.length === 0 && (
          <p className="p-6 text-center text-white">No breakers yet. Tap + to add the first one.</p>
        )}
        <div className="grid grid-cols-[minmax(0,1fr)_8px_minmax(0,1fr)] gap-1.5">
          {Array.from({ length: rows }, (_, i) => [
            cell(2 * i + 1, "l"),
            <span key={`s${i}`} aria-hidden="true" className="rounded-sm bg-slate-800" />,
            cell(2 * i + 2, "r"),
          ])}
        </div>
      </div>
      {canEdit && (
        <p className="mt-3 text-center text-sm opacity-70">
          Tap a breaker to type what it controls. It saves on its own.
        </p>
      )}
    </div>
  );
}
