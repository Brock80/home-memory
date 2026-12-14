import { Suspense, type ReactNode } from "react";
import QuickAdd from "@/components/QuickAdd";
import { DEMO_USER, getHomeForEdit } from "@/lib/data";

export default function HomeLayout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  return (
    <>
      {children}
      <Suspense fallback={null}>
        <AddButton params={params} />
      </Suspense>
    </>
  );
}

// The + button only shows for people who can edit this home.
async function AddButton({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const h = await getHomeForEdit(id);
  if (!h || !h.members.some((m) => m.userId === DEMO_USER && m.canEdit && !m.revokedAt)) return null;
  return (
    <QuickAdd
      homeId={h.id}
      rooms={h.rooms}
      breakers={h.breakers.map((b) => ({
        position: b.position,
        label: b.label,
      }))}
      companies={[...new Set(h.jobs.map((j) => j.company).filter((c): c is string => !!c))]}
    />
  );
}
