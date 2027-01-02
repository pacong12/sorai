import { DOMAIN_STATES } from "../domain/custom-domain";
import { EXPENSE_CATEGORIES } from "../domain/finance";
import { TRAFFIC_KINDS } from "../domain/traffic";
import { NAME_FONT_CODES } from "../domain/name-fonts";
import { VOICE_MIMES } from "../domain/voice";
import { STICKER_NAMES } from "../domain/stickers";
import { GALLERY_LAYOUTS } from "../domain/gallery";
import type { BillItem, BillLine, Extra, Items } from "../domain/billing";
import type { HideablePart, OccasionDetails } from "../domain/occasion-content";
import type { CardDesign } from "../domain/design/model";
import { PAGE_FORMATS } from "../domain/page-formats";
import { CURRENCIES } from "../domain/regions";
import { sql } from "drizzle-orm";
import { PLAN_CATEGORIES, VENDOR_STATES } from "../domain/planner";
import { type AnySQLiteColumn, index, integer, real, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export * from "./auth-schema";
import { user } from "./auth-schema";
import { PAGE_THEME_NAMES, TEMPLATE_TIERS } from "../domain/themes";

const createdAt = () => text("created_at").notNull();
const updatedAt = () => text("updated_at").notNull();

export const templates = sqliteTable("templates", {
  id: integer("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  kind: text("kind", { enum: ["invitation", "card"] }).notNull(),
  tier: text("tier", { enum: TEMPLATE_TIERS }).notNull(),
  // The column default is from 0010 and no longer a theme; every insert names one.
  theme: text("theme", { enum: PAGE_THEME_NAMES }).notNull().default(sql`'brand'`),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const templateOccasions = sqliteTable(
  "template_occasions",
  {
    templateId: integer("template_id")
      .notNull()
      .references(() => templates.id, { onDelete: "cascade" }),
    occasion: text("occasion").notNull(),
  },
  (t) => [primaryKey({ columns: [t.templateId, t.occasion] })],
);

/** T-033: what each part of a page costs; the codes are fixed in src/domain/billing.ts. */
export const prices = sqliteTable("prices", {
  code: text("code").$type<BillItem>().primaryKey(),
  amountIdr: integer("amount_idr").notNull(),
  /** US cents, for the two groups of countries outside Indonesia (src/domain/regions.ts). */
  usdMid: integer("usd_mid").notNull().default(0),
  usdHigh: integer("usd_high").notNull().default(0),
  /** T-144: sen, paise, won and euro cents, for the countries that pay in their own money. */
  myr: integer("myr").notNull().default(0),
  inr: integer("inr").notNull().default(0),
  krw: integer("krw").notNull().default(0),
  eur: integer("eur").notNull().default(0),
});

/** Sold before T-033. Kept for the orders that bought one; nothing new is limited by a plan. */
export const plans = sqliteTable("plans", {
  id: integer("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  kind: text("kind", { enum: ["invitation", "card", "any"] }).notNull(),
  priceIdr: integer("price_idr").notNull(),
  maxRecipients: integer("max_recipients"),
  maxPhotos: integer("max_photos").notNull(),
  hasWatermark: integer("has_watermark", { mode: "boolean" }).notNull(),
  hasMusic: integer("has_music", { mode: "boolean" }).notNull().default(false),
  hasCheckin: integer("has_checkin", { mode: "boolean" }).notNull().default(false),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
});

export const pageStatuses = ["draft", "published", "archived", "suspended"] as const;
export type PageStatus = (typeof pageStatuses)[number];

export const pages = sqliteTable(
  "pages",
  {
    id: integer("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    kind: text("kind", { enum: ["invitation", "card"] }).notNull(),
    occasion: text("occasion").notNull(),
    templateId: integer("template_id")
      .notNull()
      .references(() => templates.id),
    /** T-031: src/domain/page-formats.ts says which ones an occasion offers. */
    format: text("format", { enum: PAGE_FORMATS }).notNull().default("scroll"),
    planId: integer("plan_id")
      .notNull()
      .references(() => plans.id),
    status: text("status", { enum: pageStatuses }).notNull().default("draft"),
    title: text("title").notNull().default(""),
    senderName: text("sender_name").notNull().default(""),
    message: text("message").notNull().default(""),
    openingText: text("opening_text").notNull().default(""),
    closingText: text("closing_text").notNull().default(""),
    allowWishes: integer("allow_wishes", { mode: "boolean" }).notNull().default(true),
    locale: text("locale").notNull().default("id"),
    /** T-025: last day (YYYY-MM-DD) guests may answer, in the first event's zone; null = no deadline. */
    rsvpDeadline: text("rsvp_deadline"),
    askFoodNote: integer("ask_food_note", { mode: "boolean" }).notNull().default(false),
    /** T-030: what only this occasion asks for (src/domain/occasion-content.ts). */
    details: text("details", { mode: "json" }).$type<OccasionDetails>().notNull().default({}),
    /** T-032: parts the owner switched off; their content stays. */
    hiddenParts: text("hidden_parts", { mode: "json" }).$type<HideablePart[]>().notNull().default([]),
    /** T-040: how the gallery photos are arranged. */
    galleryLayout: text("gallery_layout", { enum: GALLERY_LAYOUTS }).notNull().default("grid"),
    /** T-075: the video on YouTube; null = none. */
    youtubeId: text("youtube_id"),
    /** T-080: the letters of the names and headings. */
    nameFont: text("name_font", { enum: NAME_FONT_CODES }).notNull().default("classic"),
    /** T-121: one of the theme's colors (src/domain/theme-tints.ts); empty = its own. */
    tint: text("tint").notNull().default(""),
    /** T-033: switched on by the owner, and billed. */
    extras: text("extras", { mode: "json" }).$type<Extra[]>().notNull().default([]),
    /** T-033: what the page may use without a paid order: rights from before, and what was free at the time. */
    grantedItems: text("granted_items", { mode: "json" }).$type<Items>().notNull().default({}),
    /** T-092, cards only: wall-clock time (YYYY-MM-DDTHH:mm) in this zone; null = opens at once. */
    opensAt: text("opens_at"),
    opensZone: text("opens_zone"),
    /** T-097, cards only: who gets the link by email when the card opens. */
    sendTo: text("send_to"),
    /** When that email was queued; a new time or address clears it. */
    mailedAt: text("mailed_at"),
    /** T-094, cards only: the address where others add their words; null = closed. */
    signToken: text("sign_token").unique(),
    /** T-111, cards only: salted SHA-256 of the answer that opens the card; null = no lock. */
    lockHash: text("lock_hash"),
    /** What the recipient is asked; null = just the PIN. */
    lockQuestion: text("lock_question"),
    /** T-098: the discount whose code the owner filled in. */
    discountId: integer("discount_id").references((): AnySQLiteColumn => discounts.id, { onDelete: "set null" }),
    musicTrackId: integer("music_track_id").references(() => musicTracks.id, { onDelete: "set null" }),
    suspendedReason: text("suspended_reason"),
    /** F-26: receptionist PIN, salted SHA-256; null = check-in desk closed. */
    checkinPinHash: text("checkin_pin_hash"),
    publishedAt: text("published_at"),
    expiresAt: text("expires_at"),
    archivedAt: text("archived_at"),
    /** BR-05: when recipients, RSVPs and wishes were deleted; null = still held. */
    guestDataPurgedAt: text("guest_data_purged_at"),
    lockVersion: integer("lock_version").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("pages_status_idx").on(t.status)],
);

export const pageMembers = sqliteTable(
  "page_members",
  {
    pageId: integer("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["owner", "collaborator", "receptionist"] }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.pageId, t.userId] }),
    uniqueIndex("page_members_one_owner").on(t.pageId).where(sql`role = 'owner'`),
    index("page_members_user_idx").on(t.userId),
  ],
);

/** T-119: a page under the domain of its owner. */
export const pageDomains = sqliteTable("page_domains", {
  pageId: integer("page_id")
    .primaryKey()
    .references(() => pages.id, { onDelete: "cascade" }),
  hostname: text("hostname").notNull().unique(),
  /** At Cloudflare, once it is paid for. */
  remoteId: text("remote_id"),
  state: text("state", { enum: DOMAIN_STATES }).notNull().default("waiting"),
  checkedAt: text("checked_at").notNull().default(""),
  createdAt: createdAt(),
});

/** T-114: someone asked to help with a page. Gone once they accept, or when it runs out. */
export const pageInvites = sqliteTable(
  "page_invites",
  {
    id: integer("id").primaryKey(),
    pageId: integer("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    /** In the link of the email: holding it is the permission. */
    token: text("token").notNull().unique(),
    invitedBy: text("invited_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    expiresAt: text("expires_at").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("page_invites_page_email").on(t.pageId, t.email)],
);

export const personRoles = ["groom", "bride", "celebrant", "child", "host", "sender", "partner", "graduate"] as const;

/** T-103: a card its owner drew. Kept apart from pages, whose rows are read in lists. */
export const pageDesigns = sqliteTable("page_designs", {
  pageId: integer("page_id")
    .primaryKey()
    .references(() => pages.id, { onDelete: "cascade" }),
  design: text("design", { mode: "json" }).$type<CardDesign>().notNull(),
  lockVersion: integer("lock_version").notNull().default(1),
  /** The drawing as a picture, for link previews. A copy of the card shares it until it is drawn again. */
  pictureKey: text("picture_key"),
  updatedAt: updatedAt(),
});

/** T-103: pictures a user uploaded for their designs, for use on any of their cards. */
export const designAssets = sqliteTable(
  "design_assets",
  {
    id: integer("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    storageKey: text("storage_key").notNull().unique(),
    mime: text("mime", { enum: ["image/jpeg", "image/png", "image/webp"] }).notNull(),
    bytes: integer("bytes").notNull(),
    /** As measured by the owner's browser; only used to warn them about blurry photos. */
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    createdAt: createdAt(),
    /** When it was last put on a card or taken off one; unused pictures go a month later. */
    lastUsedAt: text("last_used_at").notNull(),
  },
  (t) => [index("design_assets_user_idx").on(t.userId)],
);

/** T-113: videos uploaded for a page; the files lie in a bucket of their own. */
export const pageVideos = sqliteTable(
  "page_videos",
  {
    storageKey: text("storage_key").primaryKey(),
    pageId: integer("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    bytes: integer("bytes").notNull(),
    /** As measured by the owner's browser: a tall video gets a tall frame. */
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    /** On the page. false = still on its way, given up, or taken off and about to be deleted. */
    isReady: integer("is_ready", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("page_videos_page_idx").on(t.pageId), uniqueIndex("page_videos_one_ready").on(t.pageId).where(sql`is_ready = 1`)],
);

/** Which card shows which picture: guests may fetch a picture only through a page that is out. */
export const pageDesignAssets = sqliteTable(
  "page_design_assets",
  {
    pageId: integer("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    assetId: integer("asset_id")
      .notNull()
      .references(() => designAssets.id, { onDelete: "cascade" }),
    /** The first ones on the card are the first ones paid for. */
    addedAt: text("added_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.pageId, t.assetId] }), index("page_design_assets_asset_idx").on(t.assetId)],
);

export const pagePeople = sqliteTable("page_people", {
  id: integer("id").primaryKey(),
  pageId: integer("page_id")
    .notNull()
    .references(() => pages.id, { onDelete: "cascade" }),
  role: text("role", { enum: personRoles }).notNull(),
  fullName: text("full_name").notNull(),
  nickname: text("nickname"),
  parentsText: text("parents_text"),
  age: integer("age"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const pageEvents = sqliteTable("page_events", {
  id: integer("id").primaryKey(),
  pageId: integer("page_id")
    .notNull()
    .references(() => pages.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  startsAt: text("starts_at").notNull(),
  endsAt: text("ends_at"),
  /** IANA zone name, checked against src/domain/timezones.ts. */
  timezone: text("timezone").notNull(),
  venueName: text("venue_name").notNull(),
  address: text("address").notNull(),
  mapsUrl: text("maps_url"),
  /** T-079: the pin the owner placed; both or neither. */
  latitude: real("latitude"),
  longitude: real("longitude"),
  dressCode: text("dress_code"),
  note: text("note"),
  /** T-025: only recipients listed in recipient_events see this event. */
  isPrivate: integer("is_private", { mode: "boolean" }).notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const giftKinds = ["bank", "ewallet", "address", "link"] as const;

export const giftAccounts = sqliteTable("gift_accounts", {
  id: integer("id").primaryKey(),
  pageId: integer("page_id")
    .notNull()
    .references(() => pages.id, { onDelete: "cascade" }),
  kind: text("kind", { enum: giftKinds }).notNull(),
  provider: text("provider").notNull(),
  /** The https address when kind is "link". */
  accountNumber: text("account_number").notNull(),
  holderName: text("holder_name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

/** T-118: the numbers of a year in review, one screen each: "365" and "days together". */
export const pageNumbers = sqliteTable(
  "page_numbers",
  {
    id: integer("id").primaryKey(),
    pageId: integer("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    /** As the owner writes it, with their own unit: "1.204", "48 km". */
    value: text("value").notNull(),
    label: text("label").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("page_numbers_page_idx").on(t.pageId)],
);

export const pageStories = sqliteTable("page_stories", {
  id: integer("id").primaryKey(),
  pageId: integer("page_id")
    .notNull()
    .references(() => pages.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  happenedOn: text("happened_on"),
  body: text("body").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const recipients = sqliteTable(
  "recipients",
  {
    id: integer("id").primaryKey(),
    pageId: integer("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    phone: text("phone"),
    groupLabel: text("group_label"),
    code: text("code").notNull().unique(),
    paxQuota: integer("pax_quota"),
    sentAt: text("sent_at"),
    openedAt: text("opened_at"),
    checkedInAt: text("checked_in_at"),
    checkedInPax: integer("checked_in_pax"),
    createdAt: createdAt(),
  },
  (t) => [index("recipients_page_name_idx").on(t.pageId, t.name)],
);

/** T-025: which private events a recipient is invited to. */
export const recipientEvents = sqliteTable(
  "recipient_events",
  {
    recipientId: integer("recipient_id")
      .notNull()
      .references(() => recipients.id, { onDelete: "cascade" }),
    eventId: integer("event_id")
      .notNull()
      .references(() => pageEvents.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.recipientId, t.eventId] }), index("recipient_events_event_idx").on(t.eventId)],
);

export const attendances = ["yes", "no", "maybe"] as const;

export const rsvps = sqliteTable(
  "rsvps",
  {
    id: integer("id").primaryKey(),
    pageId: integer("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    recipientId: integer("recipient_id").references(() => recipients.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    attendance: text("attendance", { enum: attendances }).notNull(),
    pax: integer("pax").notNull(),
    /** Dietary needs can reveal health data: shown to page members only, deleted with the RSVP. */
    foodNote: text("food_note"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("rsvps_one_per_recipient")
      .on(t.recipientId)
      .where(sql`recipient_id IS NOT NULL`),
    index("rsvps_page_idx").on(t.pageId),
  ],
);

export const wishes = sqliteTable(
  "wishes",
  {
    id: integer("id").primaryKey(),
    pageId: integer("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    recipientId: integer("recipient_id").references(() => recipients.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    message: text("message").notNull(),
    /** T-076: src/domain/stickers.ts. */
    sticker: text("sticker", { enum: STICKER_NAMES }),
    /** T-094: a note is printed on a card that several people sign; a wish is an answer to the page. */
    kind: text("kind", { enum: ["wish", "note"] }).notNull().default("wish"),
    isHidden: integer("is_hidden", { mode: "boolean" }).notNull().default(false),
    ipHash: text("ip_hash").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("wishes_page_created_idx").on(t.pageId, t.createdAt),
    index("wishes_ip_created_idx").on(t.ipHash, t.createdAt),
  ],
);

/** T-093: a recording of the sender, or of a guest beside their words. */
export const voices = sqliteTable(
  "voices",
  {
    id: integer("id").primaryKey(),
    pageId: integer("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    /** null = the sender's own. */
    wishId: integer("wish_id")
      .unique()
      .references(() => wishes.id, { onDelete: "cascade" }),
    storageKey: text("storage_key").notNull().unique(),
    mime: text("mime", { enum: VOICE_MIMES }).notNull(),
    bytes: integer("bytes").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("voices_one_of_sender").on(t.pageId).where(sql`wish_id IS NULL`), index("voices_page_idx").on(t.pageId)],
);

/** T-095: photos from guests. Only the owner sees one until they let it in. */
export const guestPhotos = sqliteTable(
  "guest_photos",
  {
    id: integer("id").primaryKey(),
    pageId: integer("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    name: text("name").notNull().default(""),
    storageKey: text("storage_key").notNull().unique(),
    mime: text("mime", { enum: ["image/jpeg", "image/png", "image/webp"] }).notNull(),
    bytes: integer("bytes").notNull(),
    isShown: integer("is_shown", { mode: "boolean" }).notNull().default(false),
    ipHash: text("ip_hash").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("guest_photos_page_idx").on(t.pageId), index("guest_photos_ip_created_idx").on(t.ipHash, t.createdAt)],
);

export const authAttempts = sqliteTable(
  "auth_attempts",
  {
    id: integer("id").primaryKey(),
    scope: text("scope", { enum: ["login_email", "login_ip", "register_ip", "reset_email", "reset_ip", "verify_user", "checkin_pin", "checkin_page", "card_lock", "card_lock_page", "discount_user", "invite_user", "stock_user", "domain_user"] }).notNull(),
    keyHash: text("key_hash").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("auth_attempts_scope_key_created_idx").on(t.scope, t.keyHash, t.createdAt)],
);

export const musicTracks = sqliteTable("music_tracks", {
  id: integer("id").primaryKey(),
  title: text("title").notNull(),
  artist: text("artist").notNull(),
  license: text("license").notNull(),
  storageKey: text("storage_key").notNull().unique(),
  bytes: integer("bytes").notNull(),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  /** T-120: a song the owner uploaded, for this page alone; null = the library. */
  pageId: integer("page_id").references((): AnySQLiteColumn => pages.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
}, (t) => [index("music_tracks_page_idx").on(t.pageId)]);

export const mediaKinds = ["cover", "person", "gallery"] as const;
export type MediaKind = (typeof mediaKinds)[number];

export const media = sqliteTable(
  "media",
  {
    id: integer("id").primaryKey(),
    pageId: integer("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: mediaKinds }).notNull(),
    personId: integer("person_id").references(() => pagePeople.id, { onDelete: "cascade" }),
    storageKey: text("storage_key").notNull().unique(),
    mime: text("mime", { enum: ["image/jpeg", "image/png", "image/webp"] }).notNull(),
    bytes: integer("bytes").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("media_page_idx").on(t.pageId)],
);

export const orderStatuses = ["pending", "paid", "expired", "failed", "refunded"] as const;
export type OrderStatus = (typeof orderStatuses)[number];

// Orders outlive their page and account: they are kept 10 years for tax records (DATABASE.md §8).
export const orders = sqliteTable(
  "orders",
  {
    id: integer("id").primaryKey(),
    publicId: text("public_id").notNull().unique(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    pageId: integer("page_id").references(() => pages.id, { onDelete: "set null" }),
    planId: integer("plan_id")
      .notNull()
      .references(() => plans.id),
    /** T-033: the bill as it was sold; empty for an order that bought a plan. */
    items: text("items", { mode: "json" }).$type<BillLine[]>().notNull().default([]),
    /** Numbers receipts in the order payments arrive; null until paid. */
    invoiceNumber: integer("invoice_number").unique(),
    /** In the smallest unit of `currency` (src/domain/money.ts). */
    amount: integer("amount").notNull(),
    totalAmount: integer("total_amount").notNull(),
    currency: text("currency", { enum: CURRENCIES }).notNull().default("IDR"),
    status: text("status", { enum: orderStatuses }).notNull().default("pending"),
    provider: text("provider", { enum: ["nyecan", "polar"] }).notNull(),
    providerRef: text("provider_ref").notNull().unique(),
    checkoutUrl: text("checkout_url").notNull(),
    /** T-087: the QRIS code itself, for our own payment screen; null for cards and older orders. */
    qris: text("qris"),
    /** T-098: the discount in `items`. */
    discountId: integer("discount_id").references((): AnySQLiteColumn => discounts.id, { onDelete: "set null" }),
    /** T-115: whose code brought this buyer, also when a larger sale set the price. */
    partnerDiscountId: integer("partner_discount_id").references((): AnySQLiteColumn => discounts.id, { onDelete: "set null" }),
    /** Fixed when the order is made, in its own currency; owed once it is paid. */
    commission: integer("commission").notNull().default(0),
    paidAt: text("paid_at"),
    expiresAt: text("expires_at").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("orders_page_idx").on(t.pageId, t.createdAt)],
);

/** T-055: emails to owners waiting to be sent, and what became of them. The address and the text are looked up when sending, not kept here. */
/** T-089: what a customer allowed us to write to them about. No row, or an empty day, means no. */
export const contacts = sqliteTable("contacts", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  /** In the link that stops the emails, so it works without signing in. */
  stopToken: text("stop_token").notNull().unique(),
  /** When they agreed to tips, offers and reminders by email. */
  newsSince: text("news_since"),
  /** Digits for wa.me; only kept while they agree to be contacted there. */
  whatsapp: text("whatsapp"),
  whatsappSince: text("whatsapp_since"),
  /** "MM-DD"; the year is never asked. */
  birthday: text("birthday"),
  updatedAt: updatedAt(),
});

export const emails = sqliteTable(
  "emails",
  {
    id: integer("id").primaryKey(),
    kind: text("kind", { enum: ["payment", "published", "password", "guest_data", "draft", "again", "birthday", "card", "invite", "plan_payment"] }).notNull(),
    /** One email per thing that happened, however often it is reported. */
    dedupeKey: text("dedupe_key").notNull().unique(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    pageId: integer("page_id").references(() => pages.id, { onDelete: "cascade" }),
    orderId: integer("order_id").references(() => orders.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["pending", "sent", "skipped", "failed"] }).notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    nextAttemptAt: text("next_attempt_at").notNull(),
    settledAt: text("settled_at"),
    createdAt: createdAt(),
  },
  (t) => [index("emails_due_idx").on(t.status, t.nextAttemptAt)],
);

export const paymentEvents = sqliteTable("payment_events", {
  id: integer("id").primaryKey(),
  orderId: integer("order_id").references(() => orders.id, { onDelete: "set null" }),
  providerEventId: text("provider_event_id").notNull().unique(),
  eventType: text("event_type").notNull(),
  outcome: text("outcome", { enum: ["fulfilled", "ignored", "mismatch"] }).notNull(),
  payloadJson: text("payload_json").notNull(),
  receivedAt: text("received_at").notNull(),
});

export const auditActions = ["page.suspend", "page.restore", "user.role", "order.reconcile", "order.export", "contact.export", "music.add", "music.toggle", "plan.update", "price.update", "template.create", "template.update", "template.delete", "discount.create", "discount.update", "discount.delete", "review.show", "review.hide", "expense.create", "expense.update", "expense.delete", "finance.export"] as const;
export type AuditAction = (typeof auditActions)[number];
export const auditEntityTypes = ["page", "user", "order", "music", "plan", "price", "template", "discount", "review", "expense"] as const;
export type AuditEntityType = (typeof auditEntityTypes)[number];

// Append-only: SQLite triggers in 0008_admin reject UPDATE and DELETE (DATABASE.md §6).
export const auditLogs = sqliteTable(
  "audit_logs",
  {
    id: integer("id").primaryKey(),
    // No foreign key: deleting a user must not rewrite (and so be blocked by) the append-only log.
    actorUserId: text("actor_user_id"),
    action: text("action", { enum: auditActions }).notNull(),
    entityType: text("entity_type", { enum: auditEntityTypes }).notNull(),
    entityId: text("entity_id").notNull(),
    metaJson: text("meta_json").notNull().default("{}"),
    createdAt: createdAt(),
  },
  (t) => [index("audit_logs_created_idx").on(t.createdAt)],
);

/** T-098: a percentage off every bill, for whoever has the code, or for everyone when it is public. */
export const discounts = sqliteTable("discounts", {
  id: integer("id").primaryKey(),
  code: text("code").notNull().unique(),
  percent: integer("percent").notNull(),
  /** YYYY-MM-DD; when these days begin and end is in domain/discounts.ts. */
  firstDay: text("first_day").notNull(),
  lastDay: text("last_day").notNull(),
  /** Paid orders after which it stops; null = no limit. */
  maxUses: integer("max_uses"),
  isPublic: integer("is_public", { mode: "boolean" }).notNull().default(false),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  /** T-115: the wedding organiser or vendor who hands out this code; null = a code of our own. */
  partner: text("partner"),
  /** Their share of what is paid with it. */
  commissionPercent: integer("commission_percent").notNull().default(0),
  createdAt: createdAt(),
});

/** T-099: what a customer says about us, one each. On the site only once an admin has read it. */
export const reviews = sqliteTable("reviews", {
  id: integer("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  /** As they want to be named, which need not be the name of the account. */
  name: text("name").notNull(),
  text: text("text").notNull(),
  locale: text("locale").notNull(),
  occasion: text("occasion").notNull(),
  isShown: integer("is_shown", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** T-105: how often something was counted on one Jakarta day. Only totals: nothing here points at a person. */
export const trafficDays = sqliteTable(
  "traffic_days",
  {
    day: text("day").notNull(),
    kind: text("kind", { enum: TRAFFIC_KINDS }).notNull(),
    /** The page, source, country, device or bot; empty for a total. */
    name: text("name").notNull().default(""),
    count: integer("count").notNull(),
  },
  (t) => [primaryKey({ columns: [t.day, t.kind, t.name] })],
);

/** T-107: the same counts per Jakarta hour ("2026-12-26 13"), for the last 24 hours; the daily job deletes older ones. */
export const trafficHours = sqliteTable(
  "traffic_hours",
  {
    hour: text("hour").notNull(),
    kind: text("kind", { enum: TRAFFIC_KINDS }).notNull(),
    name: text("name").notNull().default(""),
    count: integer("count").notNull(),
  },
  (t) => [primaryKey({ columns: [t.hour, t.kind, t.name] })],
);

/** T-105: tells a new visitor from a returning one for the rest of that day; the daily job deletes it after that. */
export const trafficVisitors = sqliteTable("traffic_visitors", { day: text("day").notNull(), hash: text("hash").notNull() }, (t) => [primaryKey({ columns: [t.day, t.hash] })]);

/** T-106: what the business spent, typed in by a super admin. Money given back to a customer is one of the categories. */
export const expenses = sqliteTable(
  "expenses",
  {
    id: integer("id").primaryKey(),
    /** YYYY-MM-DD in Jakarta. */
    day: text("day").notNull(),
    category: text("category", { enum: EXPENSE_CATEGORIES }).notNull(),
    note: text("note").notNull().default(""),
    /** In the smallest unit of `currency`, like `orders.amount`. */
    amount: integer("amount").notNull(),
    currency: text("currency", { enum: CURRENCIES }).notNull(),
    /** T-115: a commission that was paid out, and for which code. */
    partnerDiscountId: integer("partner_discount_id").references((): AnySQLiteColumn => discounts.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("expenses_day_idx").on(t.day)],
);

/** T-122: a wedding plan. It stands on its own and may point at an invitation, whose answers it then counts. */
export const planners = sqliteTable(
  "planners",
  {
    id: integer("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    /** YYYY-MM-DD, or empty while the date is open. */
    eventOn: text("event_on").notNull().default(""),
    /** ISO 4217; amounts are whole units of it. */
    currency: text("currency").notNull(),
    budget: integer("budget").notNull().default(0),
    pageId: integer("page_id").references(() => pages.id, { onDelete: "set null" }),
    /** Whether payments that come up are announced by email. */
    remind: integer("remind", { mode: "boolean" }).notNull().default(true),
    /** In the link that lets someone join; null = nobody can. */
    joinToken: text("join_token").unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("planners_owner_idx").on(t.ownerId), index("planners_page_idx").on(t.pageId)],
);

/** Someone who helps: ticks off tasks, and sees amounts only when the owner says so. */
export const plannerHelpers = sqliteTable(
  "planner_helpers",
  {
    plannerId: integer("planner_id")
      .notNull()
      .references(() => planners.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    seesMoney: integer("sees_money", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.plannerId, t.userId] }), index("planner_helpers_user_idx").on(t.userId)],
);

export const plannerTasks = sqliteTable(
  "planner_tasks",
  {
    id: integer("id").primaryKey(),
    plannerId: integer("planner_id")
      .notNull()
      .references(() => planners.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    note: text("note").notNull().default(""),
    dueOn: text("due_on").notNull().default(""),
    /** The day it was ticked off; empty = still to do. */
    doneOn: text("done_on").notNull().default(""),
    /** From our list, so that a custom is not added twice; empty for their own. */
    source: text("source").notNull().default(""),
  },
  (t) => [index("planner_tasks_planner_idx").on(t.plannerId)],
);

export const plannerEnvelopes = sqliteTable(
  "planner_envelopes",
  {
    plannerId: integer("planner_id")
      .notNull()
      .references(() => planners.id, { onDelete: "cascade" }),
    category: text("category", { enum: PLAN_CATEGORIES }).notNull(),
    amount: integer("amount").notNull(),
  },
  (t) => [primaryKey({ columns: [t.plannerId, t.category] })],
);

export const plannerVendors = sqliteTable(
  "planner_vendors",
  {
    id: integer("id").primaryKey(),
    plannerId: integer("planner_id")
      .notNull()
      .references(() => planners.id, { onDelete: "cascade" }),
    category: text("category", { enum: PLAN_CATEGORIES }).notNull(),
    name: text("name").notNull(),
    phone: text("phone").notNull().default(""),
    state: text("state", { enum: VENDOR_STATES }).notNull().default("candidate"),
    price: integer("price").notNull().default(0),
    note: text("note").notNull().default(""),
  },
  (t) => [index("planner_vendors_planner_idx").on(t.plannerId)],
);

export const plannerPayments = sqliteTable(
  "planner_payments",
  {
    id: integer("id").primaryKey(),
    plannerId: integer("planner_id")
      .notNull()
      .references(() => planners.id, { onDelete: "cascade" }),
    vendorId: integer("vendor_id")
      .notNull()
      .references(() => plannerVendors.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    amount: integer("amount").notNull(),
    dueOn: text("due_on").notNull().default(""),
    paidOn: text("paid_on").notNull().default(""),
  },
  (t) => [index("planner_payments_planner_idx").on(t.plannerId), index("planner_payments_due_idx").on(t.dueOn)],
);
