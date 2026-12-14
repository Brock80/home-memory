// Warranties, maintenance schedule, reminders and the home health score.
import { completion, type Appliance, type Home } from "./home";

const ym = (s?: string): Date | null => {
  const m = s && /^(\d{4})-(\d{2})/.exec(s);
  return m ? new Date(+m[1], +m[2] - 1, 1) : null;
};
const addMonths = (s: string, n: number) => {
  const d = ym(s)!;
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
};
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const daysBetween = (from: Date, to: Date) =>
  Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / 864e5);
export const monthLabel = (s?: string) =>
  ym(s) ? ym(s)!.toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "";

export type WarrantyState = { state: "none" } | { state: "active" | "ending" | "ended"; days: number; label: string };

/** A warranty "ending YYYY-MM" covers that whole month. Ending = within 90 days. */
export function warranty(a: Appliance, today = new Date()): WarrantyState {
  if (!a.warrantyEnds || !ym(a.warrantyEnds)) return { state: "none" };
  const days = daysBetween(today, addMonths(a.warrantyEnds, 1));
  const label = monthLabel(a.warrantyEnds);
  return {
    state: days < 0 ? "ended" : days <= 90 ? "ending" : "active",
    days,
    label,
  };
}

export interface ScheduleItem {
  kind: "task" | "service";
  index: number;
  title: string;
  everyMonths: number;
  last?: string;
  due: Date;
  days: number;
  who?: string;
  phone?: string;
}

/** Everything with a schedule. Never done counts as due today. */
export function schedule(h: Home, today = new Date()): ScheduleItem[] {
  const items: Omit<ScheduleItem, "due" | "days">[] = [
    ...(h.tasks ?? []).map((t, index) => ({
      kind: "task" as const,
      index,
      title: t.title,
      everyMonths: t.everyMonths,
      last: t.lastDone,
    })),
    ...(h.appliances ?? []).flatMap((a, index) =>
      a.serviceEveryMonths
        ? [
            {
              kind: "service" as const,
              index,
              title: `Service the ${a.name.toLowerCase()}`,
              everyMonths: a.serviceEveryMonths,
              last: a.lastServiced,
              who: a.installer,
              phone: a.installerPhone,
            },
          ]
        : [],
    ),
  ];
  return items
    .map((x) => {
      const due = x.last && ym(x.last) ? addMonths(x.last, x.everyMonths) : startOfDay(today);
      return { ...x, due, days: daysBetween(today, due) };
    })
    .sort((a, b) => a.days - b.days);
}

export interface Reminder {
  title: string;
  days: number;
  kind: "maintenance" | "warranty";
  ref?: ScheduleItem;
  who?: string;
  phone?: string;
  label?: string;
}

/** Maintenance due within 30 days (or overdue) and warranties ending within 90 days. */
export function reminders(h: Home, today = new Date()): Reminder[] {
  const m: Reminder[] = schedule(h, today)
    .filter((x) => x.days <= 30)
    .map((x) => ({
      title: x.title,
      days: x.days,
      kind: "maintenance",
      ref: x,
      who: x.who,
      phone: x.phone,
    }));
  const w: Reminder[] = (h.appliances ?? []).flatMap((a) => {
    const s = warranty(a, today);
    return s.state === "ending"
      ? [
          {
            title: `${a.name} warranty ends`,
            days: s.days,
            kind: "warranty" as const,
            who: a.installer,
            phone: a.installerPhone,
            label: s.label,
          },
        ]
      : [];
  });
  return [...m, ...w].sort((a, b) => a.days - b.days);
}

/** Half "records filled in", half "upkeep on time". 0 to 100. */
export function healthScore(h: Home, today = new Date()) {
  const records = completion(h).percent;
  const sched = schedule(h, today);
  const onTime = sched.length ? Math.round((sched.filter((x) => x.days >= 0).length / sched.length) * 100) : 100;
  return { score: Math.round(records / 2 + onTime / 2), records, onTime };
}

export const DEFAULT_TASKS = [
  { title: "Replace furnace or HVAC filter", everyMonths: 3 },
  { title: "Test smoke and CO detectors", everyMonths: 6 },
  { title: "Clean gutters", everyMonths: 6 },
  { title: "Clean dryer vent", everyMonths: 12 },
];
