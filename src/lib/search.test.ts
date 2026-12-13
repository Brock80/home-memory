import { describe, expect, it } from "vitest";
import { buildIndex, search } from "./search";
import { SAMPLE_HOMES } from "./sample";

const idx = buildIndex(SAMPLE_HOMES[0]);
const titles = (q: string) => search(idx, q).map((r) => r.title);

describe("search", () => {
  it("finds an appliance and its breaker", () => {
    const r = search(idx, "dishwasher");
    expect(r[0].title).toBe("Dishwasher");
    expect(r[0].detail).toContain("Breaker 4");
  });
  it("finds paint by room", () => {
    expect(titles("bedroom paint")).toContain("Primary bedroom walls: Hale Navy");
  });
  it("finds repairs by company", () => {
    const r = search(idx, "brightline");
    expect(r.filter((x) => x.section === "jobs")).toHaveLength(2);
    expect(r.map((x) => x.section)).toContain("appliances"); // the dishwasher they installed
  });
  it("understands everyday words", () => {
    expect(titles("stove")).toContain("Electric range");
    expect(titles("water shutoff")[0]).toBe("Water shutoff");
    expect(titles("plugs garage")).toContain("Freezer");
  });
  it("returns nothing for an empty or unmatched query", () => {
    expect(search(idx, "  ")).toEqual([]);
    expect(search(idx, "zzzz")).toEqual([]);
  });
});
