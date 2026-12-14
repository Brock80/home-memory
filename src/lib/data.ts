// Data access. Backed by sample data for now; swaps to Supabase later behind the same functions.
import { canView, completion, type Home, type Section } from "./home";
import { SAMPLE_HOMES } from "./sample";
import { matchAddresses, type AddressMatch } from "./address";
import { buildPublicFacts, isPublished, publicSearchAllowed, type PublicFacts } from "./facts";

export const DEMO_USER = "demo";

/** The homes a user belongs to, with how many of the basics are filled in, for the start screen. */
export async function listHomes(
  userId: string,
): Promise<{ id: string; nickname: string; basicsDone: number; basicsTotal: number }[]> {
  return SAMPLE_HOMES.filter((h) => h.members.some((m) => m.userId === userId && !m.revokedAt)).map((h) => {
    const { items } = completion(h);
    return {
      id: h.id,
      nickname: h.nickname,
      basicsDone: items.filter((i) => i.done).length,
      basicsTotal: items.length,
    };
  });
}

/** Returns the home only if the user may see the section; logs the view. */
export async function getHomeSection(id: string, userId: string, section: Section): Promise<Home | null> {
  const h = SAMPLE_HOMES.find((x) => x.id === id);
  if (!h || !canView(h, userId, section)) return null;
  h.accessLog.push({ userId, action: `viewed ${section}`, at: new Date() });
  return h;
}

/** Returns the home for a write; the mutation itself checks edit rights. */
export async function getHomeForEdit(id: string): Promise<Home | null> {
  return SAMPLE_HOMES.find((x) => x.id === id) ?? null;
}

export async function saveNewHome(h: Home): Promise<void> {
  SAMPLE_HOMES.push(h);
}

export type HomeMatch = AddressMatch & { kind: "mine" | "public" };

// Public lookups are rate limited, so the search can't be used to sweep up addresses.
const publicLookups: number[] = [];
const LOOKUPS_PER_MINUTE = 30;
function allowPublicLookup(now = Date.now()): boolean {
  while (publicLookups.length && now - publicLookups[0] > 60_000) publicLookups.shift();
  if (publicLookups.length >= LOOKUPS_PER_MINUTE) return false;
  publicLookups.push(now);
  return true;
}

/**
 * Address suggestions for the "Review a home" box: the person's own homes, plus homes whose owners
 * chose to publish Home Facts. Public matches use the street address only, never the private nickname.
 */
export async function searchHomes(userId: string, query: string): Promise<HomeMatch[]> {
  const q = query.slice(0, 100);
  const mine = SAMPLE_HOMES.filter((h) => h.members.some((m) => m.userId === userId && !m.revokedAt));
  const own: HomeMatch[] = matchAddresses(mine, q).map((m) => ({ ...m, kind: "mine" }));
  if (!publicSearchAllowed(q) || !allowPublicLookup()) return own;
  const mineIds = new Set(mine.map((h) => h.id));
  const listed = SAMPLE_HOMES.filter((h) => isPublished(h) && !mineIds.has(h.id)).map((h) => ({
    id: h.id,
    nickname: "",
    address: h.address,
  }));
  const pub: HomeMatch[] = matchAddresses(listed, q).map((m) => ({ ...m, nickname: "", kind: "public" }));
  return [...own, ...pub].slice(0, 8);
}

/** The public page for an address. Null unless the owner published it. Each view goes in the owner's access log. */
export async function getPublicFacts(id: string): Promise<PublicFacts | null> {
  const h = SAMPLE_HOMES.find((x) => x.id === id);
  const facts = h && buildPublicFacts(h);
  if (!h || !facts) return null;
  h.accessLog.push({ userId: "public", action: "viewed Home Facts", at: new Date() });
  if (h.accessLog.length > 500) h.accessLog.splice(0, h.accessLog.length - 500);
  return facts;
}

/** What the owner would be showing, even before turning it on. Only an editor of that home can ask. */
export async function getFactsPreview(id: string, userId: string): Promise<PublicFacts | null> {
  const h = SAMPLE_HOMES.find((x) => x.id === id);
  if (!h || !h.members.some((m) => m.userId === userId && m.canEdit && !m.revokedAt)) return null;
  return buildPublicFacts(h, { preview: true });
}

/** For requests from strangers: the home must be published. */
export async function getHomeForVisitorRequest(id: string): Promise<Home | null> {
  const h = SAMPLE_HOMES.find((x) => x.id === id);
  return h && isPublished(h) ? h : null;
}
