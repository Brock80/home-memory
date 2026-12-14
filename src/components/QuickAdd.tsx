"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { quickAdd } from "@/app/actions";
import { cleanPhoto } from "@/lib/photo";
import {
  Field,
  inputCls,
  PAINT_BRANDS,
  PhotoButton,
  SHEENS,
  SURFACES,
  TIER1_WARNING,
  Two,
} from "./ui";

export type AddKind =
  | "receipt"
  | "appliance"
  | "photo"
  | "paint"
  | "job"
  | "quirk"
  | "outlet";
const OPTIONS: [AddKind, string, string][] = [
  ["receipt", "Scan a receipt", "Snap it, then confirm the item"],
  ["appliance", "Appliance", "Model, warranty, installer"],
  ["photo", "Photo", "Shutoff, panel, paint can"],
  ["paint", "Paint color", "Brand, name, code"],
  ["job", "Repair or renovation", "What, when, which company"],
  ["quirk", "Quirk or issue", "Something odd about the house"],
  ["outlet", "Outlet or light", "Which breaker it's on"],
];

/**
 * What the + button adds on each page of a home. Only the home page offers the full menu;
 * pages with nothing to add (reminders, import) hide the button.
 */
const PAGE_KIND: Record<string, AddKind | null> = {
  "": null,
  electrical: "outlet",
  paint: "paint",
  appliances: "appliance",
};

/** Other parts of the page can open the sheet: window.dispatchEvent(new CustomEvent("quickadd", { detail: "paint" })) */
export function openQuickAdd(kind: AddKind | null = null) {
  window.dispatchEvent(new CustomEvent("quickadd", { detail: kind }));
}

export default function QuickAdd({
  homeId,
  rooms,
  breakers,
  companies,
}: {
  homeId: string;
  rooms: string[];
  breakers: { position: number; label?: string }[];
  companies: string[];
}) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<AddKind | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [photo, setPhoto] = useState<string>();
  const [pending, start] = useTransition();
  const page = usePathname().split("/")[3] ?? "";
  const pageKind = PAGE_KIND[page];

  const show = (k: AddKind | null) => {
    setKind(k);
    setError("");
    setPhoto(undefined);
    setToast("");
    setOpen(true);
  };
  useEffect(() => {
    const h = (e: Event) => show((e as CustomEvent<AddKind | null>).detail);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("quickadd", h);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("quickadd", h);
      window.removeEventListener("keydown", esc);
    };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  // onSubmit rather than a form action, so the form keeps what was typed if saving fails.
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!kind) return;
    if (kind === "photo" || kind === "receipt") {
      if (!photo)
        return setError(
          kind === "receipt" ? "Snap the receipt first." : "Add a photo first.",
        );
      f.set("src", photo);
    }
    start(async () => {
      const r = await quickAdd(homeId, kind, f);
      if (r.ok) {
        setOpen(false);
        setToast("Saved");
      } else setError(r.error);
    });
  };

  const roomOptions = rooms.map((r) => <option key={r}>{r}</option>);

  return (
    <>
      {pageKind !== undefined && (
        <button
          onClick={() => show(pageKind)}
          aria-label={
            pageKind
              ? `Add ${OPTIONS.find((o) => o[0] === pageKind)![1].toLowerCase()}`
              : "Add something"
          }
          className="fixed bottom-24 right-5 z-20 flex h-15 w-15 items-center justify-center rounded-full bg-orange-500 text-4xl leading-none text-white shadow-lg sm:bottom-6"
        >
          +
        </button>
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-28 left-1/2 z-40 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-3 font-semibold text-white"
        >
          {toast}
        </div>
      )}

      {open && (
        <div
          className="fixed inset-0 z-30 flex items-end justify-center bg-black/45 sm:items-center"
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Add"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(20px+env(safe-area-inset-bottom))] sm:rounded-3xl dark:bg-slate-950"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold">
                {kind
                  ? OPTIONS.find((o) => o[0] === kind)![1]
                  : "What are you adding?"}
              </h2>
              <button
                onClick={() => setOpen(false)}
                className="min-h-11 rounded-xl border border-slate-300 px-4 dark:border-slate-600"
              >
                Close
              </button>
            </div>

            {!kind ? (
              <div className="mt-4 grid grid-cols-2 gap-3">
                {OPTIONS.map(([k, label, hint]) => (
                  <button
                    key={k}
                    onClick={() => show(k)}
                    className="flex min-h-21 flex-col items-center justify-center gap-1 rounded-2xl bg-slate-100 p-2 font-semibold dark:bg-slate-800"
                  >
                    {label}
                    <span className="text-center text-sm font-normal opacity-70">
                      {hint}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <form onSubmit={submit} className="mt-4 grid gap-3">
                {kind === "photo" && (
                  <>
                    <PhotoButton
                      label="Take or choose a photo"
                      src={photo}
                      onPick={(f) =>
                        cleanPhoto(f)
                          .then(setPhoto)
                          .catch(() => setError("That photo couldn't be read."))
                      }
                    />
                    <Field label="What is it?">
                      <select name="what" className={inputCls}>
                        <option value="shutoff:water">Water shutoff</option>
                        <option value="shutoff:gas">Gas shutoff</option>
                        <option value="shutoff:power">Power shutoff</option>
                        <option value="panel">Electrical panel</option>
                        <option value="paint">Paint can label</option>
                        <option value="appliance">Appliance label</option>
                        <option value="receipt">Receipt</option>
                        <option value="other">Other</option>
                      </select>
                    </Field>
                    <Field label="Room">
                      <select name="room" className={inputCls}>
                        <option value="">Not a room</option>
                        {roomOptions}
                      </select>
                    </Field>
                    <Field label="Note">
                      <input
                        name="note"
                        className={inputCls}
                        placeholder="Optional"
                      />
                    </Field>
                    <p className="text-sm opacity-70">
                      Location and camera details are removed from the photo
                      before it&apos;s saved.
                    </p>
                  </>
                )}
                {kind === "appliance" && (
                  <button
                    type="button"
                    onClick={() => show("receipt")}
                    className="min-h-11 rounded-xl border border-slate-300 px-4 font-semibold dark:border-slate-600"
                  >
                    Scan a receipt instead
                  </button>
                )}
                {kind === "receipt" && (
                  <>
                    <PhotoButton
                      label="Snap the receipt"
                      src={photo}
                      onPick={(f) =>
                        cleanPhoto(f)
                          .then(setPhoto)
                          .catch(() => setError("That photo couldn't be read."))
                      }
                    />
                    <p className="text-sm opacity-70">
                      Automatic reading of receipts comes once an AI reading
                      service is connected. For now, check the photo and fill in
                      the item.
                    </p>
                  </>
                )}
                {(kind === "appliance" || kind === "receipt") && (
                  <>
                    <Field label="What is it?">
                      <input
                        name="name"
                        required
                        className={inputCls}
                        placeholder="Dishwasher, water heater…"
                      />
                    </Field>
                    <Two>
                      <Field label="Brand">
                        <input name="brand" className={inputCls} />
                      </Field>
                      <Field label="Model">
                        <input name="model" className={inputCls} />
                      </Field>
                    </Two>
                    <Two>
                      <Field label="Room">
                        <select name="room" className={inputCls}>
                          {roomOptions}
                        </select>
                      </Field>
                      <Field label="Installed">
                        <input
                          type="month"
                          name="installedOn"
                          className={inputCls}
                        />
                      </Field>
                    </Two>
                    <Two>
                      <Field label="Warranty ends">
                        <input
                          type="month"
                          name="warrantyEnds"
                          className={inputCls}
                        />
                      </Field>
                      <Field label="Service every">
                        <select name="serviceEveryMonths" className={inputCls}>
                          <option value="">No schedule</option>
                          <option value="3">3 months</option>
                          <option value="6">6 months</option>
                          <option value="12">Year</option>
                          <option value="24">2 years</option>
                        </select>
                      </Field>
                    </Two>
                    <Two>
                      <Field label="Installer or store">
                        <input
                          name="installer"
                          list="qa-cos"
                          className={inputCls}
                        />
                      </Field>
                      <Field label="Their phone">
                        <input
                          type="tel"
                          name="installerPhone"
                          className={inputCls}
                        />
                      </Field>
                    </Two>
                    <datalist id="qa-cos">
                      {companies.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </>
                )}
                {kind === "paint" && (
                  <>
                    <Two>
                      <Field label="Room">
                        <select name="room" className={inputCls}>
                          {roomOptions}
                        </select>
                      </Field>
                      <Field label="Surface">
                        <select name="surface" className={inputCls}>
                          {SURFACES.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </Field>
                    </Two>
                    <Two>
                      <Field label="Brand">
                        <input
                          name="brand"
                          list="qa-brands"
                          required
                          className={inputCls}
                        />
                      </Field>
                      <Field label="Color name">
                        <input name="colorName" required className={inputCls} />
                      </Field>
                    </Two>
                    <Two>
                      <Field label="Code">
                        <input
                          name="colorCode"
                          className={inputCls}
                          placeholder="SW 7029"
                        />
                      </Field>
                      <Field label="Sheen">
                        <select
                          name="sheen"
                          defaultValue="Eggshell"
                          className={inputCls}
                        >
                          {SHEENS.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </Field>
                    </Two>
                    <Two>
                      <Field label="Closest color">
                        <input
                          type="color"
                          name="hex"
                          defaultValue="#d9d4c7"
                          className={`${inputCls} h-12 p-1`}
                        />
                      </Field>
                      <Field label="Leftover can">
                        <input
                          name="leftover"
                          className={inputCls}
                          placeholder="Garage shelf"
                        />
                      </Field>
                    </Two>
                    <datalist id="qa-brands">
                      {PAINT_BRANDS.map((b) => (
                        <option key={b} value={b} />
                      ))}
                    </datalist>
                  </>
                )}
                {kind === "job" && (
                  <>
                    <Two>
                      <Field label="When">
                        <input
                          type="month"
                          name="doneOn"
                          required
                          className={inputCls}
                        />
                      </Field>
                      <Field label="Type">
                        <select name="kind" className={inputCls}>
                          <option value="repair">Repair</option>
                          <option value="renovation">Renovation</option>
                          <option value="maintenance">Maintenance</option>
                        </select>
                      </Field>
                    </Two>
                    <Field label="Room or area">
                      <select name="area" className={inputCls}>
                        {roomOptions}
                      </select>
                    </Field>
                    <Field label="What was done">
                      <input name="description" required className={inputCls} />
                    </Field>
                    <Two>
                      <Field label="Company">
                        <input
                          name="company"
                          list="qa-cos"
                          className={inputCls}
                        />
                      </Field>
                      <Field label="Cost ($)">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          name="cost"
                          className={inputCls}
                        />
                      </Field>
                    </Two>
                    <datalist id="qa-cos">
                      {companies.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </>
                )}
                {kind === "quirk" && (
                  <>
                    <Two>
                      <Field label="Room or area">
                        <select name="area" className={inputCls}>
                          {roomOptions}
                        </select>
                      </Field>
                      <Field label="Status">
                        <select name="status" className={inputCls}>
                          <option value="open">Open</option>
                          <option value="watching">Watching</option>
                          <option value="fixed">Fixed</option>
                        </select>
                      </Field>
                    </Two>
                    <Field label="What's odd?">
                      <textarea
                        name="description"
                        rows={3}
                        required
                        className={`${inputCls} py-2`}
                        placeholder="What happens, when, what you've tried"
                      />
                    </Field>
                    <p className="text-sm text-amber-700 dark:text-amber-400">
                      {TIER1_WARNING}
                    </p>
                  </>
                )}
                {kind === "outlet" && (
                  <>
                    <Two>
                      <Field label="Room">
                        <select name="room" className={inputCls}>
                          {roomOptions}
                        </select>
                      </Field>
                      <Field label="Type">
                        <select name="kind" className={inputCls}>
                          <option value="outlet">Outlet</option>
                          <option value="light">Light</option>
                          <option value="appliance">Appliance</option>
                          <option value="switch">Switch</option>
                        </select>
                      </Field>
                    </Two>
                    <Field label="Which one?">
                      <input
                        name="description"
                        required
                        className={inputCls}
                        placeholder="Left of the sink, ceiling fan…"
                      />
                    </Field>
                    <Two>
                      <Field label="Breaker">
                        <select name="breaker" className={inputCls}>
                          {breakers.map((b) => (
                            <option key={b.position} value={b.position}>
                              Breaker {b.position}
                              {b.label ? ` · ${b.label}` : ""}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Grounded (3-prong)?">
                        <select name="grounded" className={inputCls}>
                          <option value="yes">Yes</option>
                          <option value="no">No</option>
                          <option value="">Not sure</option>
                        </select>
                      </Field>
                    </Two>
                  </>
                )}
                {error && (
                  <p
                    role="alert"
                    className="font-semibold text-red-700 dark:text-red-400"
                  >
                    {error}
                  </p>
                )}
                <button
                  disabled={pending}
                  className="min-h-12 rounded-xl bg-orange-500 font-semibold text-white disabled:opacity-60"
                >
                  {pending ? "Saving…" : "Save"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
