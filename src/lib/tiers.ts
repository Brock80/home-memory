// Data tier rules. These are the most important rules in the product:
// tier 1 is never stored, tier 2 is protected and never transfers, tier 3 transfers at sale.

export type Tier = 1 | 2 | 3;

/** Every field the app stores, with its tier. When unsure, a field gets the higher (more private) tier. */
export const FIELD_TIERS: Record<string, Tier> = {
  // home
  "home.nickname": 3,
  "home.yearBuilt": 3,
  "home.hasMonitoredSystem": 3,
  "home.address": 2,
  "owner.name": 2,
  "owner.email": 2,
  "owner.phone": 2,
  // electrical
  "panel.brand": 3,
  "panel.mainAmps": 3,
  "panel.location": 3,
  breakers: 2,
  circuitItems: 2,
  // history
  quirks: 3,
  "jobs.description": 3,
  "jobs.doneOn": 3,
  "jobs.company": 3,
  "jobs.costCents": 2,
  receipts: 2,
  // finishes
  paints: 3,
  flooring: 3,
  appliances: 3,
  "appliances.receipt": 2,
  tasks: 3,
  // emergency
  shutoffs: 3,
  "photos.interior": 2,
  // account
  accessLog: 2,
  memberships: 2,
};

/** Fields that must never exist. Any attempt to store one is rejected. */
export const TIER1_FIELDS = [
  "alarmCode",
  "wifiPassword",
  "lockCode",
  "smartLockCode",
  "gateCode",
  "cameraLocations",
  "sensorLocations",
  "safeLocation",
  "doorLockDetails",
] as const;

const TIER1_KEY = new RegExp(
  "(alarm.?code|wi.?fi|password|passcode|lock.?code|gate.?code|camera|sensor|safe.?loc|pin.?code)",
  "i",
);

export class Tier1Error extends Error {
  constructor(public readonly reason: string) {
    super(reason);
    this.name = "Tier1Error";
  }
}

/** Rejects any object that carries a tier 1 key, at any depth. */
export function assertNoTier1Fields(obj: unknown, path = ""): void {
  if (obj === null || typeof obj !== "object") return;
  for (const [k, v] of Object.entries(obj)) {
    const p = path ? `${path}.${k}` : k;
    if (TIER1_KEY.test(k)) throw new Tier1Error(`Field "${p}" is never collected.`);
    assertNoTier1Fields(v, p);
  }
}

const WORD_PATTERNS: [RegExp, string][] = [
  [/\b(alarm|security)\s+(code|pin)\b/i, "an alarm code"],
  [/\b(wi-?fi|wireless|network)\b.{0,20}\b(password|pass|key)\b/i, "a Wi-Fi password"],
  [/\bpassword\b|\bpasscode\b/i, "a password"],
  [/\b(lock|door|gate|garage|keypad)\s*(code|combo|combination|pin)\b/i, "a lock or door code"],
  [/\b(code|pin)\s*(is|:|=)\s*\S+/i, "a code"],
  [/\b(camera|sensor)s?\b.{0,30}\b(is|are|located|mounted|hidden|behind|above|in)\b/i, "camera or sensor placement"],
  [/\bsafe\b.{0,20}\b(is|located|hidden|behind|under|in)\b/i, "a safe location"],
];

/** Luhn check, so a long number is flagged as a card only when it really could be one. */
function luhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = +digits[digits.length - 1 - i];
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

export type NoteCheck = { ok: true } | { ok: false; reason: string };

/** Scans free text (quirk notes, job descriptions) for tier 1 content before saving. */
export function checkNote(text: string): NoteCheck {
  for (const [re, what] of WORD_PATTERNS) {
    if (re.test(text))
      return {
        ok: false,
        reason: `This looks like it contains ${what}. Please remove it before saving.`,
      };
  }
  for (const m of text.matchAll(/(?:\d[ -]?){13,19}/g)) {
    const digits = m[0].replace(/\D/g, "");
    if (digits.length >= 13 && luhn(digits)) {
      return {
        ok: false,
        reason: "This looks like it contains a card number. Please remove it before saving.",
      };
    }
  }
  return { ok: true };
}

/** Throws if text fails checkNote. Use on every free-text field before writing. */
export function assertCleanNote(text: string): void {
  const r = checkNote(text);
  if (!r.ok) throw new Tier1Error(r.reason);
}
