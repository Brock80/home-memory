import type { Home } from "./home";

export interface AddressMatch {
  id: string;
  nickname: string;
  address: string;
}

export function formatAddress(a: Home["address"]): string {
  if (!a) return "";
  return [a.line1, [a.city, a.region].filter(Boolean).join(", "), a.postalCode]
    .filter(Boolean)
    .join(", ")
    .replace(/, (\d{5})$/, " $1");
}

const words = (s: string) =>
  s
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/**
 * Finds homes whose address or nickname matches what was typed so far.
 * Every typed word must be the start of some word ("14 lark" finds 14 Larkspur Lane).
 * Callers must pass only homes the person belongs to: nothing is discoverable by address.
 */
export function matchAddresses(
  homes: Pick<Home, "id" | "nickname" | "address">[],
  query: string,
  limit = 8,
): AddressMatch[] {
  const q = words(query);
  if (!q.length) return [];
  const scored = homes.flatMap((h) => {
    const address = formatAddress(h.address);
    const w = words(`${address} ${h.nickname}`);
    if (!q.every((t) => w.some((x) => x.startsWith(t)))) return [];
    // Prefer matches at the start of the street address.
    const score = address.toLowerCase().startsWith(query.trim().toLowerCase()) ? 0 : 1;
    return [
      {
        score,
        m: {
          id: h.id,
          nickname: h.nickname,
          address: address || "No address saved",
        },
      },
    ];
  });
  return scored
    .sort((a, b) => a.score - b.score || a.m.address.localeCompare(b.m.address))
    .slice(0, limit)
    .map((x) => x.m);
}
