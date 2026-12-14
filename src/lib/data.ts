// Data access. Backed by sample data for now; swaps to Supabase later behind the same functions.
import { canView, completion, type Home, type Section } from "./home";
import { SAMPLE_HOMES } from "./sample";
import { matchAddresses, type AddressMatch } from "./address";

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

/** Address suggestions for the "Review a home" box. Only homes the user belongs to are ever searched. */
export async function searchMyHomes(userId: string, query: string): Promise<AddressMatch[]> {
  const mine = SAMPLE_HOMES.filter((h) => h.members.some((m) => m.userId === userId && !m.revokedAt));
  return matchAddresses(mine, query.slice(0, 100));
}
