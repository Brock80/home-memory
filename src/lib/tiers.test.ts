import { describe, expect, it } from "vitest";
import { assertNoTier1Fields, checkNote, Tier1Error } from "./tiers";
import { buildTransferRecord, canView, completeTransfer, revoke, validateHome, type Home } from "./home";

// Sample data only. Not a real home or person.
function sampleHome(): Home {
  return {
    id: "h1",
    nickname: "Larkspur bungalow",
    yearBuilt: 1956,
    hasMonitoredSystem: true,
    address: { line1: "14 Larkspur Lane", city: "Fairview" },
    owner: { name: "Sam Seller", email: "sam@example.com", phone: "555-0100" },
    rooms: ["Kitchen", "Bathroom"],
    panel: { brand: "Square D", mainAmps: 200, location: "Basement" },
    breakers: [
      {
        position: 1,
        amps: 20,
        label: "Kitchen",
        items: [
          {
            room: "Kitchen",
            kind: "outlet",
            description: "Island",
            grounded: true,
          },
        ],
      },
    ],
    quirks: [
      {
        area: "Bathroom",
        description: "Tub drains slowly",
        status: "open",
        notedOn: "2025-11-01",
      },
    ],
    jobs: [
      {
        kind: "repair",
        doneOn: "2024-09-01",
        area: "Kitchen",
        description: "New disposal",
        company: "Delta Flow Plumbing",
        costCents: 42000,
        receiptIds: ["r1"],
      },
    ],
    paints: [
      {
        room: "Kitchen",
        brand: "Behr",
        colorName: "Blank Canvas",
        colorCode: "DC-003",
        sheen: "Satin",
      },
    ],
    shutoffs: [{ kind: "water", location: "Basement front wall", photoId: "p1" }],
    interiorPhotoIds: ["p2"],
    members: [
      { userId: "seller", role: "owner", sections: [], canEdit: true },
      {
        userId: "sitter",
        role: "guest",
        sections: ["shutoffs"],
        canEdit: false,
        expiresAt: new Date("2027-01-01"),
      },
    ],
    accessLog: [
      {
        userId: "sitter",
        action: "viewed shutoffs",
        at: new Date("2026-12-01"),
      },
    ],
  };
}

describe("tier 1 is never stored", () => {
  it("rejects tier 1 fields at any depth", () => {
    expect(() => assertNoTier1Fields({ alarmCode: "1234" })).toThrow(Tier1Error);
    expect(() => assertNoTier1Fields({ security: { wifiPassword: "x" } })).toThrow(Tier1Error);
    expect(() => assertNoTier1Fields({ rooms: [{ cameraLocations: "porch" }] })).toThrow(Tier1Error);
    expect(() =>
      validateHome({
        ...sampleHome(),
        ...({ lockCode: "9" } as object),
      } as Home),
    ).toThrow(Tier1Error);
  });

  it("allows the monitored-system yes/no flag", () => {
    expect(() => validateHome(sampleHome())).not.toThrow();
  });

  it.each([
    "Alarm code 4821",
    "wifi password is hunter2",
    "Garage keypad code: 1955",
    "code is 7731#",
    "Camera is mounted above the back door",
    "The safe is behind the closet panel",
    "Paid with 4111 1111 1111 1111",
  ])("flags tier 1 content in notes: %s", (t) => {
    expect(checkNote(t).ok).toBe(false);
  });

  it.each([
    "Jiggle the keypad if the garage door stalls",
    "Breaker 4 trips when the disposal and dishwasher run together",
    "Paint code SW 7029, eggshell",
    "Replaced 12 ft of fascia in 2022 for $1150",
    "Panel is a 200A Square D",
  ])("allows ordinary notes: %s", (t) => {
    expect(checkNote(t).ok).toBe(true);
  });

  it("rejects a quirk note with a code when validating a home", () => {
    const h = sampleHome();
    h.quirks.push({
      area: "Front door",
      description: "door code is 1234",
      status: "open",
      notedOn: "2026-12-01",
    });
    expect(() => validateHome(h)).toThrow(Tier1Error);
  });
});

describe("transfer at sale", () => {
  const all = {
    sections: ["electrical", "quirks", "jobs", "paints", "shutoffs"] as const,
    includeBreakerMap: true,
  };

  it("strips tier 2 personal details", () => {
    const r = buildTransferRecord(sampleHome(), { ...all, sections: [...all.sections] }, "buyer");
    expect(r.owner).toBeUndefined();
    expect(r.address).toBeUndefined();
    expect(r.interiorPhotoIds).toEqual([]);
    expect(r.accessLog).toEqual([]);
    expect(r.jobs[0].costCents).toBeUndefined();
    expect(r.jobs[0].receiptIds).toBeUndefined();
    expect(r.shutoffs[0].photoId).toBeUndefined();
    expect(r.members).toEqual([{ userId: "buyer", role: "owner", sections: [], canEdit: true }]);
    expect(JSON.stringify(r)).not.toContain("sam@example.com");
  });

  it("keeps tier 3 facts the seller chose", () => {
    const r = buildTransferRecord(sampleHome(), { sections: ["paints", "jobs"], includeBreakerMap: false }, "buyer");
    expect(r.paints[0].colorCode).toBe("DC-003");
    expect(r.jobs[0].company).toBe("Delta Flow Plumbing");
    expect(r.quirks).toEqual([]);
    expect(r.breakers).toEqual([]);
  });

  it("sends the breaker map only if the seller opts in", () => {
    const off = buildTransferRecord(sampleHome(), { sections: ["electrical"], includeBreakerMap: false }, "buyer");
    expect(off.breakers).toEqual([]);
    expect(off.panel?.mainAmps).toBe(200);
  });

  it("ends the seller's access once the buyer is verified, and the seller keeps an export", () => {
    const h = sampleHome();
    expect(canView(h, "seller", "paints")).toBe(true);
    const { buyerHome, sellerExport } = completeTransfer(
      h,
      { sections: [...all.sections], includeBreakerMap: true },
      "buyer",
    );
    expect(canView(h, "seller", "paints")).toBe(false);
    expect(canView(h, "sitter", "shutoffs")).toBe(false);
    expect(canView(buyerHome, "buyer", "paints")).toBe(true);
    expect(canView(buyerHome, "seller", "paints")).toBe(false);
    expect(sellerExport.owner?.name).toBe("Sam Seller");
  });
});

describe("sharing", () => {
  it("limits guests to their sections and expiry", () => {
    const h = sampleHome();
    expect(canView(h, "sitter", "shutoffs", new Date("2026-12-20"))).toBe(true);
    expect(canView(h, "sitter", "electrical", new Date("2026-12-20"))).toBe(false);
    expect(canView(h, "sitter", "shutoffs", new Date("2027-02-01"))).toBe(false);
  });

  it("revokes at once", () => {
    const h = sampleHome();
    revoke(h, "sitter");
    expect(canView(h, "sitter", "shutoffs")).toBe(false);
  });
});
