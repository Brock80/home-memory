import { describe, expect, it } from "vitest";
import { itemsByRoom, ungroundedOutlets } from "./home";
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
