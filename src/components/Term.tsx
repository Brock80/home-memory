"use client";

import { Fragment, useEffect, useState } from "react";

/** Plain-language explanations for words most people don't know. */
export const GLOSSARY: Record<string, string> = {
  GFCI: "A safety outlet with Test and Reset buttons. It cuts power fast if it senses a shock risk. If outlets downstream stop working, press Reset on it.",
  "240V": "A double-size circuit for big appliances like a dryer or range. It uses two breaker slots tied together.",
};
const RE = new RegExp(`(${Object.keys(GLOSSARY).join("|")})`, "g");

function Explain({ word }: { word: string }) {
  const [open, setOpen] = useState(false);
  // Tap anywhere else to close.
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);
  return (
    <span className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        aria-expanded={open}
        className="underline decoration-dotted underline-offset-4"
      >
        {word}
      </button>
      {open && (
        <span
          role="note"
          className="absolute left-0 top-full z-20 mt-1 block w-64 rounded-lg bg-slate-900 p-3 text-left text-sm font-normal leading-snug text-white shadow-lg"
        >
          {GLOSSARY[word]}
        </span>
      )}
    </span>
  );
}

/** Renders text with any glossary words tappable. */
export default function WithTerms({ text }: { text: string }) {
  return (
    <>
      {text
        .split(RE)
        .map((part, i) => (GLOSSARY[part] ? <Explain key={i} word={part} /> : <Fragment key={i}>{part}</Fragment>))}
    </>
  );
}
