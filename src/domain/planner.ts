/** T-122: the wedding planner. Days are written "2027-02-13" throughout, so no time zone can move them. */

/** What money goes to; also how vendors are grouped. */
export const PLAN_CATEGORIES = ["venue", "catering", "decor", "attire", "makeup", "photo", "music", "ceremony", "rings", "invitations", "gifts", "transport", "honeymoon", "other"] as const;
export type PlanCategory = (typeof PLAN_CATEGORIES)[number];

export const VENDOR_STATES = ["candidate", "booked"] as const;
export type VendorState = (typeof VENDOR_STATES)[number];

/** The work itself, with the days before the wedding by which it should be done; below zero is after. */
export const COMMON_TASKS = {
  vision: 360, budget: 350, guest_count: 340, venue: 330, date: 325, catering: 270, photographer: 255, attire: 240, music: 210, decor: 195, save_date: 180, rings: 150, makeup: 135, honeymoon: 120, papers: 90,
  menu: 75, invitations: 60, transport: 45, fitting: 30, rsvp: 21, seating: 14, rundown: 10, payments: 7, emergency_kit: 3, rest: 1, thank_you: -14,
} as const satisfies Record<string, number>;

/** What a faith or a culture adds. */
export const CUSTOM_TASKS = {
  muslim: { muslim_officiant: 90, muslim_mahr: 60, muslim_guardian: 45, muslim_prayer: 7 },
  christian: { christian_church: 240, christian_course: 150, christian_readings: 40, christian_rehearsal: 2 },
  hindu: { hindu_muhurat: 300, hindu_priest: 180, hindu_mehndi: 60, hindu_mandap: 30 },
  chinese: { chinese_date: 300, chinese_betrothal: 90, chinese_tea: 45, chinese_envelopes: 14 },
  javanese: { javanese_siraman: 60, javanese_paes: 90, javanese_seserahan: 45, javanese_panggih: 30 },
  sundanese: { sundanese_siraman: 60, sundanese_siger: 90, sundanese_seserahan: 45, sundanese_saweran: 30 },
  minang: { minang_bajapuik: 60, minang_suntiang: 90, minang_bainai: 30, minang_pelaminan: 75 },
  batak: { batak_marhata: 120, batak_ulos: 60, batak_adat: 90, batak_gondang: 75 },
} as const satisfies Record<string, Record<string, number>>;
export type PlanCustom = keyof typeof CUSTOM_TASKS;
export const PLAN_CUSTOMS = Object.keys(CUSTOM_TASKS) as [PlanCustom, ...PlanCustom[]];

type KeysOfUnion<T> = T extends T ? keyof T : never;
export type PlanTaskKey = keyof typeof COMMON_TASKS | KeysOfUnion<(typeof CUSTOM_TASKS)[PlanCustom]>;

const DAY_MS = 86_400_000;
const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / DAY_MS;
export const addDays = (day: string, days: number): string => new Date((dayNumber(day) + days) * DAY_MS).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string): number => dayNumber(to) - dayNumber(from);
export const isDay = (text: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(text) && Number.isFinite(dayNumber(text)) && addDays(text, 0) === text;

const FULL_LEAD = Math.max(...Object.values(COMMON_TASKS));

export type ScheduledTask = { key: PlanTaskKey; /** Empty while the wedding has no date. */ dueOn: string };

/** Days until the first task is due, so a new plan does not start with something overdue the next morning. */
const FIRST_WEEK = 7;

/** Counts back from the wedding. With less than a year to go everything moves closer together, so nobody starts behind. */
export function scheduleTasks(customs: readonly PlanCustom[], eventOn: string, today: string, withCommon = true): ScheduledTask[] {
  const left = eventOn ? daysBetween(today, eventOn) : 0;
  const pace = Math.min(1, Math.max(0, (left - Math.min(FIRST_WEEK, Math.floor(left / 4))) / FULL_LEAD));
  const leads = Object.entries(Object.assign({}, withCommon ? COMMON_TASKS : {}, ...customs.map((custom) => CUSTOM_TASKS[custom]))) as [PlanTaskKey, number][];
  return leads
    .sort(([, one], [, other]) => other - one)
    .map(([key, lead]) => ({ key, dueOn: eventOn ? addDays(eventOn, lead > 0 ? -Math.floor(lead * pace) : -lead) : "" }));
}

type Costs = { budget: number; envelopes: readonly { amount: number }[]; vendors: readonly { state: VendorState; price: number }[]; payments: readonly { amount: number; paidOn: string }[] };

/** What has been promised, what has left the account, and what the budget still allows. */
export function planTotals({ budget, envelopes, vendors, payments }: Costs) {
  const sum = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0);
  const booked = sum(vendors.filter(({ state }) => state === "booked").map(({ price }) => price));
  const paid = sum(payments.filter(({ paidOn }) => paidOn).map(({ amount }) => amount));
  // Something can be paid before it is written down as booked.
  const committed = Math.max(booked, paid);
  return { planned: sum(envelopes.map(({ amount }) => amount)), booked, paid, left: budget - committed };
}

/** Days before a payment is due on which its owner gets an email. */
export const PAYMENT_NOTICE_DAYS = [7, 3, 1] as const;

export const MAX_PLANNERS = 10;
export const MAX_TASKS = 300;
export const MAX_VENDORS = 150;
export const MAX_PAYMENTS = 300;
export const MAX_HELPERS = 8;
/** In whole units of the currency: cents do not matter to a plan. */
export const MAX_AMOUNT = 1_000_000_000_000;
