// The public "Home Facts" summary. This is the ONLY place that turns a home into something a stranger can see.
// It builds a new object from an explicit allow-list, so a field added to Home later stays private
// until someone chooses to add it here.
import { formatAddress } from "./address";
import type { Appliance, Home, Job, Paint } from "./home";

export interface PublicFacts {
  id: string;
  address: string;
  yearBuilt?: number;
  appliances?: Pick<Appliance, "name" | "brand" | "installedOn" | "warrantyEnds">[];
  paints?: Pick<Paint, "room" | "surface" | "brand" | "colorName" | "colorCode" | "sheen" | "hex">[];
  jobs?: Pick<Job, "kind" | "doneOn" | "area" | "description" | "company">[];
  panel?: { brand?: string; mainAmps?: number };
  quirks?: { area: string; description: string; status: string }[];
}

/** A public address lookup needs a street number and a few letters, so nobody can browse or scrape addresses. */
export function publicSearchAllowed(query: string): boolean {
  return query.trim().length >= 5 && /\d/.test(query);
}

export const isPublished = (h: Home): boolean => !!h.publication?.published && !!h.publication.verifiedAt;

/**
 * What a stranger may see. Returns null unless the owner has verified and published.
 * With `preview`, the owner sees exactly what would be public even before turning it on.
 */
export function buildPublicFacts(h: Home, opts: { preview?: boolean } = {}): PublicFacts | null {
  if (!opts.preview && !isPublished(h)) return null;
  const show = h.publication?.show ?? { appliances: true, paints: true, jobs: true, panel: true, quirks: false };
  const f: PublicFacts = { id: h.id, address: formatAddress(h.address), yearBuilt: h.yearBuilt };
  if (show.appliances)
    f.appliances = (h.appliances ?? []).map((a) => ({
      name: a.name,
      brand: a.brand,
      installedOn: a.installedOn,
      warrantyEnds: a.warrantyEnds,
    }));
  if (show.paints)
    f.paints = h.paints.map((p) => ({
      room: p.room,
      surface: p.surface,
      brand: p.brand,
      colorName: p.colorName,
      colorCode: p.colorCode,
      sheen: p.sheen,
      hex: p.hex,
    }));
  if (show.jobs)
    f.jobs = [...h.jobs]
      .sort((a, b) => (b.doneOn ?? "").localeCompare(a.doneOn ?? ""))
      .map((j) => ({ kind: j.kind, doneOn: j.doneOn, area: j.area, description: j.description, company: j.company }));
  if (show.panel && h.panel) f.panel = { brand: h.panel.brand, mainAmps: h.panel.mainAmps };
  if (show.quirks) f.quirks = h.quirks.map((q) => ({ area: q.area, description: q.description, status: q.status }));
  return f;
}
