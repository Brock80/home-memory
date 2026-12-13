// Sample data only. Not a real home, address or person.
import type { Breaker, Home } from "./home";

const b = (position: number, amps: number, label: string, items: [string, Breaker["items"][number]["kind"], string, boolean?][]): Breaker => ({
  position,
  amps,
  label,
  items: items.map(([room, kind, description, grounded]) => ({ room, kind, description, grounded })),
});

export const SAMPLE_HOMES: Home[] = [
  {
    id: "larkspur",
    nickname: "Larkspur bungalow",
    yearBuilt: 1956,
    rooms: ["Kitchen", "Living room", "Primary bedroom", "Bedroom 2", "Bathroom", "Basement", "Garage", "Exterior"],
    panel: { brand: "Square D QO", mainAmps: 200, location: "Basement, north wall behind the furnace" },
    breakers: [
      b(1, 20, "Kitchen counters (left)", [["Kitchen", "outlet", "Counter left of sink", true], ["Kitchen", "outlet", "Counter by stove", true]]),
      b(2, 20, "Kitchen counters (right)", [["Kitchen", "outlet", "Island", true], ["Kitchen", "outlet", "Coffee corner", true]]),
      b(3, 15, "Living room", [["Living room", "outlet", "TV wall", false], ["Living room", "outlet", "Couch side", false], ["Living room", "light", "Ceiling fan"]]),
      b(4, 20, "Dishwasher + disposal", [["Kitchen", "appliance", "Dishwasher"], ["Kitchen", "appliance", "Disposal"]]),
      b(5, 15, "Bedrooms", [["Primary bedroom", "outlet", "Both nightstands", false], ["Primary bedroom", "light", "Ceiling light"], ["Bedroom 2", "outlet", "Desk wall", false], ["Bedroom 2", "light", "Ceiling light"]]),
      b(6, 30, "Dryer (240V)", [["Basement", "appliance", "Clothes dryer"]]),
      b(7, 20, "Bathroom GFCI", [["Bathroom", "outlet", "Vanity GFCI", true], ["Exterior", "outlet", "Back porch (downstream of bath GFCI)", true]]),
      b(8, 30, "Dryer (240V)", []),
      b(9, 15, "Basement + stairs", [["Basement", "light", "Stair light"], ["Basement", "outlet", "Workbench", true], ["Basement", "appliance", "Sump pump"]]),
      b(10, 40, "Range (240V)", [["Kitchen", "appliance", "Electric range"]]),
      b(11, 20, "Garage", [["Garage", "outlet", "Freezer", true], ["Garage", "light", "Door opener + light"]]),
      b(12, 40, "Range (240V)", []),
      b(13, 15, "Furnace", [["Basement", "appliance", "Gas furnace blower"]]),
      b(14, 15, "Exterior lights", [["Exterior", "light", "Front porch"], ["Exterior", "light", "Garage side flood"]]),
    ],
    quirks: [],
    jobs: [],
    paints: [],
    shutoffs: [],
    interiorPhotoIds: [],
    members: [{ userId: "demo", role: "owner", sections: [], canEdit: true }],
    accessLog: [],
  },
  {
    id: "cedar-row",
    nickname: "Cedar Row townhouse",
    yearBuilt: 2004,
    rooms: ["Kitchen", "Living room", "Bedroom", "Bathroom", "Laundry", "Patio"],
    panel: { brand: "Siemens", mainAmps: 100, location: "Laundry closet, behind the door" },
    breakers: [
      b(1, 20, "Kitchen", [["Kitchen", "outlet", "Counters (all)", true], ["Kitchen", "appliance", "Microwave"]]),
      b(2, 15, "Living + bedroom", [["Living room", "outlet", "All outlets", true], ["Bedroom", "outlet", "All outlets", true], ["Living room", "light", "Ceiling"]]),
      b(3, 20, "Bathroom + patio GFCI", [["Bathroom", "outlet", "Vanity GFCI", true], ["Patio", "outlet", "Patio outlet", true]]),
      b(4, 30, "Water heater (240V)", [["Laundry", "appliance", "Electric water heater"]]),
      b(5, 20, "Washer", [["Laundry", "appliance", "Washer"]]),
      b(6, 30, "Water heater (240V)", []),
    ],
    quirks: [],
    jobs: [],
    paints: [],
    shutoffs: [],
    interiorPhotoIds: [],
    members: [{ userId: "demo", role: "owner", sections: [], canEdit: true }],
    accessLog: [],
  },
];
