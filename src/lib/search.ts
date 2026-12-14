// Instant search across one home's record. Runs in the browser on an index built on the server.
import type { Home, Section } from "./home";

export interface SearchEntry {
  section: Section;
  title: string;
  detail: string;
  href: string;
  text: string; // lowercased text to match against
}

const SECTION_PATH: Record<Section, string> = {
  electrical: "electrical",
  paints: "paint",
  quirks: "",
  jobs: "",
  shutoffs: "",
  appliances: "appliances",
};

/** Common words people type that differ from how things are recorded. */
const ALIASES: Record<string, string[]> = {
  fridge: ["refrigerator", "freezer"],
  ac: ["air conditioner"],
  hvac: ["furnace", "air conditioner"],
  stove: ["range", "oven"],
  oven: ["range", "stove"],
  plug: ["outlet"],
  socket: ["outlet"],
  lights: ["light"],
  water: ["plumb", "sink", "tub", "drain", "water heater"],
  leak: ["damp", "drain", "water"],
  breaker: ["panel", "circuit"],
  paint: ["walls", "trim", "sheen"],
  plumber: ["plumbing", "plumb"],
  electrician: ["electric", "breaker", "outlet"],
};

export function buildIndex(h: Home): SearchEntry[] {
  const base = `/homes/${h.id}`;
  const at = (s: Section) => (SECTION_PATH[s] ? `${base}/${SECTION_PATH[s]}` : base);
  const e = (section: Section, title: string, detail: string, extra = ""): SearchEntry => ({
    section,
    title,
    detail,
    href: at(section),
    text: `${title} ${detail} ${extra}`.toLowerCase(),
  });
  return [
    ...h.shutoffs.map((s) =>
      e(
        "shutoffs",
        `${s.kind[0].toUpperCase()}${s.kind.slice(1)} shutoff`,
        s.location ?? "Not filled in yet",
        "emergency shut off valve main",
      ),
    ),
    ...h.breakers.flatMap((b) => [
      e(
        "electrical",
        `Breaker ${b.position}: ${b.label ?? ""}`,
        `${b.amps ? `${b.amps} amps · ` : ""}${b.items.map((i) => i.description).join(", ") || "no items listed"}`,
        "breaker circuit panel",
      ),
      ...b.items.map((i) =>
        e(
          "electrical",
          `${i.description}`,
          `${i.room} ${i.kind} · Breaker ${b.position}${i.kind === "outlet" && i.grounded === false ? " · ungrounded" : ""}`,
          `${b.label ?? ""}`,
        ),
      ),
    ]),
    ...h.paints.map((p) =>
      e(
        "paints",
        `${p.room} ${p.surface?.toLowerCase() ?? "paint"}: ${p.colorName ?? ""}`,
        [p.brand, p.colorCode, p.sheen].filter(Boolean).join(" · "),
        `paint color ${p.leftoverLocation ?? ""}`,
      ),
    ),
    ...h.quirks.map((q) =>
      e(
        "quirks",
        `${q.area}: ${q.status === "fixed" ? "fixed" : q.status === "watching" ? "watching" : "open issue"}`,
        q.description,
        "quirk issue problem",
      ),
    ),
    ...(h.appliances ?? []).map((a) =>
      e(
        "appliances",
        a.name,
        [a.brand, a.model, a.room].filter(Boolean).join(" · "),
        `appliance warranty ${a.installer ?? ""}`,
      ),
    ),
    ...h.jobs.map((j) =>
      e(
        "jobs",
        `${j.area ?? ""} ${j.kind}${j.doneOn ? `, ${j.doneOn.slice(0, 4)}` : ""}`,
        `${j.description}${j.company ? ` · ${j.company}` : ""}`,
        "repair renovation work contractor company",
      ),
    ),
  ];
}

function terms(q: string): string[][] {
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      const stem = w.length > 3 ? w.replace(/(es|s)$/, "") : w;
      return [stem, ...(ALIASES[w] ?? ALIASES[stem] ?? [])];
    });
}

/** Every word typed must match (directly or through an alias). Best matches first. */
export function search(index: SearchEntry[], q: string, limit = 20): SearchEntry[] {
  const t = terms(q);
  if (!t.length) return [];
  return index
    .map((entry) => {
      let score = 0;
      for (const alts of t) {
        const hit = alts.findIndex((a) => entry.text.includes(a));
        if (hit < 0) return null;
        const title = entry.title.toLowerCase();
        score += (hit === 0 ? 2 : 1) + (title.includes(alts[0]) ? 2 : 0) + (title.startsWith(alts[0]) ? 1 : 0);
      }
      return { entry, score };
    })
    .filter((x): x is { entry: SearchEntry; score: number } => x !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.entry);
}
