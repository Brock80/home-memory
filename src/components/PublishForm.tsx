"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { respondRequestAction, setPublicationAction, verifyOwnershipAction } from "@/app/actions";
import type { FactSection } from "@/lib/home";

export interface PublishProps {
  homeId: string;
  address: string;
  verified: boolean;
  published: boolean;
  show: Record<FactSection, boolean>;
  counts: Record<FactSection, number>;
  requests: {
    id: string;
    name: string;
    message?: string;
    at: string;
    status: "pending" | "approved" | "declined";
    until?: string;
  }[];
}

const SECTIONS: [FactSection, string, string][] = [
  ["appliances", "Appliances", "Appliances, install dates and warranty dates"],
  ["paints", "Paint colors", "Brand, color and code for each room"],
  ["jobs", "Repairs & renovations", "What was done, when, and which company"],
  ["panel", "Electrical panel", "Brand and size only, never the breaker map"],
  ["quirks", "Quirks & open issues", "Off unless you turn it on"],
];

const Switch = ({
  checked,
  disabled,
  onChange,
  title,
  sub,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
  title: string;
  sub: React.ReactNode;
}) => (
  <label
    className={`flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-700 ${disabled ? "opacity-50" : ""}`}
  >
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      className="mt-0.5 h-6 w-6 accent-brand"
    />
    <span>
      <b>{title}</b>
      <span className="block text-sm opacity-70">{sub}</span>
    </span>
  </label>
);

/** The owner's side of Home Facts: verify, publish, choose what is shown, answer requests. */
export default function PublishForm(p: PublishProps) {
  const [verified, setVerified] = useState(p.verified);
  const [published, setPublished] = useState(p.published);
  const [show, setShow] = useState(p.show);
  const [error, setError] = useState("");
  const [, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, undo: () => void) =>
    start(async () => {
      setError("");
      const r = await fn();
      if (!r.ok) {
        undo();
        setError(r.error ?? "That didn't save.");
      }
    });

  return (
    <div className="mt-5 grid gap-4">
      {verified ? (
        <p className="w-fit rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold">Ownership verified</p>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <h2 className="text-xl font-semibold">First, confirm you own this home</h2>
          <p className="mt-1 opacity-70">
            The real app mails a one-time code to the address and asks for a deed, then waits a short time before
            anything goes public. In this prototype, tap the button to pretend that is done.
          </p>
          <button
            onClick={() =>
              run(
                async () => {
                  setVerified(true);
                  return verifyOwnershipAction(p.homeId);
                },
                () => setVerified(false),
              )
            }
            className="mt-3 min-h-12 rounded-xl bg-brand px-6 font-semibold text-brand-ink"
          >
            Simulate verification
          </button>
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <Switch
          checked={published}
          disabled={!verified || !p.address}
          title="Show Home Facts to buyers"
          sub={
            p.address ? (
              <>
                Anyone who types <b>{p.address}</b> can see the summary below.
              </>
            ) : (
              "Add a street address first."
            )
          }
          onChange={(v) =>
            run(
              async () => {
                setPublished(v);
                return setPublicationAction(p.homeId, { published: v });
              },
              () => setPublished(!v),
            )
          }
        />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <h2 className="text-xl font-semibold">What buyers see</h2>
        <div className="mt-3 grid gap-2.5">
          {SECTIONS.map(([k, label, sub]) => (
            <Switch
              key={k}
              checked={show[k]}
              disabled={p.counts[k] === 0}
              title={`${label} (${p.counts[k]})`}
              sub={sub}
              onChange={(v) =>
                run(
                  async () => {
                    setShow((s) => ({ ...s, [k]: v }));
                    return setPublicationAction(p.homeId, { show: { [k]: v } });
                  },
                  () => setShow((s) => ({ ...s, [k]: !v })),
                )
              }
            />
          ))}
        </div>
        <p className="mt-3 text-sm opacity-70">
          <b>Never public:</b> photos, floor plans, breaker labels, receipts, costs, your contact details, and where
          leftover paint is kept. We never collect alarm codes, Wi-Fi passwords or lock codes.
        </p>
        <Link
          href={`/facts/${p.homeId}?preview=1`}
          className="mt-3 inline-flex min-h-11 items-center rounded-xl border border-slate-300 px-5 dark:border-slate-600"
        >
          Preview as a buyer
        </Link>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <h2 className="text-xl font-semibold">
          Requests for full details
          {p.requests.some((r) => r.status === "pending")
            ? ` (${p.requests.filter((r) => r.status === "pending").length})`
            : ""}
        </h2>
        {p.requests.length === 0 ? (
          <p className="mt-1 opacity-70">No requests yet. When someone asks, you will see them here.</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-200 dark:divide-slate-700">
            {p.requests.map((r) => (
              <li key={r.id} className="py-3">
                <b>{r.name}</b> <span className="opacity-60">· {r.at}</span>
                {r.message && <p>{r.message}</p>}
                {r.status === "pending" ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      onClick={() =>
                        run(
                          () => respondRequestAction(p.homeId, r.id, true),
                          () => {},
                        )
                      }
                      className="min-h-11 rounded-xl bg-brand px-4 font-semibold text-brand-ink"
                    >
                      Approve for 14 days
                    </button>
                    <button
                      onClick={() =>
                        run(
                          () => respondRequestAction(p.homeId, r.id, false),
                          () => {},
                        )
                      }
                      className="min-h-11 rounded-xl border border-slate-300 px-4 dark:border-slate-600"
                    >
                      Decline
                    </button>
                  </div>
                ) : (
                  <p className="mt-1 text-sm font-semibold opacity-80">
                    {r.status === "approved" ? `Approved, read-only until ${r.until}` : "Declined"}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
