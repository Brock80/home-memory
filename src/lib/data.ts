// Data access. Backed by sample data for now; swaps to Supabase later behind the same functions.
import { canView, type Home, type Section } from "./home";
import { SAMPLE_HOMES } from "./sample";

export const DEMO_USER = "demo";

export async function listHomes(userId: string): Promise<Pick<Home, "id" | "nickname">[]> {
  return SAMPLE_HOMES.filter((h) => h.members.some((m) => m.userId === userId)).map(({ id, nickname }) => ({ id, nickname }));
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
