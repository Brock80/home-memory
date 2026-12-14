// Appliance import from a spreadsheet (CSV). Every row is checked before anything is saved.
import type { Appliance } from "./home";
import { checkNote } from "./tiers";

export const CSV_COLUMNS = [
  "name",
  "brand",
  "model",
  "room",
  "installed",
  "warranty_end",
  "installer",
  "phone",
  "service_every_months",
] as const;
export const CSV_TEMPLATE = `${CSV_COLUMNS.join(",")}\nWasher,Whirlpool,WTW5000DW,Laundry,2022-03,2025-03,Appliance store,555-0100,0\n`;

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let f = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        f += '"';
        i++;
      } else if (c === '"') q = false;
      else f += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      row.push(f);
      f = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(f);
      rows.push(row);
      row = [];
      f = "";
    } else f += c;
  }
  if (f || row.length) {
    row.push(f);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => x.trim()));
}

/** Accepts 2024-05, 2024-5-17, 5/2024 or 5/17/2024. Returns "" for blank, null if not understood. */
export function toMonth(v: string): string | null {
  v = v.trim();
  if (!v) return "";
  let m = /^(\d{4})-(\d{1,2})(?:-\d{1,2})?$/.exec(v);
  if (m && +m[2] >= 1 && +m[2] <= 12) return `${m[1]}-${m[2].padStart(2, "0")}`;
  m = /^(\d{1,2})\/(?:\d{1,2}\/)?(\d{4})$/.exec(v);
  if (m && +m[1] >= 1 && +m[1] <= 12) return `${m[2]}-${m[1].padStart(2, "0")}`;
  return null;
}

export type ImportRow = { ok: true; appliance: Appliance } | { ok: false; error: string; name: string };

export function rowsToAppliances(text: string): ImportRow[] {
  const rows = parseCsv(text);
  if (!rows.length) return [];
  const head = rows[0].map((x) => x.trim().toLowerCase());
  const hasHead = head.includes("name");
  const cols = hasHead ? head : [...CSV_COLUMNS];
  return (hasHead ? rows.slice(1) : rows).map((r) => {
    const o: Record<string, string> = {};
    cols.forEach((c, i) => (o[c] = (r[i] ?? "").trim()));
    const name = o.name ?? "";
    const installed = toMonth(o.installed ?? "");
    const wEnd = toMonth(o.warranty_end ?? "");
    const every = o.service_every_months ? Number(o.service_every_months) : 0;
    const scan = checkNote(Object.values(o).join(" \n "));
    const error = !name
      ? "Name is missing"
      : installed === null
        ? "Installed date not understood"
        : wEnd === null
          ? "Warranty date not understood"
          : !Number.isInteger(every) || every < 0 || every > 120
            ? "Service interval not understood"
            : !scan.ok
              ? "Looks like it contains a code or password"
              : "";
    if (error) return { ok: false, error, name };
    return {
      ok: true,
      appliance: {
        name,
        brand: o.brand || undefined,
        model: o.model || undefined,
        room: o.room || undefined,
        installedOn: installed || undefined,
        warrantyEnds: wEnd || undefined,
        installer: o.installer || undefined,
        installerPhone: o.phone || undefined,
        serviceEveryMonths: every || undefined,
      },
    };
  });
}
