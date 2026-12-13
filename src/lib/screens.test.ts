import { describe, expect, it } from "vitest";
import { buildTransferRecord, itemsByRoom, paintsByRoom, roomsMissingPaint, swatchInk, ungroundedOutlets } from "./home";
import { getHomeSection, DEMO_USER } from "./data";
import { SAMPLE_HOMES } from "./sample";

describe("electrical map", () => {
  const h = SAMPLE_HOMES[0];

  it("groups circuit items by room with their breaker", () => {
    const kitchen = itemsByRoom(h).find((r) => r.room === "Kitchen")!;
    expect(kitchen.items.find((i) => i.description === "Island")?.breaker).toBe(2);
    expect(kitchen.items.find((i) => i.description === "Disposal")?.breaker).toBe(4);
  });

  it("lists ungrounded outlets", () => {
    expect(ungroundedOutlets(h).map((i) => i.description)).toEqual(["TV wall", "Couch side", "Both nightstands", "Desk wall"]);
  });

  it("does not return a home to someone without access", async () => {
    expect(await getHomeSection("larkspur", "stranger", "electrical")).toBeNull();
    expect(await getHomeSection("larkspur", DEMO_USER, "electrical")).not.toBeNull();
  });
});

describe("paint colors", () => {
  const h = SAMPLE_HOMES[0];
  it("groups paint by room in room order", () => {
    const r = paintsByRoom(h);
    expect(r[0].room).toBe("Kitchen");
    expect(r.find((x) => x.room === "Living room")?.paints.map((p) => p.surface)).toEqual(["Walls", "Trim"]);
  });
  it("lists rooms with no paint", () => {
    expect(roomsMissingPaint(h)).toEqual(["Basement", "Garage", "Exterior"]);
  });
  it("picks readable swatch text", () => {
    expect(swatchInk("#434c56")).toBe("#fff");
    expect(swatchInk("#f4f3ee")).toBe("#111");
    expect(swatchInk("not a color")).toBe("#111");
  });
  it("paint transfers to the buyer (tier 3)", () => {
    const r = buildTransferRecord(h, { sections: ["paints"], includeBreakerMap: false }, "buyer");
    expect(r.paints.map((p) => p.colorCode)).toContain("HC-154");
  });
});
