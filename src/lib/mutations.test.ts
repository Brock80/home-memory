import { beforeEach, describe, expect, it } from "vitest";
import {
  addBreaker,
  addCircuitItem,
  labelBreaker,
  setBreaker,
  addJob,
  addPaint,
  addPhoto,
  addQuirk,
  createHome,
  NotAllowedError,
} from "./mutations";
import { completion, type Home } from "./home";
import { Tier1Error } from "./tiers";

let h: Home;
beforeEach(() => {
  h = createHome(
    "owner",
    {
      nickname: "Maple Street house",
      rooms: ["Kitchen", "Garage", " Kitchen "],
      shutoffs: [{ kind: "water", location: "Basement by the meter" }, { kind: "gas" }, { kind: "power" }],
      panel: { brand: "Eaton", mainAmps: 200, breakerCount: 12 },
    },
    "h-test",
  );
  h.members.push({
    userId: "sitter",
    role: "guest",
    sections: ["shutoffs"],
    canEdit: false,
  });
});

describe("guided setup", () => {
  it("creates a home owned by its creator, with empty breakers to map later", () => {
    expect(h.rooms).toEqual(["Kitchen", "Garage"]);
    expect(h.breakers).toHaveLength(12);
    expect(h.members[0]).toMatchObject({
      userId: "owner",
      role: "owner",
      canEdit: true,
    });
    expect(h.shutoffs.find((s) => s.kind === "gas")?.location).toBeUndefined();
  });
  it("needs at least one room", () => {
    expect(() => createHome("owner", { nickname: "x", rooms: [" "], shutoffs: [] })).toThrow("room");
  });
  it("refuses codes anywhere in setup", () => {
    expect(() =>
      createHome("owner", {
        nickname: "x",
        rooms: ["Kitchen"],
        shutoffs: [{ kind: "water", location: "door code is 1234" }],
      }),
    ).toThrow(Tier1Error);
  });
  it("caps the breaker count", () => {
    expect(
      createHome("o", {
        nickname: "x",
        rooms: ["A"],
        shutoffs: [],
        panel: { breakerCount: 500 },
      }).breakers,
    ).toHaveLength(60);
  });
});

describe("quick add", () => {
  it("adds paint, a job, a quirk and an outlet", () => {
    addPaint(h, "owner", {
      room: "Kitchen",
      brand: "Behr",
      colorName: "Polar Bear",
      hex: "#f1efe6",
    });
    addJob(h, "owner", {
      kind: "repair",
      description: "New faucet",
      company: "Delta Flow Plumbing",
      costCents: 18000,
    });
    addQuirk(h, "owner", {
      area: "Garage",
      description: "Door sticks in summer",
      status: "watching",
      notedOn: "2026-12-13",
    });
    addCircuitItem(h, "owner", 3, {
      room: "Kitchen",
      kind: "outlet",
      description: "Left of the sink",
      grounded: true,
    });
    expect(h.paints).toHaveLength(1);
    expect(h.jobs[0].company).toBe("Delta Flow Plumbing");
    expect(h.quirks[0].status).toBe("watching");
    expect(h.breakers[2]).toMatchObject({
      label: "Kitchen",
      items: [{ description: "Left of the sink" }],
    });
  });
  it("blocks codes and passwords in any field", () => {
    expect(() =>
      addQuirk(h, "owner", {
        area: "Garage",
        description: "keypad code is 4412",
        status: "open",
        notedOn: "2026-12-13",
      }),
    ).toThrow(Tier1Error);
    expect(() =>
      addJob(h, "owner", {
        kind: "repair",
        description: "Reset router, wifi password is hunter2",
      }),
    ).toThrow(Tier1Error);
  });
  it("only lets people with edit rights add", () => {
    expect(() =>
      addQuirk(h, "sitter", {
        area: "Garage",
        description: "x",
        status: "open",
        notedOn: "2026-12-13",
      }),
    ).toThrow(NotAllowedError);
    expect(() =>
      addQuirk(h, "stranger", {
        area: "Garage",
        description: "x",
        status: "open",
        notedOn: "2026-12-13",
      }),
    ).toThrow(NotAllowedError);
  });
  it("rejects bad input", () => {
    expect(() => addPaint(h, "owner", { room: "Attic", brand: "Behr" })).toThrow("room");
    expect(() => addPaint(h, "owner", { room: "Kitchen", brand: "Behr", hex: "red" })).toThrow();
    expect(() =>
      addCircuitItem(h, "owner", 99, {
        room: "Kitchen",
        kind: "outlet",
        description: "x",
      }),
    ).toThrow("breaker");
  });
  it("links a shutoff photo and refuses non-images", () => {
    const p = addPhoto(h, "owner", {
      kind: "shutoff",
      shutoff: "water",
      src: "data:image/jpeg;base64,AAAA",
    });
    expect(h.shutoffs.find((s) => s.kind === "water")?.photoId).toBe(p.id);
    expect(() =>
      addPhoto(h, "owner", {
        kind: "other",
        src: "data:text/html;base64,AAAA",
      }),
    ).toThrow("Unsupported");
  });
});

describe("completion card", () => {
  it("counts what is filled in", () => {
    expect(completion(h).percent).toBe(38); // rooms, water, panel: 3 of 8
    addCircuitItem(h, "owner", 1, {
      room: "Kitchen",
      kind: "light",
      description: "Ceiling",
    });
    expect(completion(h).items.find((i) => i.key === "outlets")?.done).toBe(true);
  });
});

describe("breaker labels", () => {
  const fresh = () =>
    createHome("u1", { nickname: "Test", rooms: ["Kitchen"], shutoffs: [], panel: { breakerCount: 2 } }, "t");
  it("labels, clears and adds breakers", () => {
    const h = fresh();
    labelBreaker(h, "u1", 1, "  Kitchen  ");
    expect(h.breakers[0].label).toBe("Kitchen");
    labelBreaker(h, "u1", 1, "");
    expect(h.breakers[0].label).toBeUndefined();
    expect(addBreaker(h, "u1")).toBe(3);
  });
  it("refuses codes, strangers and missing breakers", () => {
    const h = fresh();
    expect(() => labelBreaker(h, "u1", 1, "alarm code 1234")).toThrow();
    expect(() => labelBreaker(h, "stranger", 1, "Kitchen")).toThrow(NotAllowedError);
    expect(() => labelBreaker(h, "u1", 9, "Kitchen")).toThrow();
  });
});

describe("breaker amps and doubles", () => {
  const fresh = () =>
    createHome("u1", { nickname: "Test", rooms: ["Kitchen"], shutoffs: [], panel: { breakerCount: 6 } }, "t");
  it("sets and clears amps, refuses odd ratings", () => {
    const h = fresh();
    setBreaker(h, "u1", 1, { amps: 20 });
    expect(h.breakers[0].amps).toBe(20);
    setBreaker(h, "u1", 1, { amps: null });
    expect(h.breakers[0].amps).toBeUndefined();
    expect(() => setBreaker(h, "u1", 1, { amps: 17 })).toThrow();
  });
  it("joins a breaker with the one below it, keeping one label", () => {
    const h = fresh();
    labelBreaker(h, "u1", 4, "Dryer");
    setBreaker(h, "u1", 2, { double: true, amps: 30 });
    expect(h.breakers[1]).toMatchObject({ double: true, amps: 30, label: "Dryer" });
    expect(() => setBreaker(h, "u1", 4, { amps: 20 })).toThrow(/part of the double/);
    expect(() => setBreaker(h, "u1", 5, { double: true })).toThrow(/no breaker 7/);
    setBreaker(h, "u1", 2, { double: false });
    expect(h.breakers[1].double).toBeUndefined();
  });
});
