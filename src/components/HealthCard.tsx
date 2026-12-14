import Link from "next/link";
import type { ReactNode } from "react";
import type { Reminder } from "@/lib/upkeep";

/** Home health: half records filled in, half upkeep on time. */
export default function HealthCard({
  score,
  records,
  onTime,
  due,
  homeId,
  children,
}: {
  score: number;
  records: number;
  onTime: number;
  due: Reminder[];
  homeId: string;
  /** Extra content under the bars, such as the basics still missing. */
  children?: ReactNode;
}) {
  const color = score >= 80 ? "#3e8e6a" : score >= 60 ? "#d9a13b" : "#c8573e";
  const bar = (label: string, v: number) => (
    <div className="grid grid-cols-[7.5em_minmax(0,1fr)_3em] items-center gap-2 text-sm">
      <span>{label}</span>
      <span className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <span className="block h-full bg-brand" style={{ width: `${v}%` }} />
      </span>
      <span>{v}%</span>
    </div>
  );
  return (
    <section className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div
        className="grid h-24 w-24 place-items-center rounded-full"
        style={{
          background: `conic-gradient(${color} ${score * 3.6}deg, rgb(168 158 144 / .25) 0)`,
        }}
        role="img"
        aria-label={`Home health ${score} out of 100`}
      >
        <span className="grid h-19 w-19 place-items-center rounded-full bg-white text-3xl font-bold dark:bg-slate-900">
          {score}
        </span>
      </div>
      <div className="grid gap-1">
        <b>Home health</b>
        {bar("Records", records)}
        {bar("Upkeep on time", onTime)}
        {due.length ? (
          <Link href={`/homes/${homeId}/reminders`} className="text-sm underline">
            {due.length === 1 ? "1 thing needs" : `${due.length} things need`} attention: {due[0].title.toLowerCase()}
            {due.length > 1 ? "…" : ""}
          </Link>
        ) : (
          <span className="text-sm opacity-70">Nothing due this month.</span>
        )}
        {children}
      </div>
    </section>
  );
}
