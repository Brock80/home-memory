"use client";

import { useState, useTransition, type FormEvent } from "react";
import { requestAccessAction } from "@/app/actions";
import { inputCls } from "./ui";

/** A buyer or realtor asks the owner for more than the public summary. */
export default function RequestForm({ homeId }: { homeId: string }) {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    start(async () => {
      const r = await requestAccessAction(homeId, name, message);
      if (r.ok) setSent(true);
      else setError(r.error);
    });
  };

  if (sent)
    return (
      <div role="status">
        <h2 className="text-xl font-semibold">Request sent</h2>
        <p className="mt-1 opacity-70">
          The owner will review it. If they approve, you get read-only access that expires in 14 days.
        </p>
      </div>
    );
  return (
    <form onSubmit={submit} className="grid gap-3">
      <h2 className="text-xl font-semibold">Want the full picture?</h2>
      <p className="opacity-70">
        Photos, the breaker map and receipts stay private. You can ask the owner for more. If they approve, you get
        read-only access that expires in 14 days.
      </p>
      <label className="grid gap-1 font-semibold">
        Your name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          required
          autoComplete="name"
          className={inputCls}
        />
      </label>
      <label className="grid gap-1 font-semibold">
        What would you like to see? (optional)
        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={200}
          placeholder="For example: panel photos, repair receipts"
          className={inputCls}
        />
      </label>
      <p className="text-sm opacity-70">Don&apos;t enter codes, passwords or card numbers.</p>
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      <button
        disabled={pending}
        className="min-h-12 rounded-xl bg-brand px-6 font-semibold text-brand-ink disabled:opacity-60"
      >
        Send request
      </button>
      <p className="text-sm opacity-60">In the real app you sign in first, so the owner knows who is asking.</p>
    </form>
  );
}
