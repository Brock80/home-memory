import Link from "next/link";
import { Suspense } from "react";
import { DEMO_USER, listHomes } from "@/lib/data";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-4xl font-bold">Home Memory</h1>
      <p className="mt-4 text-lg">
        A private record of how your house works: the breaker map, quirks, past repairs and who did them, renovations, and paint colors by brand.
      </p>
      <h2 className="mt-10 text-xl font-semibold">Your homes</h2>
      <Suspense fallback={<p className="mt-3 opacity-60">Loading…</p>}>
        <HomeList />
      </Suspense>
      <Link href="/setup" className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-orange-500 px-5 font-semibold text-white">
        Set up a home
      </Link>
      <p className="mt-10 text-sm opacity-70">Early prototype on sample data. Not secure and not ready for real homes.</p>
    </main>
  );
}

async function HomeList() {
  const homes = await listHomes(DEMO_USER);
  return (
      <ul className="mt-3 space-y-2">
        {homes.map((h) => (
          <li key={h.id}>
            <Link href={`/homes/${h.id}`} className="text-lg underline">
              {h.nickname}
            </Link>{" "}
            <span className="opacity-60">
              · <Link href={`/homes/${h.id}/electrical`} className="underline">Electrical</Link> ·{" "}
              <Link href={`/homes/${h.id}/paint`} className="underline">Paint</Link>
            </span>
          </li>
        ))}
      </ul>
  );
}
