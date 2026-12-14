import Link from "next/link";

const TABS = [
  ["", "Home", "M3 11 12 4l9 7v9h-6v-6H9v6H3z"],
  ["electrical", "Electrical", "M13 2 4 14h7l-1 8 9-12h-7z"],
  ["paint", "Paint", "M4 4h13v5H4zM17 6h3v6h-8v3"],
  ["appliances", "Appliances", "M6 3h12v18H6zM6 9h12M9 6h1"],
  ["reminders", "Reminders", "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20h4"],
] as const;

export type Tab = (typeof TABS)[number][0];

/** Top pills on a computer, a fixed bottom tab bar on a phone. */
export default function HomeNav({ id, current, due = 0 }: { id: string; current: Tab; due?: number }) {
  const badge = (k: Tab) =>
    k === "reminders" && due > 0 ? (
      <span
        className="absolute -top-1 left-1/2 ml-2 rounded-full bg-red-600 px-1.5 text-[11px] leading-[18px] font-bold text-white sm:static sm:ml-2"
        aria-label={`${due} due`}
      >
        {due}
      </span>
    ) : null;
  return (
    <>
      {current === "" && (
        <Link href="/" className="mt-1 inline-flex min-h-11 items-center text-sm underline opacity-70">
          Switch home
        </Link>
      )}
      <nav className="mt-3 hidden flex-wrap gap-2 sm:flex">
        {TABS.map(([k, label]) => (
          <Link
            key={k}
            href={`/homes/${id}${k ? `/${k}` : ""}`}
            aria-current={k === current ? "page" : undefined}
            className={`flex min-h-11 items-center rounded-full px-4 text-sm font-medium ${k === current ? "bg-orange-500 text-white" : "bg-slate-100 dark:bg-slate-800"}`}
          >
            {label}
            {badge(k)}
          </Link>
        ))}
      </nav>
      <nav className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden dark:border-slate-700 dark:bg-slate-950/95">
        {TABS.map(([k, label, d]) => (
          <Link
            key={k}
            href={`/homes/${id}${k ? `/${k}` : ""}`}
            aria-current={k === current ? "page" : undefined}
            className={`relative flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${k === current ? "text-orange-600 dark:text-orange-400" : "opacity-70"}`}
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
              <path d={d} />
            </svg>
            {label}
            {badge(k)}
          </Link>
        ))}
      </nav>
    </>
  );
}
