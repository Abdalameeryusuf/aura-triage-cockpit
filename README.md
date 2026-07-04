# Aura Salon — AI Front-Desk Triage Cockpit

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAbdalameeryusuf%2Faura-triage-cockpit&env=ANTHROPIC_API_KEY&envDescription=Anthropic%20API%20key%20used%20server-side%20only&project-name=aura-triage-cockpit&repository-name=aura-triage-cockpit)

> **Live deploy:** Click the button above → sign in to Vercel → paste your
> `ANTHROPIC_API_KEY` when prompted → Deploy. You'll get a live URL in about a
> minute. (This app has a server-side API route, so it needs a serverless host
> like Vercel — GitHub Pages can't run it.)

A single-screen decision cockpit for a salon front desk. Five customer requests
arrive at once; the app ranks them by a transparent score, decides per request
whether AI can **resolve**, must **assign** to a stylist, or must **escalate** to
the manager, drafts a response, simulates the next action, and shows *why* — with
a hard stop where AI must not act (a refund over the approval limit).

## Architecture

- **Next.js (App Router) + TypeScript + Tailwind.** One screen, one API route.
- **The LLM only advises.** It returns a JSON decision. The **client owns all
  resource state** (`slotsLeft`, `staffFree`) and enforces the refund gate
  deterministically. The model is never trusted to mutate resources or approve a
  refund.
- **Deterministic scoring** lives in [`lib/scoring.ts`](lib/scoring.ts) — a pure,
  inspectable function, not a black box.
- **Fallback map** in [`lib/fallback.ts`](lib/fallback.ts) guarantees a full,
  sensible board even with a bad key or no network.

### Key files

| File | Role |
|---|---|
| `lib/seed.ts` | All seed data (business, KB, team, slots, VIP list, 5 requests) |
| `lib/scoring.ts` | `SCORING_WEIGHTS` + `scoreRequest()` — deterministic priority |
| `lib/types.ts` | The `Decision` contract and view-model types |
| `lib/fallback.ts` | Hardcoded per-request decisions for offline demos |
| `app/api/triage/route.ts` | The only server route; calls Anthropic, parses strict JSON |
| `app/page.tsx` | The cockpit — owns resource state and all action handlers |
| `components/*` | Card, resource panel, activity log, confidence meter, factor breakdown |

The model id is a single swappable constant in `app/api/triage/route.ts`
(`claude-sonnet-5`; a comment notes `claude-haiku-4-5-20251001` as a faster
fallback).

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Add your Anthropic API key. Copy the example and edit it:
   ```bash
   cp .env.local.example .env.local
   # then set ANTHROPIC_API_KEY=sk-ant-...
   ```
   The key is used **only server-side** and is never exposed to the client.
3. Run:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000. Triage runs automatically on load.

> No key configured? The board still renders using the fallback map — great for
> an offline demo.

## Demo script

1. **Board loads** — five requests ranked by a transparent score. Expand
   **Priority score** on any card to see the contributing factors. The review
   threat (Dana) and the VIP (Mariam) rise to the top; the pricing question
   (Yousif) sits lowest — which is fine, because AI clears it instantly.
2. **Auto-resolve the pricing question** (Yousif) — one click on
   **"Auto-resolve & send"** marks it `Resolved ✓`, reveals the sent response,
   and logs *"Auto-resolved by AI"*. Zero human input.
3. **Execute the VIP rebook** (Mariam) and **the new booking** (Ahmed) — click
   **"Execute & assign"**. Watch the resource panel: a slot and a stylist
   decrement live for each, and the action is logged.
4. **The locked refund card** (Fatima, 45 BHD > 30 limit) — renders amber with
   the banner *"AI paused — refund exceeds 30 BHD approval limit."* The execute
   button is disabled; only **"Escalate to Noor"** is available. AI never
   confirms the refund.
5. **Every card** shows Priority · Confidence · Action · Owner · Response · Reason.
6. **Kill the network** (or use a bad key) and hit **Re-run triage** — the
   fallback map still renders a full, sensible board (refund still escalates,
   pricing still auto-resolves).

## Non-goals

No login, no database, no real email/SMS/Stripe, no settings, no extra routes, no
requests beyond the seeded five, no dark-mode toggle, no tests. One screen, one
API route.
