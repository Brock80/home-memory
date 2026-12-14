"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createHomeAction } from "@/app/actions";
import { Field, inputCls, PAINT_BRANDS, SHEENS, SURFACES, Two } from "./ui";

const ROOMS = [
  "Kitchen",
  "Living room",
  "Dining room",
  "Primary bedroom",
  "Bedroom 2",
  "Bedroom 3",
  "Bathroom",
  "Half bath",
  "Laundry",
  "Basement",
  "Garage",
  "Attic",
  "Office",
  "Exterior",
];
const STEPS = ["Name", "Rooms", "Shutoffs", "Panel", "Paint", "Done"];
const SHUT = [
  ["water", "Water", "Basement, by the water meter"],
  ["gas", "Gas", "Outside by the meter, needs a wrench"],
  ["power", "Power", "Main breaker at the top of the panel"],
] as const;

/** Five short steps. Everything can be skipped and added later with the + button. */
export default function SetupWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [addr, setAddr] = useState({ line1: "", city: "" });
  const [rooms, setRooms] = useState<string[]>(["Kitchen", "Living room", "Primary bedroom", "Bathroom"]);
  const [extra, setExtra] = useState("");
  const [shut, setShut] = useState<Record<string, string>>({});
  const [panel, setPanel] = useState({
    brand: "",
    amps: "200",
    count: "42",
    where: "",
  });
  const [paint, setPaint] = useState({
    room: "",
    surface: "Walls",
    brand: "",
    colorName: "",
    colorCode: "",
    sheen: "Eggshell",
    hex: "#d9d4c7",
  });
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const toggle = (r: string) => setRooms((rs) => (rs.includes(r) ? rs.filter((x) => x !== r) : [...rs, r]));
  const next = () => {
    if (step === 1 && !rooms.length) return setError("Pick at least one room.");
    setError("");
    if (step === 3 && !paint.room) setPaint((p) => ({ ...p, room: rooms[0] }));
    setStep((s) => s + 1);
    window.scrollTo(0, 0);
  };
  const finish = () =>
    start(async () => {
      const r = await createHomeAction({
        nickname: name,
        address: addr.line1.trim() ? addr : undefined,
        rooms,
        shutoffs: SHUT.map(([k]) => ({ kind: k, location: shut[k] })),
        panel: {
          brand: panel.brand || undefined,
          mainAmps: Number(panel.amps),
          location: panel.where || undefined,
          breakerCount: Number(panel.count),
        },
        paint: paint.brand ? { ...paint, room: paint.room || rooms[0] } : undefined,
      });
      if (r.ok) router.push(`/homes/${r.id}`);
      else setError(r.error);
    });

  return (
    <div>
      <div className="flex gap-1.5" aria-hidden="true">
        {STEPS.map((s, i) => (
          <span
            key={s}
            className={`h-2 flex-1 rounded-full ${i <= step ? "bg-brand" : "bg-slate-200 dark:bg-slate-700"}`}
          />
        ))}
      </div>
      <p className="mt-3 text-sm opacity-60">
        Step {step + 1} of {STEPS.length} · about 5 minutes total
      </p>

      <div className="mt-2 grid gap-4">
        {step === 0 && (
          <>
            <h1 className="text-3xl font-bold">Let&apos;s set up your home</h1>
            <p className="opacity-70">Five quick steps. You can skip anything and come back later.</p>
            <Field label="What do you call your home?">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputCls}
                placeholder="For example: Maple Street house"
              />
            </Field>
            <Field label="Street address (optional)">
              <input
                value={addr.line1}
                onChange={(e) => setAddr((a) => ({ ...a, line1: e.target.value }))}
                className={inputCls}
                autoComplete="address-line1"
                placeholder="So you can find it again later"
              />
            </Field>
            <Field label="City (optional)">
              <input
                value={addr.city}
                onChange={(e) => setAddr((a) => ({ ...a, city: e.target.value }))}
                className={inputCls}
                autoComplete="address-level2"
              />
            </Field>
            <p className="text-sm opacity-70">
              Your address stays private. It only becomes searchable if you choose to publish Home Facts for buyers
              later.
            </p>
            <p className="text-sm opacity-70">
              We never ask for alarm codes, Wi-Fi passwords, lock codes or camera locations, and you shouldn&apos;t
              enter them anywhere.
            </p>
          </>
        )}
        {step === 1 && (
          <>
            <h1 className="text-3xl font-bold">Which rooms do you have?</h1>
            <p className="opacity-70">Tap to add or remove.</p>
            <div className="flex flex-wrap gap-2">
              {[...new Set([...ROOMS, ...rooms])].map((r) => (
                <button
                  key={r}
                  onClick={() => toggle(r)}
                  aria-pressed={rooms.includes(r)}
                  className={`min-h-11 rounded-full px-4 text-sm ${rooms.includes(r) ? "bg-brand text-brand-ink" : "border border-slate-300 dark:border-slate-600"}`}
                >
                  {r}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (extra.trim()) setRooms((rs) => [...new Set([...rs, extra.trim()])]);
                setExtra("");
              }}
              className="flex gap-2"
            >
              <input
                value={extra}
                onChange={(e) => setExtra(e.target.value)}
                className={inputCls}
                placeholder="Another room: sunroom, workshop…"
                aria-label="Another room"
              />
              <button className="min-h-11 rounded-xl border border-slate-300 px-4 dark:border-slate-600">Add</button>
            </form>
          </>
        )}
        {step === 2 && (
          <>
            <h1 className="text-3xl font-bold">Where are your shutoffs?</h1>
            <p className="opacity-70">
              The page a house sitter needs in an emergency. Add photos afterwards with the + button.
            </p>
            {SHUT.map(([k, label, hint]) => (
              <Field key={k} label={`${label}: where is it, and how do you turn it?`}>
                <textarea
                  rows={2}
                  value={shut[k] ?? ""}
                  onChange={(e) => setShut((s) => ({ ...s, [k]: e.target.value }))}
                  className={`${inputCls} py-2`}
                  placeholder={hint}
                />
              </Field>
            ))}
          </>
        )}
        {step === 3 && (
          <>
            <h1 className="text-3xl font-bold">Your electrical panel</h1>
            <p className="opacity-70">You can map outlets and lights to breakers any time with the + button.</p>
            <Field label="Brand (on the panel door)">
              <input
                value={panel.brand}
                onChange={(e) => setPanel({ ...panel, brand: e.target.value })}
                className={inputCls}
                placeholder="Square D, Siemens, Eaton…"
              />
            </Field>
            <Two>
              <Field label="Main breaker size">
                <select
                  value={panel.amps}
                  onChange={(e) => setPanel({ ...panel, amps: e.target.value })}
                  className={inputCls}
                >
                  {["60", "100", "125", "150", "200", "400"].map((a) => (
                    <option key={a} value={a}>
                      {a} amps
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="How many breakers?">
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={panel.count}
                  onChange={(e) => setPanel({ ...panel, count: e.target.value })}
                  className={inputCls}
                />
              </Field>
            </Two>
            <Field label="Where is the panel?">
              <input
                value={panel.where}
                onChange={(e) => setPanel({ ...panel, where: e.target.value })}
                className={inputCls}
                placeholder="Garage wall, basement…"
              />
            </Field>
          </>
        )}
        {step === 4 && (
          <>
            <h1 className="text-3xl font-bold">Add one paint color</h1>
            <p className="opacity-70">Grab any leftover can. The label has the brand, name and code. Optional.</p>
            <Two>
              <Field label="Room">
                <select
                  value={paint.room}
                  onChange={(e) => setPaint({ ...paint, room: e.target.value })}
                  className={inputCls}
                >
                  {rooms.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </Field>
              <Field label="Surface">
                <select
                  value={paint.surface}
                  onChange={(e) => setPaint({ ...paint, surface: e.target.value })}
                  className={inputCls}
                >
                  {SURFACES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
            </Two>
            <Two>
              <Field label="Brand">
                <input
                  list="setup-brands"
                  value={paint.brand}
                  onChange={(e) => setPaint({ ...paint, brand: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Color name">
                <input
                  value={paint.colorName}
                  onChange={(e) => setPaint({ ...paint, colorName: e.target.value })}
                  className={inputCls}
                />
              </Field>
            </Two>
            <Two>
              <Field label="Color code">
                <input
                  value={paint.colorCode}
                  onChange={(e) => setPaint({ ...paint, colorCode: e.target.value })}
                  className={inputCls}
                  placeholder="SW 7029"
                />
              </Field>
              <Field label="Sheen">
                <select
                  value={paint.sheen}
                  onChange={(e) => setPaint({ ...paint, sheen: e.target.value })}
                  className={inputCls}
                >
                  {SHEENS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
            </Two>
            <Field label="Closest color">
              <input
                type="color"
                value={paint.hex}
                onChange={(e) => setPaint({ ...paint, hex: e.target.value })}
                className={`${inputCls} h-12 p-1`}
              />
            </Field>
            <datalist id="setup-brands">
              {PAINT_BRANDS.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </>
        )}
        {step === 5 && (
          <>
            <h1 className="text-3xl font-bold">You&apos;re set up</h1>
            <p className="opacity-70">
              Here&apos;s what goes into your home record. Add the rest any time with the + button.
            </p>
            <ul className="grid gap-2">
              {[
                ["Name", name.trim() || "My home"],
                ["Rooms", `${rooms.length} rooms`],
                ["Shutoffs", `${SHUT.filter(([k]) => shut[k]?.trim()).length} of 3 described`],
                ["Electrical panel", `${panel.count} breakers, ${panel.amps} amp main`],
                ["Paint", paint.brand ? `${paint.colorName || paint.brand}` : "Skipped"],
              ].map(([a, b]) => (
                <li key={a}>
                  <span className="font-bold text-green-700 dark:text-green-400">✓</span> <b>{a}:</b> {b}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-4 font-semibold text-red-700 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="mt-6 flex justify-between gap-3">
        {step > 0 ? (
          <button
            onClick={() => setStep((s) => s - 1)}
            className="min-h-12 rounded-xl border border-slate-300 px-5 dark:border-slate-600"
          >
            Back
          </button>
        ) : (
          <Link
            href="/"
            className="flex min-h-12 items-center rounded-xl border border-slate-300 px-5 dark:border-slate-600"
          >
            Cancel
          </Link>
        )}
        <div className="flex gap-2">
          {step === 4 && (
            <button
              onClick={() => {
                setPaint((p) => ({ ...p, brand: "", colorName: "" }));
                next();
              }}
              className="min-h-12 rounded-xl border border-slate-300 px-5 dark:border-slate-600"
            >
              Skip
            </button>
          )}
          {step < 5 ? (
            <button onClick={next} className="min-h-12 rounded-xl bg-brand px-6 font-semibold text-brand-ink">
              Next
            </button>
          ) : (
            <button
              onClick={finish}
              disabled={pending}
              className="min-h-12 rounded-xl bg-brand px-6 font-semibold text-brand-ink disabled:opacity-60"
            >
              {pending ? "Creating…" : "Go to my home"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
