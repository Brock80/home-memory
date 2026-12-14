import { beforeEach, describe, expect, it } from "vitest";
import { matchAddresses } from "./address";
import { buildPublicFacts, publicSearchAllowed } from "./facts";
import { defaultPublication, type Home } from "./home";
import { requestAccess, respondToRequest, setPublication, verifyOwnership, NotAllowedError } from "./mutations";
import { SAMPLE_HOMES } from "./sample";
import { Tier1Error } from "./tiers";

const OWNER = "demo";
let h: Home;
const publish = (home: Home) => {
  verifyOwnership(home, OWNER);
  setPublication(home, OWNER, { published: true });
};

beforeEach(() => {
  // A copy of the richest sample home, so tests never change the shared sample data.
  h = structuredClone(SAMPLE_HOMES.find((x) => x.id === "larkspur")!);
  h.publication = defaultPublication();
  h.accessRequests = [];
});

describe("what is public", () => {
  it("is nothing until the owner verifies and publishes", () => {
    expect(buildPublicFacts(h)).toBeNull();
    verifyOwnership(h, OWNER);
    expect(buildPublicFacts(h)).toBeNull();
    setPublication(h, OWNER, { published: true });
    expect(buildPublicFacts(h)).not.toBeNull();
  });

  it("never contains private fields, even with every section turned on", () => {
    h.photos = [{ id: "p1", kind: "panel", src: "data:image/png;base64,AAAA" }];
    h.owner = { name: "Pat Owner", email: "pat@example.com", phone: "555-0100" };
    publish(h);
    setPublication(h, OWNER, { show: { quirks: true } });
    const text = JSON.stringify(buildPublicFacts(h));
    for (const secret of [
      "bungalow", // the private nickname
      "Pat Owner",
      "pat@example.com",
      "555-0100",
      "555-0142", // installer phone
      "behind the furnace", // where the panel is
      "Closet top shelf", // where leftover paint is kept
      "data:image", // any photo
      "breakers",
      "costCents",
      "receipt",
      "members",
      "accessLog",
    ])
      expect(text, secret).not.toContain(secret);
  });

  it("only has the allowed keys at every level", () => {
    publish(h);
    setPublication(h, OWNER, { show: { quirks: true } });
    const f = buildPublicFacts(h)!;
    const keys = (o: object) => Object.keys(o).sort();
    expect(keys(f)).toEqual(["address", "appliances", "id", "jobs", "paints", "panel", "quirks", "yearBuilt"]);
    expect(keys(f.appliances![0])).toEqual(["brand", "installedOn", "name", "warrantyEnds"]);
    expect(keys(f.jobs![0]).every((k) => ["kind", "doneOn", "area", "description", "company"].includes(k))).toBe(true);
    expect(
      keys(f.paints![0]).every((k) =>
        ["room", "surface", "brand", "colorName", "colorCode", "sheen", "hex"].includes(k),
      ),
    ).toBe(true);
    expect(keys(f.panel!)).toEqual(["brand", "mainAmps"]);
  });

  it("respects the section switches, and keeps quirks off by default", () => {
    publish(h);
    let f = buildPublicFacts(h)!;
    expect(f.quirks).toBeUndefined();
    setPublication(h, OWNER, { show: { appliances: false, jobs: false } });
    f = buildPublicFacts(h)!;
    expect(f.appliances).toBeUndefined();
    expect(f.jobs).toBeUndefined();
    expect(f.paints?.length).toBeGreaterThan(0);
  });

  it("lets the owner preview before publishing", () => {
    expect(buildPublicFacts(h, { preview: true })?.address).toBe("14 Larkspur Lane, Fairview, OR 97000");
  });
});

describe("publishing rules", () => {
  it("needs verification and an address", () => {
    expect(() => setPublication(h, OWNER, { published: true })).toThrow(/own this home/);
    verifyOwnership(h, OWNER);
    h.address = undefined;
    expect(() => setPublication(h, OWNER, { published: true })).toThrow(/street address/);
  });
  it("is owner-only", () => {
    h.members.push({ userId: "co", role: "co_owner", sections: [], canEdit: true });
    expect(() => verifyOwnership(h, "co")).toThrow(NotAllowedError);
    expect(() => setPublication(h, "stranger", { published: false })).toThrow(NotAllowedError);
  });
  it("can be turned off again at once", () => {
    publish(h);
    setPublication(h, OWNER, { published: false });
    expect(buildPublicFacts(h)).toBeNull();
  });
});

describe("public search", () => {
  it("needs a street number and a few letters", () => {
    expect(publicSearchAllowed("14")).toBe(false);
    expect(publicSearchAllowed("lark")).toBe(false);
    expect(publicSearchAllowed("14 lark")).toBe(true);
  });
  it("matches the street address, not the private nickname", () => {
    const listed = [{ id: "x", nickname: "", address: h.address }];
    expect(matchAddresses(listed, "14 lark").length).toBe(1);
    expect(matchAddresses(listed, "bungalow").length).toBe(0);
  });
});

describe("requests for full details", () => {
  it("only work on a published home", () => {
    expect(() => requestAccess(h, { name: "Sam" })).toThrow(/isn't shared/);
  });
  it("refuse codes and passwords", () => {
    publish(h);
    expect(() => requestAccess(h, { name: "Sam", message: "my wifi password is hunter2" })).toThrow(Tier1Error);
  });
  it("stop at 10 waiting requests", () => {
    publish(h);
    for (let i = 0; i < 10; i++) requestAccess(h, { name: `Buyer ${i}` });
    expect(() => requestAccess(h, { name: "One more" })).toThrow(/lot of waiting/);
  });
  it("give read-only, expiring access when approved, never the breaker map", () => {
    publish(h);
    const now = new Date("2026-12-14T12:00:00Z");
    const rid = requestAccess(h, { name: "Sam Buyer", message: "Receipts please" }, now);
    respondToRequest(h, OWNER, rid, true, now);
    const m = h.members.find((x) => x.userId === `visitor-${rid}`)!;
    expect(m).toMatchObject({ role: "guest", canEdit: false });
    expect(m.expiresAt).toEqual(new Date("2026-12-28T12:00:00Z"));
    expect(m.sections).not.toContain("electrical");
    expect(h.accessRequests![0].status).toBe("approved");
  });
  it("can be declined, and each can only be answered once", () => {
    publish(h);
    const rid = requestAccess(h, { name: "Sam" });
    respondToRequest(h, OWNER, rid, false);
    expect(h.members.some((x) => x.userId.startsWith("visitor-"))).toBe(false);
    expect(() => respondToRequest(h, OWNER, rid, true)).toThrow(/no longer waiting/);
  });
  it("can't be answered by a stranger", () => {
    publish(h);
    const rid = requestAccess(h, { name: "Sam" });
    expect(() => respondToRequest(h, "stranger", rid, true)).toThrow(NotAllowedError);
  });
});
