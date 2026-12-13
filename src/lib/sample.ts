// Sample data only. Not a real home, address or person.
import type { Breaker, Home } from "./home";

const b = (position: number, amps: number, label: string, items: [string, Breaker["items"][number]["kind"], string, boolean?][]): Breaker => ({
  position,
  amps,
  label,
  items: items.map(([room, kind, description, grounded]) => ({ room, kind, description, grounded })),
});

const PAINTS_LARKSPUR: Home["paints"] = [
  { room: "Living room", surface: "Walls", brand: "Sherwin-Williams", colorName: "Agreeable Gray", colorCode: "SW 7029", sheen: "Eggshell", hex: "#d1cbc1", purchasedWhere: "Hardware store on Main", purchasedOn: "2023-05", leftoverLocation: "Basement shelf B, about half a gallon" },
  { room: "Living room", surface: "Trim", brand: "Benjamin Moore", colorName: "Chantilly Lace", colorCode: "OC-65", sheen: "Semi-gloss", hex: "#f4f3ee", purchasedWhere: "Paint shop", purchasedOn: "2023-05", leftoverLocation: "Basement shelf B, 1 qt" },
  { room: "Kitchen", surface: "Walls", brand: "Behr", colorName: "Blank Canvas", colorCode: "DC-003", sheen: "Satin", hex: "#f1eadb", purchasedWhere: "Big-box store", purchasedOn: "2023-04" },
  { room: "Primary bedroom", surface: "Walls", brand: "Benjamin Moore", colorName: "Hale Navy", colorCode: "HC-154", sheen: "Matte", hex: "#434c56", purchasedWhere: "Paint shop", purchasedOn: "2024-02", leftoverLocation: "Closet top shelf, 1 qt" },
  { room: "Bedroom 2", surface: "Walls", brand: "Valspar", colorName: "Golden Wheat", colorCode: "3007-9C", sheen: "Eggshell", hex: "#e1c38a", purchasedWhere: "Big-box store", purchasedOn: "2022-08", leftoverLocation: "Basement shelf A, about a quarter gallon" },
  { room: "Bathroom", surface: "Walls", brand: "Sherwin-Williams", colorName: "Sea Salt", colorCode: "SW 6204", sheen: "Satin", hex: "#cdd8cc", purchasedWhere: "Hardware store on Main", purchasedOn: "2025-10", leftoverLocation: "Under the sink, 1 qt" },
];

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
    quirks: [
      { area: "Primary bedroom", description: "North-wall outlets are two-prong and ungrounded. Use a surge strip for a computer there.", status: "open", notedOn: "2024-03-02" },
      { area: "Basement", description: "Small damp patch on the east wall after heavy rain. Dries within a day.", status: "watching", notedOn: "2025-05-18" },
      { area: "Bathroom", description: "Tub drains slowly even after cleaning. Plumber suspects an old cast-iron trap.", status: "open", notedOn: "2025-11-04" },
      { area: "Garage", description: "Side door swells in summer and sticks. Lift up on the handle to close it.", status: "watching", notedOn: "2023-07-09" },
      { area: "Kitchen", description: "Disposal kept tripping breaker 4. Fixed with a new disposal.", status: "fixed", notedOn: "2024-08-20" },
    ],
    jobs: [
      { kind: "renovation", doneOn: "2025-10-14", area: "Bathroom", description: "New vanity, GFCI outlet, exhaust fan vented to the roof", company: "Brightline Remodeling", costCents: 640000 },
      { kind: "repair", doneOn: "2025-06-03", area: "Basement", description: "Regraded soil along the east foundation, added a downspout extension", company: "Northside Grading", costCents: 85000 },
      { kind: "repair", doneOn: "2024-09-12", area: "Kitchen", description: "Replaced failing disposal (InSinkErator 1/2 HP)", company: "Delta Flow Plumbing", costCents: 42000 },
      { kind: "renovation", doneOn: "2023-04-22", area: "Kitchen", description: "Quartz counters, island with two new 20A circuits", company: "Brightline Remodeling", costCents: 1820000 },
    ],
    paints: PAINTS_LARKSPUR,
    appliances: [
      { name: "Water heater", brand: "Rheem", model: "XG50T06EC36U1", room: "Basement", installedOn: "2019-06", warrantyEnds: "2025-06", installer: "Delta Flow Plumbing", installerPhone: "555-0142", serviceEveryMonths: 12, lastServiced: "2025-10" },
      { name: "Furnace", brand: "Carrier", model: "59SC5A080", room: "Basement", installedOn: "2017-10", warrantyEnds: "2027-10", installer: "Northside Heating & Air", installerPhone: "555-0177", serviceEveryMonths: 12, lastServiced: "2026-10" },
      { name: "Central air conditioner", brand: "Carrier", model: "24ACC636A003", room: "Exterior", installedOn: "2017-10", warrantyEnds: "2027-10", installer: "Northside Heating & Air", installerPhone: "555-0177", serviceEveryMonths: 12, lastServiced: "2026-05" },
      { name: "Dishwasher", brand: "Bosch", model: "SHPM65Z55N", room: "Kitchen", installedOn: "2023-04", warrantyEnds: "2027-01", installer: "Brightline Remodeling", installerPhone: "555-0119" },
      { name: "Refrigerator", brand: "LG", model: "LRMVS3006S", room: "Kitchen", installedOn: "2023-04", warrantyEnds: "2024-04", installer: "Appliance store delivery" },
    ],
    tasks: [
      { title: "Replace furnace filter", everyMonths: 3, lastDone: "2026-08" },
      { title: "Test smoke and CO detectors", everyMonths: 6, lastDone: "2026-07" },
      { title: "Clean gutters", everyMonths: 6, lastDone: "2026-10" },
      { title: "Clean dryer vent", everyMonths: 12, lastDone: "2026-02" },
    ],
    shutoffs: [
      { kind: "water", location: "Basement, front wall, left of the water meter. Turn the red handle a quarter turn so it sits across the pipe." },
      { kind: "gas", location: "Outside, east side by the meter. Needs a wrench: a quarter turn. Let the gas company turn it back on." },
      { kind: "power", location: "Basement panel behind the furnace. The big 200A main breaker at the top shuts off the whole house." },
    ],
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
    paints: [{ room: "Living room", surface: "Walls", brand: "Benjamin Moore", colorName: "Pale Oak", colorCode: "OC-20", sheen: "Eggshell", hex: "#ddd5c7", purchasedWhere: "Paint shop", purchasedOn: "2025-04", leftoverLocation: "Laundry shelf, 1 gal" }],
    shutoffs: [
      { kind: "water", location: "Laundry closet, behind the water heater, blue lever." },
      { kind: "power", location: "Laundry closet panel, top main breaker." },
    ],
    interiorPhotoIds: [],
    members: [{ userId: "demo", role: "owner", sections: [], canEdit: true }],
    accessLog: [],
  },
];
