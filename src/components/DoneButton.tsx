"use client";

import { useTransition } from "react";
import { markDoneAction } from "@/app/actions";

export default function DoneButton({
  homeId,
  kind,
  index,
}: {
  homeId: string;
  kind: "task" | "service";
  index: number;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      onClick={() => start(async () => void (await markDoneAction(homeId, kind, index)))}
      disabled={pending}
      className="min-h-11 flex-none rounded-xl bg-brand px-4 font-semibold text-brand-ink disabled:opacity-60"
    >
      {pending ? "Saving…" : "Done"}
    </button>
  );
}
