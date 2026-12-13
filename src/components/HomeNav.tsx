import Link from "next/link";

const TABS = [
  ["", "Home", "M3 11 12 4l9 7v9h-6v-6H9v6H3z"],
  ["electrical", "Electrical", "M13 2 4 14h7l-1 8 9-12h-7z"],
  ["paint", "Paint", "M4 4h13v5H4zM17 6h3v6h-8v3"],
] as const;

export type Tab = (typeof TABS)[number][0];

/** Top pills on a computer, a fixed bottom tab bar on a phone. */
export default function HomeNav({ id, current }: { id: string; current: Tab }) {
  return (
    <>
      <nav className="mt-3 hidden flex-wrap gap-2 sm:flex">
        <Link href="/" className="flex min-h-11 items-center rounded-full px-3 text-sm underline">
          All homes
        </Link>
        {TABS.map(([k, label]) => (
          <Link
            key={k}
            href={`/homes/${id}${k ? `/${k}` : ""}`}
            aria-current={k === current ? "page" : undefined}
            className={`flex min-h-11 items-center rounded-full px-4 text-sm font-medium ${k === current ? "bg-orange-500 text-white" : "bg-slate-100 dark:bg-slate-800"}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      <nav className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-3 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden dark:border-slate-700 dark:bg-slate-950/95">
        {TABS.map(([k, label, d]) => (
          <Link
            key={k}
            href={`/homes/${id}${k ? `/${k}` : ""}`}
            aria-current={k === current ? "page" : undefined}
            className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium ${k === current ? "text-orange-600 dark:text-orange-400" : "opacity-70"}`}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
              <path d={d} />
            </svg>
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
