import Link from "next/link";

const TABS = [
  ["electrical", "Electrical panel"],
  ["paint", "Paint colors"],
] as const;

export default function HomeNav({ id, current }: { id: string; current: (typeof TABS)[number][0] }) {
  return (
    <nav className="mt-3 flex flex-wrap gap-2">
      <Link href="/" className="flex min-h-11 items-center rounded-full px-3 text-sm underline">
        All homes
      </Link>
      {TABS.map(([k, label]) => (
        <Link
          key={k}
          href={`/homes/${id}/${k}`}
          aria-current={k === current ? "page" : undefined}
          className={`flex min-h-11 items-center rounded-full px-4 text-sm font-medium ${k === current ? "bg-orange-500 text-white" : "bg-slate-100 dark:bg-slate-800"}`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
