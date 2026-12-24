import type { PageTheme } from "../../domain/themes";
import { textDirection, type Locale } from "../../i18n/locales";
import { publicMessages } from "../../i18n/public-messages";
import { siteMessages, type SiteMessages } from "../../i18n/site-messages";

type OccasionKey = keyof SiteMessages["occasions"];
type Sample = { occasion: OccasionKey; theme: PageTheme; locale: Locale; host: string };

const SAMPLE_DATE = new Date(Date.UTC(2027, 5, 12, 10));

/** One sample per culture so visitors see their own language and customs before signing up. */
const WALL: readonly Sample[] = [
  { occasion: "wedding", theme: "wedding", locale: "id", host: "Budi & Ani" },
  { occasion: "birthday", theme: "blush", locale: "en", host: "Lily" },
  { occasion: "eid_fitr", theme: "eid", locale: "ms", host: "Keluarga Aminah" },
  { occasion: "lunar_new_year", theme: "festive", locale: "zh", host: "陈家" },
  { occasion: "anniversary", theme: "midnight", locale: "fr", host: "Camille & Hugo" },
  { occasion: "graduation", theme: "garden", locale: "ja", host: "佐藤 さくら" },
];

const longDate = (locale: Locale) => new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(SAMPLE_DATE);

function Greeting({ locale, guest, cycle }: { locale: Locale; guest: string; cycle?: readonly string[] }) {
  const m = publicMessages(locale);
  return (
    <div class="flex min-w-0 flex-col gap-1">
      {m.greetingFormal && <p class="text-sm opacity-70">{m.greetingFormal}</p>}
      <p class="text-lg font-semibold [overflow-wrap:anywhere]">
        <span data-guest-name data-names={cycle ? JSON.stringify(cycle) : undefined} class="inline-block">
          {guest}
        </span>
        {m.nameSuffixFormal && <span class="text-base font-normal opacity-70"> {m.nameSuffixFormal}</span>}
      </p>
    </div>
  );
}

/** The hero's product shot: a real-looking invitation whose guest name changes, showing what "personal link" means. */
export function PhoneMock({ locale, m }: { locale: Locale; m: SiteMessages }) {
  const guests = m.sampleGuests;
  return (
    <div data-phone aria-hidden="true" class="w-full max-w-[19rem] shrink-0 justify-self-center rounded-[2.75rem] bg-neutral-content/10 p-2.5 shadow-2xl ring-1 ring-neutral-content/20">
      <div data-theme="wedding" lang={locale} dir={textDirection(locale)} class="flex min-h-[32rem] flex-col items-center justify-between gap-8 rounded-[2.25rem] bg-base-100 px-6 py-10 text-center text-base-content">
        <p class="text-sm tracking-wide opacity-70">{m.occasions.wedding}</p>
        <div class="flex flex-col items-center gap-3">
          <p class="font-display text-4xl font-semibold text-balance text-primary">Budi &amp; Ani</p>
          <p class="text-sm opacity-70">{longDate(locale)}</p>
        </div>
        <div class="flex w-full flex-col items-center gap-4 rounded-box bg-base-200 px-4 py-5">
          <Greeting locale={locale} guest={guests[0] ?? ""} cycle={guests} />
          <span class="btn btn-primary btn-sm pointer-events-none min-h-10 px-5">RSVP</span>
        </div>
      </div>
    </div>
  );
}

/** Six invitations in six languages and themes, rendered with the same catalogs the public pages use. */
export function InvitationWall() {
  return (
    <ul data-wall class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,19rem),1fr))] gap-4">
      {WALL.map((sample) => {
        const site = siteMessages(sample.locale);
        return (
          <li
            data-theme={sample.theme}
            lang={sample.locale}
            dir={textDirection(sample.locale)}
            class="flex min-h-64 min-w-0 flex-col justify-between gap-6 rounded-box bg-base-100 p-6 text-base-content"
          >
            <p class="text-sm opacity-70">{site.occasions[sample.occasion]}</p>
            <p class="font-display text-3xl font-semibold text-balance text-primary [overflow-wrap:anywhere]">{sample.host}</p>
            <div class="flex flex-col gap-3">
              <Greeting locale={sample.locale} guest={site.sampleGuests[1] ?? ""} />
              <p class="text-sm opacity-70">{longDate(sample.locale)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
