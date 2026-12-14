import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import RequestForm from "@/components/RequestForm";
import { DEMO_USER, getFactsPreview, getPublicFacts } from "@/lib/data";
import { warranty, monthLabel } from "@/lib/upkeep";

export const metadata = { title: "Home Facts" };

export default function FactsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  return (
    <main className="mx-auto max-w-2xl px-4 pb-16 pt-6 sm:px-6">
      <Suspense fallback={<p className="opacity-60">Loading…</p>}>
        <Facts params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mt-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
    <h2 className="text-xl font-semibold">{title}</h2>
    <ul className="mt-2 divide-y divide-slate-200 dark:divide-slate-700">{children}</ul>
  </section>
);
const Row = ({ title, detail }: { title: React.ReactNode; detail?: string }) => (
  <li className="py-2.5">
    <b className="block">{title}</b>
    {detail && <span className="opacity-70">{detail}</span>}
  </li>
);

// A stranger's view: fresh on every request, built only by buildPublicFacts, and each view is logged for the owner.
async function Facts({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { id } = await params;
  const { preview } = await searchParams;
  // TODO: replace DEMO_USER with the signed-in user once Supabase auth is added.
  const isPreview = preview === "1";
  const f = isPreview ? await getFactsPreview(id, DEMO_USER) : await getPublicFacts(id);
  if (!f) notFound();
  const back = isPreview ? `/homes/${id}/publish` : "/find";
  return (
    <>
      <Link href={back} className="inline-flex min-h-11 items-center text-lg opacity-70">
        ‹ {isPreview ? "Back to Home Facts settings" : "Back to search"}
      </Link>
      {isPreview && (
        <p className="mt-2 rounded-xl bg-brand-soft p-3">
          <b>Preview.</b> This is what buyers would see. Only you can see this until you turn Home Facts on.
        </p>
      )}
      <h1 className="mt-3 text-3xl font-bold">{f.address}</h1>
      <p className="mb-2 mt-1 opacity-70">
        Home Facts · written by the owner{f.yearBuilt ? ` · built ${f.yearBuilt}` : ""}. Not an inspection or a
        guarantee.
      </p>

      {f.appliances && f.appliances.length > 0 && (
        <Card title="Appliances">
          {f.appliances.map((a, i) => {
            const w = warranty(a);
            return (
              <Row
                key={i}
                title={a.name}
                detail={[
                  a.brand,
                  a.installedOn && `installed ${monthLabel(a.installedOn)}`,
                  w.state === "none"
                    ? ""
                    : w.state === "ended"
                      ? `Warranty ended ${w.label}`
                      : `Warranty until ${w.label}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              />
            );
          })}
        </Card>
      )}
      {f.paints && f.paints.length > 0 && (
        <Card title="Paint colors">
          {f.paints.map((p, i) => (
            <Row
              key={i}
              title={
                <>
                  <span
                    aria-hidden="true"
                    className="mr-2 inline-block h-3.5 w-3.5 rounded-full border border-black/10 align-[-2px]"
                    style={{ background: p.hex ?? "#ccc" }}
                  />
                  {p.room}
                  {p.surface ? ` · ${p.surface}` : ""}
                </>
              }
              detail={[`${p.brand} ${p.colorName ?? ""}`.trim(), p.colorCode, p.sheen].filter(Boolean).join(" · ")}
            />
          ))}
        </Card>
      )}
      {f.jobs && f.jobs.length > 0 && (
        <Card title="Repairs & renovations">
          {f.jobs.map((j, i) => (
            <Row
              key={i}
              title={`${j.area ? `${j.area} · ` : ""}${j.description}`}
              detail={[j.kind, j.doneOn && monthLabel(j.doneOn), j.company].filter(Boolean).join(" · ")}
            />
          ))}
        </Card>
      )}
      {f.panel && (
        <section className="mt-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <h2 className="text-xl font-semibold">Electrical panel</h2>
          <p className="mt-1">
            {[f.panel.brand, f.panel.mainAmps && `${f.panel.mainAmps}A main`].filter(Boolean).join(", ")}
          </p>
        </section>
      )}
      {f.quirks && f.quirks.length > 0 && (
        <Card title="Owner notes">
          {f.quirks.map((q, i) => (
            <Row key={i} title={q.area} detail={q.description} />
          ))}
        </Card>
      )}

      {!isPreview && (
        <section className="mt-5 rounded-2xl border-2 border-brand p-5">
          <RequestForm homeId={id} />
        </section>
      )}
      <p className="mt-6 text-sm opacity-60">Sample data. Nothing here is real.</p>
    </>
  );
}
