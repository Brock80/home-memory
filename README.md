# Home Memory

A private website where a homeowner records how their house works, so the knowledge stays with the house:
electrical panel and breaker map, quirks and open issues, repairs and renovations with the company that did them,
paint colors by brand and code, and emergency shutoffs. Entry is designed for a computer first; a phone app for
quick lookup can come later on the same back end.

**Status:** early prototype on sample data only. Not secure and not ready for real homes.

## Stack

- Next.js (App Router, TypeScript, Tailwind)
- PostgreSQL on Supabase (schema in `supabase/migrations/`)
- Vitest for tests

## Data tiers (the most important rule)

| Tier | What | Rule |
|---|---|---|
| 1 | Alarm codes, Wi-Fi passwords, lock codes, camera or sensor placement, safe locations | Never collected. No fields exist; free text is scanned before saving. Only a yes/no "monitored system exists". |
| 2 | Owner contact, address, interior photos, breaker-to-outlet map, receipts, costs | Stored and protected. Never transfers at sale (the breaker map only if the seller opts in). |
| 3 | Paint, flooring, appliances, shutoff locations, contractor names, job dates, quirks | Transfers to the next owner by default. |

Rules live in `src/lib/tiers.ts` and `src/lib/home.ts`, with tests in `src/lib/tiers.test.ts`.

## Run

```
npm install
npm test        # tier rules
npm run dev     # http://localhost:3000
```

`docs/prototype.html` is the clickable design prototype (open it in a browser).

## Next steps

1. Electrical panel screen backed by the database
2. Paint and finishes
3. Repairs, renovations and quirks
4. Sharing and access log
5. Transfer at sale
