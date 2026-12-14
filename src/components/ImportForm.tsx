"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { importAppliancesAction } from "@/app/actions";
import { CSV_COLUMNS, CSV_TEMPLATE, rowsToAppliances } from "@/lib/csv";
import { inputCls } from "./ui";

export default function ImportForm({ homeId }: { homeId: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const rows = useMemo(() => rowsToAppliances(text), [text]);
  const good = rows.filter((r) => r.ok).length;

  return (
    <div className="mt-6 grid gap-4">
      <label className="grid gap-1 text-sm font-semibold">
        Choose a CSV file
        <input
          type="file"
          accept=".csv,text/csv"
          className={`${inputCls} py-2`}
          onChange={async (e) => e.target.files?.[0] && setText(await e.target.files[0].text())}
        />
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        Or paste rows
        <textarea
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className={`${inputCls} py-2 font-mono text-sm`}
          placeholder={CSV_COLUMNS.join(",")}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() =>
            navigator.clipboard.writeText(CSV_TEMPLATE).then(
              () => setNote("Template copied."),
              () => setNote("Copy was blocked."),
            )
          }
          className="min-h-11 rounded-xl border border-slate-300 px-4 dark:border-slate-600"
        >
          Copy template
        </button>
        {note && <span className="self-center text-sm opacity-70">{note}</span>}
      </div>

      {rows.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-300 dark:border-slate-600">
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Brand and model</th>
                  <th className="py-2 pr-3">Room</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-b border-slate-200 dark:border-slate-700">
                    <td className="py-2 pr-3">{r.ok ? r.appliance.name : r.name}</td>
                    <td className="py-2 pr-3">
                      {r.ok ? [r.appliance.brand, r.appliance.model].filter(Boolean).join(" ") : ""}
                    </td>
                    <td className="py-2 pr-3">{r.ok ? r.appliance.room : ""}</td>
                    <td className="py-2">
                      {r.ok ? (
                        <span className="font-semibold text-green-700 dark:text-green-400">Ready</span>
                      ) : (
                        <span className="font-semibold text-red-700 dark:text-red-400">{r.error}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            disabled={!good || pending}
            onClick={() =>
              start(async () => {
                const r = await importAppliancesAction(homeId, text);
                if (r.ok) router.push(`/homes/${homeId}/appliances`);
                else setNote(r.error);
              })
            }
            className="min-h-12 rounded-xl bg-orange-500 px-5 font-semibold text-white disabled:opacity-50"
          >
            {pending ? "Importing…" : `Import ${good} appliance${good === 1 ? "" : "s"}`}
          </button>
        </>
      )}
    </div>
  );
}
