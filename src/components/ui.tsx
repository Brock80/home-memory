// Small shared form pieces, so every form looks and behaves the same.
import type { ReactNode } from "react";

export const inputCls =
  "min-h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 text-base font-normal dark:border-slate-600 dark:bg-slate-900";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1 text-sm font-semibold">
      {label}
      {children}
    </label>
  );
}

export function Two({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3">{children}</div>;
}

export function PhotoButton({ label, src, onPick }: { label: string; src?: string; onPick: (f: File) => void }) {
  return (
    <div className="grid gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" className="max-h-56 w-full rounded-xl object-cover" />}
      <label className="flex min-h-13 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 font-semibold dark:border-slate-600">
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => e.target.files?.[0] && onPick(e.target.files[0])}
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
        {src ? "Retake photo" : label}
      </label>
    </div>
  );
}

export const PAINT_BRANDS = [
  "Sherwin-Williams",
  "Benjamin Moore",
  "Behr",
  "Valspar",
  "PPG",
  "Farrow & Ball",
  "Clark+Kensington",
  "Dunn-Edwards",
];
export const SHEENS = ["Flat", "Matte", "Eggshell", "Satin", "Semi-gloss", "Gloss"];
export const SURFACES = ["Walls", "Trim", "Ceiling", "Cabinets", "Doors"];
export const TIER1_WARNING = "Don't enter alarm codes, Wi-Fi passwords, lock codes or camera locations.";
