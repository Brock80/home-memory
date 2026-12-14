import { describe, expect, it } from "vitest";
import { answer, isQuestion } from "./ask";
import { rowsToAppliances, toMonth } from "./csv";
import { addAppliance, createHome, markDone, NotAllowedError } from "./mutations";
import { SAMPLE_HOMES } from "./sample";
import { Tier1Error } from "./tiers";
import { healthScore, reminders, schedule, warranty } from "./upkeep";
import { buildTransferRecord } from "./home";

const today = new Date(2026, 11, 13); // Dec 13, 2026
const h = SAMPLE_HOMES[0];

describe("warranties", () => {
  it("knows active, ending and ended", () => {
    const byName = (n: string) => h.appliances!.find((a) => a.name === n)!;
    expect(warranty(byName("Furnace"), today).state).toBe("active");
    expect(warranty(byName("Dishwasher"), today)).toMatchObject({
      state: "ending",
      days: 50,
    }); // covers all of Jan 2027, so it lapses Feb 1
    expect(warranty(byName("Water heater"), today).state).toBe("ended");
    expect(warranty({ name: "Lamp" }, today).state).toBe("none");
  });
});

describe("reminders and health", () => {
  it("lists overdue and soon-due upkeep, and warranties ending", () => {
    const r = reminders(h, today).map((x) => x.title);
    expect(r).toEqual([
      "Service the water heater",
      "Replace furnace filter",
      "Test smoke and CO detectors",
      "Dishwasher warranty ends",
    ]);
  });
  it("treats never-done tasks as due now", () => {
    const n = createHome("o", { nickname: "x", rooms: ["A"], shutoffs: [] });
    expect(schedule(n, today).every((s) => s.days === 0)).toBe(true);
  });
  it("scores records and upkeep half and half", () => {
    const s = healthScore(h, today);
    expect(s.onTime).toBe(71); // 5 of 7 scheduled items not overdue
    expect(s.score).toBe(Math.round(s.records / 2 + s.onTime / 2));
  });
  it("marking done moves the due date", () => {
    const n = structuredClone(h);
    markDone(n, "demo", "task", 0, "2026-12");
    expect(reminders(n, today).map((x) => x.title)).not.toContain("Replace furnace filter");
    expect(() => markDone(n, "stranger", "task", 0, "2026-12")).toThrow(NotAllowedError);
  });
});

describe("appliances", () => {
  it("validates input and blocks codes", () => {
    const n = createHome("o", {
      nickname: "x",
      rooms: ["Kitchen"],
      shutoffs: [],
    });
    addAppliance(n, "o", {
      name: "Microwave",
      installedOn: "2024-05",
      serviceEveryMonths: 0,
    });
    expect(n.appliances).toHaveLength(1);
    expect(() => addAppliance(n, "o", { name: "Oven", installedOn: "May 2024" })).toThrow("month");
    expect(() =>
      addAppliance(n, "o", {
        name: "Smart lock",
        model: "keypad code is 1234",
      }),
    ).toThrow(Tier1Error);
  });
  it("transfers with the house, without receipts", () => {
    const n = structuredClone(h);
    n.appliances![0].receiptPhotoId = "r1";
    const t = buildTransferRecord(n, { sections: ["appliances"], includeBreakerMap: false }, "buyer");
    expect(t.appliances![0].model).toBe("XG50T06EC36U1");
    expect(t.appliances![0].receiptPhotoId).toBeUndefined();
  });
});

describe("ask in plain English", () => {
  it.each([
    ["When was the water heater serviced?", "last serviced in Oct 2025"],
    ["dishwasher warranty?", "under warranty until Jan 2027"],
    ["Who installed the furnace?", "Northside Heating & Air at 555-0177"],
    ["Which breaker is the island?", "breaker 2"],
    ["What color is the primary bedroom?", "Hale Navy"],
    ["When was the bathroom renovated?", "Oct 2025"],
    ["Where is the water shutoff?", "Basement, front wall"],
  ])("%s", (q, expected) => {
    expect(isQuestion(q)).toBe(true);
    expect(answer(h, q)).toContain(expected);
  });
  it("returns nothing when it doesn't know", () => {
    expect(answer(h, "When was the pool resurfaced?")).toBeNull();
    expect(isQuestion("dishwasher")).toBe(false);
  });
});

describe("spreadsheet import", () => {
  it("reads rows, flags bad ones", () => {
    const rows = rowsToAppliances(
      'name,brand,model,room,installed,warranty_end,installer,phone,service_every_months\nWasher,Whirlpool,"WTW, 5000",Laundry,2022-03,3/2027,Store,555-0100,0\n,LG,Y,Kitchen,,,,,\nDryer,LG,D,Laundry,March 2022,,,,\nLock,X,"door code is 4412",,,,,,\n',
    );
    expect(rows[0]).toMatchObject({
      ok: true,
      appliance: {
        name: "Washer",
        model: "WTW, 5000",
        warrantyEnds: "2027-03",
      },
    });
    expect(rows.slice(1).map((r) => (r.ok ? "ok" : r.error))).toEqual([
      "Name is missing",
      "Installed date not understood",
      "Looks like it contains a code or password",
    ]);
  });
  it("understands common month formats", () => {
    expect(toMonth("2024-5-17")).toBe("2024-05");
    expect(toMonth("5/17/2024")).toBe("2024-05");
    expect(toMonth("13/2024")).toBeNull();
  });
});
