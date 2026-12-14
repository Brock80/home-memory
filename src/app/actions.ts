"use server";

import { refresh } from "next/cache";
import {
  DEMO_USER,
  getHomeForEdit,
  getHomeForVisitorRequest,
  saveNewHome,
  searchHomes,
  type HomeMatch,
} from "@/lib/data";
import type { FactSection } from "@/lib/home";
import type { CircuitItem, Job, PhotoKind, Quirk, Shutoff } from "@/lib/home";
import {
  addBreaker,
  requestAccess,
  respondToRequest,
  setPublication,
  verifyOwnership,
  labelBreaker,
  setBreaker,
  addAppliance,
  addCircuitItem,
  addJob,
  addPaint,
  addPhoto,
  addQuirk,
  createHome,
  markDone,
  NotAllowedError,
  type NewHome,
} from "@/lib/mutations";
import { rowsToAppliances } from "@/lib/csv";
import { Tier1Error } from "@/lib/tiers";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

const str = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
};

function fail(e: unknown): Result {
  if (e instanceof Tier1Error || e instanceof NotAllowedError) return { ok: false, error: e.message };
  if (e instanceof Error) return { ok: false, error: e.message };
  return { ok: false, error: "Something went wrong. Please try again." };
}

/** One entry point for the + button's forms. */
export async function quickAdd(homeId: string, kind: string, f: FormData): Promise<Result> {
  // TODO: replace DEMO_USER with the signed-in user once Supabase auth is added.
  const user = DEMO_USER;
  try {
    const h = await getHomeForEdit(homeId);
    if (!h) return { ok: false, error: "Home not found." };
    if (kind === "paint")
      addPaint(h, user, {
        room: str(f, "room") ?? "",
        surface: str(f, "surface"),
        brand: str(f, "brand") ?? "",
        colorName: str(f, "colorName"),
        colorCode: str(f, "colorCode"),
        sheen: str(f, "sheen"),
        hex: str(f, "hex"),
        leftoverLocation: str(f, "leftover"),
      });
    else if (kind === "job") {
      const cost = str(f, "cost");
      addJob(h, user, {
        kind: (str(f, "kind") ?? "repair") as Job["kind"],
        doneOn: str(f, "doneOn"),
        area: str(f, "area"),
        description: str(f, "description") ?? "",
        company: str(f, "company"),
        costCents: cost ? Math.round(Number(cost) * 100) : undefined,
      });
    } else if (kind === "quirk")
      addQuirk(h, user, {
        area: str(f, "area") ?? "",
        description: str(f, "description") ?? "",
        status: (str(f, "status") ?? "open") as Quirk["status"],
        notedOn: new Date().toISOString().slice(0, 10),
      });
    else if (kind === "outlet") {
      const g = str(f, "grounded");
      addCircuitItem(h, user, Number(str(f, "breaker")), {
        room: str(f, "room") ?? "",
        kind: (str(f, "kind") ?? "outlet") as CircuitItem["kind"],
        description: str(f, "description") ?? "",
        grounded: g === "yes" ? true : g === "no" ? false : undefined,
      });
    } else if (kind === "appliance" || kind === "receipt") {
      const every = str(f, "serviceEveryMonths");
      const receipt = kind === "receipt" ? addPhoto(h, user, { kind: "receipt", src: str(f, "src") ?? "" }) : undefined;
      addAppliance(h, user, {
        name: str(f, "name") ?? "",
        brand: str(f, "brand"),
        model: str(f, "model"),
        room: str(f, "room"),
        installedOn: str(f, "installedOn"),
        warrantyEnds: str(f, "warrantyEnds"),
        installer: str(f, "installer"),
        installerPhone: str(f, "installerPhone"),
        serviceEveryMonths: every ? Number(every) : undefined,
        receiptPhotoId: receipt?.id,
      });
    } else if (kind === "photo") {
      const what = str(f, "what") ?? "other";
      const [pk, shutoff] = what.split(":") as [PhotoKind, Shutoff["kind"] | undefined];
      addPhoto(h, user, {
        kind: pk,
        shutoff,
        room: str(f, "room"),
        note: str(f, "note"),
        src: str(f, "src") ?? "",
      });
    } else return { ok: false, error: "Unknown item." };
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function createHomeAction(input: NewHome): Promise<Result> {
  try {
    const h = createHome(DEMO_USER, input);
    await saveNewHome(h);
    return { ok: true, id: h.id };
  } catch (e) {
    return fail(e);
  }
}

export async function markDoneAction(homeId: string, kind: "task" | "service", index: number): Promise<Result> {
  try {
    const h = await getHomeForEdit(homeId);
    if (!h) return { ok: false, error: "Home not found." };
    const d = new Date();
    markDone(h, DEMO_USER, kind, index, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Imports only the rows that pass every check; returns how many were added. */
export async function importAppliancesAction(homeId: string, csv: string): Promise<Result & { added?: number }> {
  try {
    const h = await getHomeForEdit(homeId);
    if (!h) return { ok: false, error: "Home not found." };
    let added = 0;
    for (const r of rowsToAppliances(csv)) {
      if (!r.ok) continue;
      addAppliance(h, DEMO_USER, r.appliance);
      added++;
    }
    refresh();
    return { ok: true, added };
  } catch (e) {
    return fail(e);
  }
}

export async function findHomeAction(query: string): Promise<HomeMatch[]> {
  return searchHomes(DEMO_USER, String(query ?? ""));
}

export async function labelBreakerAction(homeId: string, position: number, label: string): Promise<Result> {
  try {
    const h = await getHomeForEdit(homeId);
    if (!h) return { ok: false, error: "Home not found." };
    labelBreaker(h, DEMO_USER, Number(position), String(label ?? ""));
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function addBreakerAction(homeId: string): Promise<Result> {
  try {
    const h = await getHomeForEdit(homeId);
    if (!h) return { ok: false, error: "Home not found." };
    const n = addBreaker(h, DEMO_USER);
    refresh();
    return { ok: true, id: String(n) };
  } catch (e) {
    return fail(e);
  }
}

export async function setBreakerAction(
  homeId: string,
  position: number,
  change: { amps?: number | null; double?: boolean },
): Promise<Result> {
  try {
    const h = await getHomeForEdit(homeId);
    if (!h) return { ok: false, error: "Home not found." };
    const amps = change.amps === undefined || change.amps === null ? change.amps : Number(change.amps);
    const double = change.double === undefined ? undefined : !!change.double;
    setBreaker(h, DEMO_USER, Number(position), { amps, double });
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function verifyOwnershipAction(homeId: string): Promise<Result> {
  try {
    const h = await getHomeForEdit(homeId);
    if (!h) return { ok: false, error: "Home not found." };
    verifyOwnership(h, DEMO_USER);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function setPublicationAction(
  homeId: string,
  change: { published?: boolean; show?: Partial<Record<FactSection, boolean>> },
): Promise<Result> {
  try {
    const h = await getHomeForEdit(homeId);
    if (!h) return { ok: false, error: "Home not found." };
    setPublication(h, DEMO_USER, change);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Open to anyone, but only for a published home. */
export async function requestAccessAction(homeId: string, name: string, message: string): Promise<Result> {
  try {
    const h = await getHomeForVisitorRequest(homeId);
    if (!h) return { ok: false, error: "This home isn't shared." };
    requestAccess(h, { name: String(name ?? ""), message: String(message ?? "") });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function respondRequestAction(homeId: string, requestId: string, approve: boolean): Promise<Result> {
  try {
    const h = await getHomeForEdit(homeId);
    if (!h) return { ok: false, error: "Home not found." };
    respondToRequest(h, DEMO_USER, String(requestId), !!approve);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
