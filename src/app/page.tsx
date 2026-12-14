import Link from "next/link";

/** The first screen: two choices and nothing else. */
export default function Start() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10 text-center">
      <svg width="72" height="72" viewBox="0 0 30 30" aria-hidden="true" className="mx-auto">
        <path d="M3 14 15 4l12 10v13H3z" fill="#d96a50" />
        <path d="M15 4l12 10v13H15z" fill="#bf553d" />
        <rect x="11" y="17" width="8" height="10" rx="1" fill="#eb9d26" />
      </svg>
      <h1 className="mb-10 mt-4 text-3xl font-bold">Home Memory</h1>
      <div className="grid gap-4">
        <Link
          href="/setup"
          className="flex min-h-18 items-center justify-center rounded-2xl bg-brand px-6 text-xl font-semibold text-brand-ink"
        >
          Set up a home
        </Link>
        <Link
          href="/find"
          className="flex min-h-18 items-center justify-center rounded-2xl border-2 border-brand-text px-6 text-xl font-semibold text-brand-text "
        >
          Review an existing home
        </Link>
      </div>
      <p className="mt-12 text-xs opacity-50">Prototype with sample data only.</p>
    </main>
  );
}
