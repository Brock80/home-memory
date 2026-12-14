import { describe, expect, it } from "vitest";
import { formatAddress, matchAddresses } from "./address";
import { SAMPLE_HOMES } from "./sample";

describe("address search", () => {
  it("formats an address on one line", () => {
    expect(formatAddress(SAMPLE_HOMES[0].address)).toBe("14 Larkspur Lane, Fairview, OR 97000");
  });
  it("matches as you type, by the start of each word", () => {
    expect(matchAddresses(SAMPLE_HOMES, "14 lark").map((m) => m.id)).toEqual(["larkspur"]);
    expect(matchAddresses(SAMPLE_HOMES, "cedar").map((m) => m.id)).toEqual(["cedar-row"]);
    expect(matchAddresses(SAMPLE_HOMES, "or").length).toBe(2);
    expect(matchAddresses(SAMPLE_HOMES, "arkspur")).toEqual([]);
  });
  it("returns nothing for an empty box", () => {
    expect(matchAddresses(SAMPLE_HOMES, "  ")).toEqual([]);
  });
});
