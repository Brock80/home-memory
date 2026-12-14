// Every change to a home goes through here: permission check, then tier 1 scan, then the write.
import { assertCleanNote, assertNoTier1Fields, Tier1Error } from "./tiers";
import {
  defaultPublication,
  FACT_SECTIONS,
  type Appliance,
  type CircuitItem,
  type FactSection,
  type Home,
  type Job,
  type Paint,
  type Photo,
  type PhotoKind,
  type Quirk,
  type Shutoff,
} from "./home";
import { DEFAULT_TASKS } from "./upkeep";

export class NotAllowedError extends Error {}

function assertCanEdit(h: Home, userId: string, now = new Date()) {
  const ok = h.members.some(
    (m) => m.userId === userId && m.canEdit && !m.revokedAt && (!m.expiresAt || m.expiresAt > now),
  );
  if (!ok) throw new NotAllowedError("You can't edit this home.");
}

/** Rejects tier 1 keys and scans every string value for codes, passwords and card numbers. */
function clean<T extends object>(input: T): T {
  assertNoTier1Fields(input);
  for (const v of Object.values(input)) if (typeof v === "string" && v.trim()) assertCleanNote(v);
  return input;
}

const req = (v: string | undefined, name: string) => {
  if (!v || !v.trim()) throw new Error(`${name} is required.`);
  return v.trim();
};
const id = () => Math.random().toString(36).slice(2, 10);

export function addPaint(h: Home, userId: string, p: Paint) {
  assertCanEdit(h, userId);
  clean(p);
  req(p.brand, "Brand");
  if (!h.rooms.includes(p.room)) throw new Error("Pick one of this home's rooms.");
  if (p.hex && !/^#[0-9a-f]{6}$/i.test(p.hex)) throw new Error("Color must look like #a1b2c3.");
  h.paints.push({ ...p });
}

export function addJob(h: Home, userId: string, j: Job) {
  assertCanEdit(h, userId);
  clean(j);
  req(j.description, "What was done");
  if (j.costCents !== undefined && (!Number.isFinite(j.costCents) || j.costCents < 0))
    throw new Error("Cost must be zero or more.");
  h.jobs.push({ ...j });
  h.jobs.sort((a, b) => (b.doneOn ?? "").localeCompare(a.doneOn ?? ""));
}

export function addQuirk(h: Home, userId: string, q: Quirk) {
  assertCanEdit(h, userId);
  clean(q);
  req(q.description, "Description");
  h.quirks.unshift({ ...q });
}

export function addCircuitItem(h: Home, userId: string, breaker: number, item: CircuitItem) {
  assertCanEdit(h, userId);
  clean(item);
  req(item.description, "Which one");
  const b = h.breakers.find((x) => x.position === breaker);
  if (!b) throw new Error("That breaker doesn't exist.");
  b.items.push({ ...item });
  if (!b.label) b.label = item.room;
}

function assertOwner(h: Home, userId: string) {
  if (!h.members.some((m) => m.userId === userId && m.role === "owner" && !m.revokedAt))
    throw new NotAllowedError("Only the owner can do that.");
}

/** Prototype stand-in for the real check: a one-time code mailed to the address, plus a deed. */
export function verifyOwnership(h: Home, userId: string, now = new Date()) {
  assertOwner(h, userId);
  const p = (h.publication ??= defaultPublication());
  p.verifiedAt = now;
  h.accessLog.push({ userId, action: "verified ownership", at: now });
}

/** Turns Home Facts on or off, and chooses which sections are shown. Publishing needs a verified owner and an address. */
export function setPublication(
  h: Home,
  userId: string,
  change: { published?: boolean; show?: Partial<Record<FactSection, boolean>> },
  now = new Date(),
) {
  assertOwner(h, userId);
  const p = (h.publication ??= defaultPublication());
  for (const k of FACT_SECTIONS) if (typeof change.show?.[k] === "boolean") p.show[k] = change.show[k]!;
  if (change.published !== undefined) {
    if (change.published) {
      if (!p.verifiedAt) throw new Error("Confirm you own this home first.");
      if (!h.address?.line1) throw new Error("Add a street address first.");
    }
    p.published = change.published;
    h.accessLog.push({ userId, action: change.published ? "published Home Facts" : "turned off Home Facts", at: now });
  }
}

/** A stranger asks the owner for more than the public summary. No sign-in yet, so only a name and a short note. */
export function requestAccess(h: Home, input: { name: string; message?: string }, now = new Date()): string {
  if (!h.publication?.published || !h.publication.verifiedAt) throw new Error("This home isn't shared.");
  const name = req(input.name, "Your name").slice(0, 60);
  const message = input.message?.trim().slice(0, 200) || undefined;
  clean({ name, message });
  const list = (h.accessRequests ??= []);
  if (list.filter((r) => r.status === "pending").length >= 10)
    throw new Error("This owner has a lot of waiting requests. Please try again later.");
  const rid = id();
  list.push({ id: rid, name, message, at: now, status: "pending" });
  return rid;
}

/** The owner answers a request. Approval is read-only and expires in 14 days. */
export function respondToRequest(h: Home, userId: string, requestId: string, approve: boolean, now = new Date()) {
  assertOwner(h, userId);
  const r = h.accessRequests?.find((x) => x.id === requestId);
  if (!r || r.status !== "pending") throw new Error("That request is no longer waiting.");
  r.status = approve ? "approved" : "declined";
  if (approve) {
    r.expiresAt = new Date(now.getTime() + 14 * 864e5);
    h.members.push({
      userId: `visitor-${r.id}`,
      role: "guest",
      sections: ["appliances", "jobs", "paints", "quirks", "shutoffs"], // never the breaker map
      canEdit: false,
      expiresAt: r.expiresAt,
    });
  }
  h.accessLog.push({ userId, action: `${approve ? "approved" : "declined"} a request from ${r.name}`, at: now });
}

/** Sets what a breaker controls, as typed next to it on the panel. An empty label clears it. */
export function labelBreaker(h: Home, userId: string, position: number, label: string) {
  assertCanEdit(h, userId);
  const v = label.trim().slice(0, 40);
  if (v) assertCleanNote(v);
  const b = h.breakers.find((x) => x.position === position);
  if (!b) throw new Error("That breaker doesn't exist.");
  b.label = v || undefined;
  h.accessLog.push({ userId, action: `labeled breaker ${position}`, at: new Date() });
}

export const BREAKER_AMPS = [15, 20, 30, 40, 50] as const;

/** Sets a breaker's amps (null clears it) and whether it is a double tied to the slot below it. */
export function setBreaker(
  h: Home,
  userId: string,
  position: number,
  change: { amps?: number | null; double?: boolean },
) {
  assertCanEdit(h, userId);
  const b = h.breakers.find((x) => x.position === position);
  if (!b) throw new Error("That breaker doesn't exist.");
  if (h.breakers.find((x) => x.position === position - 2)?.double)
    throw new Error(`Breaker ${position} is part of the double above it.`);
  if (change.amps !== undefined) {
    if (change.amps !== null && !BREAKER_AMPS.includes(change.amps as (typeof BREAKER_AMPS)[number]))
      throw new Error("Pick 15, 20, 30, 40 or 50 amps.");
    b.amps = change.amps ?? undefined;
  }
  if (change.double !== undefined && change.double !== !!b.double) {
    const below = h.breakers.find((x) => x.position === position + 2);
    if (change.double) {
      if (!below) throw new Error(`There is no breaker ${position + 2} to join with.`);
      if (below.double) throw new Error(`Breaker ${position + 2} is already a double.`);
      if (!b.label && below.label) b.label = below.label;
    }
    b.double = change.double || undefined;
    h.accessLog.push({
      userId,
      action: `${change.double ? "joined" : "split"} breakers ${position} and ${position + 2}`,
      at: new Date(),
    });
  }
}

/** Adds the next numbered breaker slot and returns its number. */
export function addBreaker(h: Home, userId: string): number {
  assertCanEdit(h, userId);
  if (h.breakers.length >= 60) throw new Error("A panel can have at most 60 breakers.");
  const position = h.breakers.reduce((m, b) => Math.max(m, b.position), 0) + 1;
  h.breakers.push({ position, items: [] });
  return position;
}

/**
 * Stores a photo that the browser has already re-drawn (which drops location and camera data).
 * Server side we still refuse anything that isn't a plain JPEG or PNG data URL.
 * TODO: move to Supabase Storage; data URLs are for the prototype only.
 */
export function addPhoto(
  h: Home,
  userId: string,
  p: {
    kind: PhotoKind;
    shutoff?: Shutoff["kind"];
    room?: string;
    note?: string;
    src: string;
  },
): Photo {
  assertCanEdit(h, userId);
  clean({ room: p.room, note: p.note });
  if (!/^data:image\/(jpeg|png);base64,/.test(p.src)) throw new Error("Unsupported image.");
  if (p.src.length > 3_000_000) throw new Error("Photo is too large.");
  const photo: Photo = {
    id: id(),
    kind: p.kind,
    room: p.room,
    note: p.note,
    src: p.src,
  };
  (h.photos ??= []).push(photo);
  if (p.kind === "shutoff" && p.shutoff) {
    const s = h.shutoffs.find((x) => x.kind === p.shutoff);
    if (s) s.photoId = photo.id;
    else h.shutoffs.push({ kind: p.shutoff, photoId: photo.id });
  }
  if (p.kind === "panel") h.panel = { ...h.panel, photoId: photo.id };
  return photo;
}

const YM = /^\d{4}-(0[1-9]|1[0-2])$/;

export function addAppliance(h: Home, userId: string, a: Appliance) {
  assertCanEdit(h, userId);
  clean(a);
  req(a.name, "What it is");
  for (const k of ["installedOn", "warrantyEnds", "lastServiced"] as const)
    if (a[k] && !YM.test(a[k]!)) throw new Error("Dates must be a month, like 2024-05.");
  if (
    a.serviceEveryMonths !== undefined &&
    (!Number.isInteger(a.serviceEveryMonths) || a.serviceEveryMonths < 0 || a.serviceEveryMonths > 120)
  )
    throw new Error("Service interval must be 0 to 120 months.");
  (h.appliances ??= []).push({ ...a });
}

/** Marks a maintenance task or an appliance service as done this month. */
export function markDone(h: Home, userId: string, kind: "task" | "service", index: number, month: string) {
  assertCanEdit(h, userId);
  if (!YM.test(month)) throw new Error("Bad month.");
  if (kind === "task") {
    const t = h.tasks?.[index];
    if (!t) throw new Error("Task not found.");
    t.lastDone = month;
  } else {
    const a = h.appliances?.[index];
    if (!a) throw new Error("Appliance not found.");
    a.lastServiced = month;
  }
}

export interface NewHome {
  nickname: string;
  /** Kept apart from the home's content and searchable only by its members. */
  address?: { line1: string; city?: string };
  rooms: string[];
  shutoffs: { kind: Shutoff["kind"]; location?: string }[];
  panel?: {
    brand?: string;
    mainAmps?: number;
    location?: string;
    breakerCount?: number;
  };
  paint?: Omit<Paint, "room"> & { room: string };
}

/** Creates a home from the guided setup. The creator becomes its owner. */
export function createHome(userId: string, input: NewHome, newId: string = id()): Home {
  clean({ nickname: input.nickname });
  if (input.address) clean(input.address);
  input.rooms.forEach((r) => assertCleanNote(r));
  input.shutoffs.forEach((s) => clean(s));
  if (input.panel) clean(input.panel);
  const rooms = [...new Set(input.rooms.map((r) => r.trim()).filter(Boolean))];
  if (!rooms.length) throw new Error("Add at least one room.");
  const count = Math.max(0, Math.min(60, Math.floor(input.panel?.breakerCount ?? 0)));
  const h: Home = {
    id: newId,
    nickname: input.nickname.trim() || "My home",
    address: input.address?.line1.trim()
      ? {
          line1: input.address.line1.trim(),
          city: input.address.city?.trim() ?? "",
        }
      : undefined,
    rooms,
    panel: input.panel
      ? {
          brand: input.panel.brand,
          mainAmps: input.panel.mainAmps,
          location: input.panel.location,
        }
      : undefined,
    breakers: Array.from({ length: count }, (_, i) => ({
      position: i + 1,
      items: [],
    })),
    quirks: [],
    jobs: [],
    paints: [],
    shutoffs: input.shutoffs.map((s) => ({
      kind: s.kind,
      location: s.location?.trim() || undefined,
    })),
    interiorPhotoIds: [],
    photos: [],
    appliances: [],
    tasks: DEFAULT_TASKS.map((t) => ({ ...t })),
    publication: defaultPublication(),
    accessRequests: [],
    members: [{ userId, role: "owner", sections: [], canEdit: true }],
    accessLog: [{ userId, action: "created home", at: new Date() }],
  };
  if (input.paint?.brand) addPaint(h, userId, input.paint);
  return h;
}

export { Tier1Error };
