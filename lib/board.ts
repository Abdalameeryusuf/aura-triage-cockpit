import type { CardStatus, Decision, ScoredRequest } from "./types";

// The client-side view model for a single card. `page.tsx` owns an array of
// these plus the shared resource state (slots, staff, log).
export type CardEntry = {
  request: ScoredRequest;
  decision: Decision | null; // null while the triage call is in flight
  status: CardStatus;
  usedFallback: boolean;
  /** Concrete line shown after execution, e.g. "Assigned Sara · 2:00 PM reserved". */
  executedLine?: string;
  /** Shown when a booking is needed but no slot/stylist is available. */
  waitlistNote?: string;
};
