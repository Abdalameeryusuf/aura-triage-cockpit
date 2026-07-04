import { VIP_LIST } from "./seed";
import type { SalonRequest, Score } from "./types";

// -----------------------------------------------------------------------------
// Deterministic, inspectable priority scoring. This is the "clear thinking"
// layer — it must be a pure function so the UI can show exactly why a request
// ranks where it does. The LLM is NEVER asked to rank; the client owns this.
// -----------------------------------------------------------------------------

export const SCORING_WEIGHTS = {
  vip: 30, // customer on the VIP list
  money: 25, // billing / refund / charge dispute
  reputation: 25, // explicit review threat / public callout
  timeSensitive: 18, // currently waiting, or same-day booking need
  negativeEmotion: 10, // angry / urgent / frustrated tone
} as const;

// Keyword sets used to match factors. Kept together so the logic is auditable.
const MONEY_TERMS = [
  "charge",
  "charged",
  "refund",
  "bhd",
  "double",
  "twice",
  "billing",
  "overcharged",
];
const REPUTATION_TERMS = [
  "review",
  "1-star",
  "one star",
  "star review",
  "yelp",
  "google review",
  "publicly",
];
const TIME_TERMS = [
  "today",
  "now",
  "earliest",
  "waiting",
  "past my appointment",
  "same-day",
  "same day",
  "rebook",
  "asap",
  "right now",
];
const EMOTION_TERMS = [
  "now or",
  "fix this",
  "immediately",
  "unacceptable",
  "angry",
  "frustrated",
  "ridiculous",
  "no one is helping",
  "leaving",
];

function matchesAny(haystack: string, terms: string[]): boolean {
  return terms.some((t) => haystack.includes(t));
}

/**
 * Pure scoring function. Returns the total plus the list of factors that
 * matched (label + points) so the UI can render a transparent breakdown.
 */
export function scoreRequest(req: SalonRequest): Score {
  const text = req.message.toLowerCase();
  const factors: Score["factors"] = [];

  if (req.isVIP || VIP_LIST.includes(req.customer)) {
    factors.push({ label: "VIP status", points: SCORING_WEIGHTS.vip });
  }
  if (matchesAny(text, MONEY_TERMS)) {
    factors.push({ label: "Money at risk", points: SCORING_WEIGHTS.money });
  }
  if (matchesAny(text, REPUTATION_TERMS)) {
    factors.push({
      label: "Reputation risk",
      points: SCORING_WEIGHTS.reputation,
    });
  }
  if (matchesAny(text, TIME_TERMS)) {
    factors.push({
      label: "Time-sensitive (now)",
      points: SCORING_WEIGHTS.timeSensitive,
    });
  }
  if (matchesAny(text, EMOTION_TERMS)) {
    factors.push({
      label: "Negative emotion",
      points: SCORING_WEIGHTS.negativeEmotion,
    });
  }

  const total = factors.reduce((sum, f) => sum + f.points, 0);
  return { total, factors };
}

/** Score all requests and return them sorted by priority (highest first). */
export function scoreAndRank<T extends SalonRequest>(
  requests: T[]
): (T & { score: Score })[] {
  return requests
    .map((req) => ({ ...req, score: scoreRequest(req) }))
    .sort((a, b) => b.score.total - a.score.total);
}
