"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { findHomeAction } from "@/app/actions";
import type { HomeMatch } from "@/lib/data";

/** Bold the parts of the address that match what was typed. */
function Highlight({ text, query }: { text: string; query: string }) {
  const terms = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  if (!terms.length) return <>{text}</>;
  const parts = text.split(/(\s+|,)/);
  return (
    <>
      {parts.map((p, i) => {
        const t = terms.find((x) => p.toLowerCase().startsWith(x));
        return t ? (
          <span key={i}>
            <b>{p.slice(0, t.length)}</b>
            {p.slice(t.length)}
          </span>
        ) : (
          <span key={i}>{p}</span>
        );
      })}
    </>
  );
}

export default function AddressSearch() {
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<HomeMatch[]>([]);
  const [active, setActive] = useState(0);
  const [searched, setSearched] = useState("");
  const seq = useRef(0);

  useEffect(() => {
    const query = q.trim();
    if (!query) return;
    const n = ++seq.current;
    const t = setTimeout(async () => {
      const r = await findHomeAction(query);
      if (n !== seq.current) return; // a newer search has started
      setResults(r);
      setActive(0);
      setSearched(query);
    }, 120);
    return () => clearTimeout(t);
  }, [q]);

  const shown = q.trim() ? results : [];
  const open = (m: HomeMatch) => router.push(m.kind === "mine" ? `/homes/${m.id}` : `/facts/${m.id}`);

  return (
    <div>
      <label htmlFor="addr" className="sr-only">
        Address
      </label>
      <input
        id="addr"
        autoFocus
        autoComplete="off"
        role="combobox"
        aria-expanded={shown.length > 0}
        aria-controls={listId}
        aria-activedescendant={shown.length ? `${listId}-${active}` : undefined}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          if (!e.target.value.trim()) setResults([]);
        }}
        onKeyDown={(e) => {
          if (!shown.length) return;
          const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
          if (step) {
            e.preventDefault();
            setActive((a) => (a + step + shown.length) % shown.length);
          } else if (e.key === "Enter") {
            e.preventDefault();
            open(shown[active]);
          }
        }}
        placeholder="Start typing the address"
        className="min-h-15 w-full rounded-2xl border-2 border-slate-300 bg-white px-5 text-lg outline-none focus:border-brand-text dark:border-slate-600 dark:bg-slate-900"
      />

      {shown.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Matching homes"
          className="mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          {shown.map((m, i) => (
            <li
              key={m.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={() => open(m)}
              className={`flex min-h-16 cursor-pointer items-center gap-3 border-b border-slate-100 px-5 py-3 last:border-0 dark:border-slate-800 ${i === active ? "bg-brand-soft dark:bg-slate-800" : ""}`}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
                className="flex-none opacity-50"
              >
                <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
              <span>
                <span className="block text-lg">
                  <Highlight text={m.address} query={q} />
                </span>
                <span className="text-sm opacity-60">
                  {m.kind === "mine" ? `Your home · ${m.nickname}` : "Home Facts shared by the owner"}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}

      {q.trim() && searched === q.trim() && !shown.length && (
        <div className="mt-3 rounded-2xl border border-slate-200 bg-white shadow-sm p-5 dark:border-slate-700 dark:bg-slate-900">
          <p className="font-semibold">No home found for that address.</p>
          <p className="mt-1 opacity-70">
            Type the street number and name. A home shows up if you set it up, or if its owner published Home Facts.
          </p>
          <Link
            href="/setup"
            className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-brand px-5 font-semibold text-brand-ink"
          >
            Set up this home
          </Link>
        </div>
      )}
    </div>
  );
}
