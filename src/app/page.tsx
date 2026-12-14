import Link from "next/link";

/** The first screen: two choices and nothing else. */
export default function Start() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10 text-center">
      <svg width="72" height="72" viewBox="0 0 30 30" aria-hidden="true" className="mx-auto">
        <path d="M3 14 15 4l12 10v13H3z" fill="#ff6b4a" />
        <path d="M15 4l12 10v13H15z" fill="#e0553a" />
        <rect x="11" y="17" width="8" height="10" rx="1" fill="#0f4c4a" />
      </svg>
      <h1 className="mb-10 mt-4 text-3xl font-bold">Home Memory</h1>
      <div className="grid gap-4">
        <Link
          href="/setup"
          className="flex min-h-18 items-center justify-center rounded-2xl bg-orange-500 px-6 text-xl font-semibold text-white"
        >
          Set up a home
        </Link>
        <Link
          href="/find"
          className="flex min-h-18 items-center justify-center rounded-2xl border-2 border-teal-900 px-6 text-xl font-semibold text-teal-900 dark:border-teal-300 dark:text-teal-200"
        >
          Review an existing home
        </Link>
      </div>
      <p className="mt-12 text-xs opacity-50">Prototype with sample data only.</p>
    </main>
  );
}
