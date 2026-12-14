// Answers plain-English questions from the home's own records, with no outside AI service.
// It recognizes a few question shapes; anything else falls back to the normal search results.
import type { Home } from "./home";
import { monthLabel, warranty } from "./upkeep";

const STOP = new Set(
  "when what who where which how is was were did does do the a an my of on in it i last time to for has have been our we me any".split(
    " ",
  ),
);
const INTENT_WORDS =
  /^(serviced|service|warranty|breaker|installed|install|company|call|repaired|replaced|painted|color|colour|paint|shut|shutoff|off|turn)$/;

export const isQuestion = (q: string) =>
  /\?\s*$/.test(q) || /^(when|what|who|where|which|how|is|did|does|do)\b/i.test(q.trim());

const stem = (w: string) => (w.length > 4 ? w.replace(/(ations?|ed|ing|es|s)$/, "") : w);

/** The parts of a home the answerer reads. Pass only sections the viewer may see. */
export type Askable = Pick<Home, "appliances" | "jobs" | "breakers" | "paints" | "shutoffs">;

export function answer(h: Askable, q: string): string | null {
  const l = q.toLowerCase();
  const words = l
    .replace(/[?.,!]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w) && !INTENT_WORDS.test(w));
  const hit = (t: string) => words.length > 0 && words.every((w) => t.toLowerCase().includes(stem(w)));
  const app = (h.appliances ?? []).find((a) => hit(`${a.name} ${a.brand ?? ""} ${a.room ?? ""}`));
  const job = () => h.jobs.find((j) => hit(`${j.area ?? ""} ${j.kind} ${j.description}`));

  if (/warrant/.test(l) && app) {
    const w = warranty(app);
    if (w.state === "none") return `No warranty is recorded for the ${app.name.toLowerCase()}.`;
    return w.state === "ended"
      ? `The ${app.name.toLowerCase()} warranty ended in ${w.label}.`
      : `Your ${app.name.toLowerCase()} is under warranty until ${w.label}.`;
  }
  if (/servic|maint/.test(l) && app) {
    if (!app.lastServiced) return `No service is recorded for the ${app.name.toLowerCase()} yet.`;
    return `The ${app.name.toLowerCase()} was last serviced in ${monthLabel(app.lastServiced)}.${app.installer ? ` Call ${app.installer}${app.installerPhone ? ` at ${app.installerPhone}` : ""}.` : ""}`;
  }
  if (/\bwho\b|company|call|install/.test(l)) {
    if (app)
      return `Call ${app.installer ?? "nobody recorded"}${app.installerPhone ? ` at ${app.installerPhone}` : ""} for the ${app.name.toLowerCase()}.`;
    const j = job();
    if (j?.company) return `${j.company} did it${j.doneOn ? ` in ${monthLabel(j.doneOn)}` : ""}: ${j.description}.`;
  }
  if (/breaker/.test(l)) {
    for (const b of h.breakers)
      for (const i of b.items)
        if (hit(`${i.room} ${i.description} ${i.kind}`))
          return `${i.description} (${i.room}) is on breaker ${b.position}${b.label ? `, ${b.label}` : ""}.`;
  }
  if (/paint|colou?r/.test(l)) {
    const p = h.paints.find((p) => hit(`${p.room} ${p.surface ?? ""}`));
    if (p)
      return `${p.room} ${p.surface?.toLowerCase() ?? ""}: ${p.colorName ?? ""} by ${p.brand}${p.colorCode ? `, code ${p.colorCode}` : ""}${p.sheen ? `, ${p.sheen.toLowerCase()}` : ""}.`;
  }
  if (/shut|turn off/.test(l)) {
    const s = h.shutoffs.find((s) => l.includes(s.kind));
    if (s)
      return s.location
        ? `${s.kind[0].toUpperCase()}${s.kind.slice(1)} shutoff: ${s.location}`
        : `The ${s.kind} shutoff isn't filled in yet.`;
  }
  if (/\bwhen\b/.test(l)) {
    const j = job();
    if (j)
      return `${j.doneOn ? monthLabel(j.doneOn) : "Date unknown"}: ${j.description}${j.company ? ` (${j.company})` : ""}.`;
    if (app?.installedOn) return `The ${app.name.toLowerCase()} was installed in ${monthLabel(app.installedOn)}.`;
  }
  return null;
}
