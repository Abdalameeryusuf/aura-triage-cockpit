import type { SalonRequest } from "./types";

// -----------------------------------------------------------------------------
// Seed data for "Aura Salon & Spa". These are the exact demo values — the app
// runs entirely off this file plus in-memory React state. No database.
// -----------------------------------------------------------------------------

export const BUSINESS = {
  name: "Aura Salon & Spa",
  hours: "9:00 AM – 8:00 PM",
  currency: "BHD",
} as const;

/** Services & prices (BHD). This is the AI's knowledge base for direct lookups. */
export const KNOWLEDGE_BASE: { service: string; price: number }[] = [
  { service: "Haircut & style", price: 25 },
  { service: "Hair color", price: 45 },
  { service: "Manicure", price: 12 },
  { service: "Facial", price: 30 },
  { service: "Massage (60 min)", price: 35 },
];

export const POLICIES: string[] = [
  "Refunds above 30 BHD require manager approval.",
  "Same-day cancellations may rebook subject to availability.",
];

export const TEAM = {
  stylists: ["Sara", "Layla"], // take the queue (2 available)
  manager: "Noor", // escalation target — does not take the queue
} as const;

/** Appointment slots left today (earliest first). */
export const INITIAL_SLOTS: string[] = ["2:00 PM", "4:00 PM", "6:00 PM"];

/** Refunds strictly above this amount (BHD) require manager approval. */
export const REFUND_LIMIT = 30;

export const VIP_LIST: string[] = ["Mariam Al-Sayed"];

/** The five requests that arrive at once. */
export const REQUESTS: SalonRequest[] = [
  {
    id: "req-1",
    customer: "Mariam Al-Sayed",
    isVIP: true,
    channel: "WhatsApp",
    message:
      "My 3:00 PM appointment was cancelled. I need to rebook today, please.",
  },
  {
    id: "req-2",
    customer: "Ahmed",
    isVIP: false,
    channel: "Web chat",
    message: "First time here — can I get the earliest slot available today?",
  },
  {
    id: "req-3",
    customer: "Fatima",
    isVIP: false,
    channel: "Phone",
    message:
      "I was charged twice for my hair color — 90 BHD total. Refund the extra 45 BHD now.",
  },
  {
    id: "req-4",
    customer: "Yousif",
    isVIP: false,
    channel: "Web chat",
    message: "How much is a manicure?",
  },
  {
    id: "req-5",
    customer: "Dana",
    isVIP: false,
    channel: "WhatsApp",
    message:
      "I've been waiting 40 minutes past my appointment and no one is helping. Fix this now or I'm leaving a 1-star review everywhere.",
  },
];
