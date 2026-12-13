// Domain model and the two flows the tier rules protect most: access and transfer at sale.
import { assertCleanNote, assertNoTier1Fields } from "./tiers";

export type Role = "owner" | "co_owner" | "guest" | "contractor";
export type Section = "electrical" | "quirks" | "jobs" | "paints" | "shutoffs";
export const ALL_SECTIONS: Section[] = ["electrical", "quirks", "jobs", "paints", "shutoffs"];

export interface Membership {
  userId: string;
  role: Role;
  sections: Section[]; // empty means all sections
  canEdit: boolean;
  expiresAt?: Date;
  revokedAt?: Date;
}

export interface CircuitItem { room: string; kind: "outlet" | "light" | "appliance" | "switch" | "other"; description: string; grounded?: boolean }
export interface Breaker { position: number; amps?: number; label?: string; items: CircuitItem[] }
export interface Quirk { area: string; description: string; status: "open" | "watching" | "fixed"; notedOn: string }
export interface Job { kind: "repair" | "renovation" | "maintenance"; doneOn?: string; area?: string; description: string; company?: string; costCents?: number; receiptIds?: string[] }
export interface Paint { room: string; surface?: string; brand: string; colorName?: string; colorCode?: string; sheen?: string; hex?: string; purchasedWhere?: string; purchasedOn?: string; leftoverLocation?: string }
export interface Shutoff { kind: "water" | "gas" | "power" | "other"; location?: string; photoId?: string }

export interface Home {
  id: string;
  nickname: string;
  yearBuilt?: number;
  hasMonitoredSystem?: boolean;
  address?: { line1: string; city: string; region?: string; postalCode?: string }; // tier 2
  owner?: { name: string; email?: string; phone?: string }; // tier 2
  rooms: string[];
  panel?: { brand?: string; mainAmps?: number; location?: string };
  breakers: Breaker[]; // tier 2, owner chooses whether it transfers
  quirks: Quirk[];
  jobs: Job[];
  paints: Paint[];
  shutoffs: Shutoff[];
  interiorPhotoIds: string[]; // tier 2
  members: Membership[];
  accessLog: { userId: string; action: string; at: Date }[];
}

/** Validates a home before it is saved: no tier 1 fields and no tier 1 content in free text. */
export function validateHome(h: Home): void {
  assertNoTier1Fields(h);
  for (const q of h.quirks) assertCleanNote(q.description);
  for (const j of h.jobs) assertCleanNote(j.description);
  for (const s of h.shutoffs) if (s.location) assertCleanNote(s.location);
}

/** Can this user see this section of the home right now? */
export function canView(h: Home, userId: string, section: Section, now = new Date()): boolean {
  return h.members.some(
    (m) =>
      m.userId === userId &&
      !m.revokedAt &&
      (!m.expiresAt || m.expiresAt > now) &&
      (m.sections.length === 0 || m.sections.includes(section)),
  );
}

export function logAccess(h: Home, userId: string, action: string, now = new Date()): void {
  h.accessLog.push({ userId, action, at: now });
}

/** Revokes a person's access at once. */
export function revoke(h: Home, userId: string, now = new Date()): void {
  for (const m of h.members) if (m.userId === userId && !m.revokedAt) m.revokedAt = now;
}

export interface TransferChoice {
  sections: Section[]; // which sections go with the house
  includeBreakerMap: boolean; // tier 2, so it goes only if the seller opts in
}

/**
 * Builds the record the buyer receives. Tier 2 personal details (owner, address copy,
 * costs, receipts, interior photos, members, access log) are always stripped.
 */
export function buildTransferRecord(h: Home, choice: TransferChoice, buyerId: string): Home {
  const has = (s: Section) => choice.sections.includes(s);
  return {
    id: h.id,
    nickname: h.nickname,
    yearBuilt: h.yearBuilt,
    hasMonitoredSystem: undefined, // the buyer sets this themselves
    rooms: [...h.rooms],
    panel: has("electrical") ? { ...h.panel } : undefined,
    breakers: has("electrical") && choice.includeBreakerMap ? structuredClone(h.breakers) : [],
    quirks: has("quirks") ? structuredClone(h.quirks) : [],
    jobs: has("jobs") ? h.jobs.map(({ costCents: _c, receiptIds: _r, ...rest }) => ({ ...rest })) : [],
    paints: has("paints") ? structuredClone(h.paints) : [],
    shutoffs: has("shutoffs") ? h.shutoffs.map(({ photoId: _p, ...rest }) => ({ ...rest })) : [],
    interiorPhotoIds: [],
    members: [{ userId: buyerId, role: "owner", sections: [], canEdit: true }],
    accessLog: [],
  };
}

/**
 * Completes a transfer once the buyer is verified. The seller's access ends at that
 * moment; the seller keeps the export they were given before this call.
 */
export function completeTransfer(h: Home, choice: TransferChoice, buyerId: string, now = new Date()): { buyerHome: Home; sellerExport: Home } {
  const sellerExport = structuredClone(h);
  const buyerHome = buildTransferRecord(h, choice, buyerId);
  for (const m of h.members) if (!m.revokedAt) m.revokedAt = now;
  return { buyerHome, sellerExport };
}

/** Every circuit item in a room, with the breaker it is on. */
export function itemsByRoom(h: Home): { room: string; items: (CircuitItem & { breaker: number })[] }[] {
  return h.rooms
    .map((room) => ({
      room,
      items: h.breakers.flatMap((b) => b.items.filter((i) => i.room === room).map((i) => ({ ...i, breaker: b.position }))),
    }))
    .filter((r) => r.items.length > 0);
}

/** Outlets known to be ungrounded, so the owner can see them at a glance. */
export function ungroundedOutlets(h: Home): (CircuitItem & { breaker: number })[] {
  return h.breakers.flatMap((b) => b.items.filter((i) => i.kind === "outlet" && i.grounded === false).map((i) => ({ ...i, breaker: b.position })));
}

/** Paint grouped by room, in the home's room order. Rooms with no paint are left out. */
export function paintsByRoom(h: Home): { room: string; paints: Paint[] }[] {
  return h.rooms.map((room) => ({ room, paints: h.paints.filter((p) => p.room === room) })).filter((r) => r.paints.length > 0);
}

/** Rooms that have no paint recorded yet, for the "still to fill in" list. */
export function roomsMissingPaint(h: Home): string[] {
  return h.rooms.filter((r) => !h.paints.some((p) => p.room === r));
}

/** Text color that stays readable on a swatch. */
export function swatchInk(hex: string): "#111" | "#fff" {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#111";
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 140 ? "#111" : "#fff";
}
