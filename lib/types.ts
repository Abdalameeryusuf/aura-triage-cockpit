// Shared types for the triage cockpit.

/** A single incoming customer request (seed data). */
export type SalonRequest = {
  id: string;
  customer: string;
  isVIP: boolean;
  channel: string;
  message: string;
};

/** One scoring factor that matched, with the points it contributed. */
export type ScoreFactor = {
  label: string;
  points: number;
};

/** Deterministic priority score for a request. */
export type Score = {
  total: number;
  factors: ScoreFactor[];
};

/** A request with its computed score attached. */
export type ScoredRequest = SalonRequest & { score: Score };

/**
 * The strict JSON contract the LLM must return.
 * The client uses `intent` to deterministically simulate effects — the LLM is
 * never trusted to mutate resources or approve refunds.
 */
export type Decision = {
  classification: "resolve" | "assign" | "escalate";
  confidence: number; // 0–100
  owner: "AI" | "Sara" | "Layla" | "Manager (Noor)";
  recommended_action: string;
  suggested_response: string;
  reason: string;
  can_auto_execute: boolean;
  requires_manager_approval: boolean;
  intent: {
    needs_slot: boolean;
    needs_staff: boolean;
    refund_amount: number | null;
  };
};

/** Response shape from POST /api/triage. */
export type TriageResponse = {
  decision: Decision;
  usedFallback: boolean;
};

/** Lifecycle state of a card in the UI. */
export type CardStatus = "loading" | "ready" | "resolved" | "assigned" | "escalated";

/** One entry in the activity log. */
export type ActivityEntry = {
  id: string;
  timestamp: string;
  message: string;
  tone: "resolve" | "assign" | "escalate";
};
