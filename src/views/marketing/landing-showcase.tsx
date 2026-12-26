import type { Child } from "hono/jsx";
import { guestPath } from "../../domain/guest-link";
import { OCCASIONS, type PageKind } from "../../domain/occasions";
import { demoPath } from "../../domain/demo-path";
import { textDirection, type Locale } from "../../i18n/locales";
import { publicMessages } from "../../i18n/public-messages";
import { siteMessages, type SiteMessages } from "../../i18n/site-messages";
import type { TemplateChoice } from "../../modules/pages/template.repository";
import { type PageTheme, scenePicture, themeSpec } from "../../domain/themes";
import { assetUrl } from "../../lib/assets";
import { sitePath } from "../../lib/languages";
import { SCENE_LOOKS } from "../scenes";
import { CardMotion } from "../scenes/motion";
import { OCCASION_LOOKS, OccasionArt, type OccasionKey } from "./motifs";

type Sample = { occasion: OccasionKey; locale: Locale; host: string; tilt: string };

const SAMPLE_DATE = new Date(Date.UTC(2027, 5, 12, 10));
const SAMPLE_SLUG = "budi-ani";
const SAMPLE_CODES = ["K7P2Q9XA", "M4T8W3HC", "R6N9J2VE"];

/** Cards on both sides of the hero card, outermost first; each speaks another language. */
const LEFT: readonly Sample[] = [
  { occasion: "graduation", locale: "ja", host: "佐藤 さくら", tilt: "hidden lg:block -me-10 translate-y-28 -rotate-14" },
  { occasion: "lunar_new_year", locale: "zh", host: "陈家", tilt: "-me-10 translate-y-12 -rotate-7" },
];
const RIGHT: readonly Sample[] = [
  { occasion: "eid_fitr", locale: "ms", host: "Keluarga Aminah", tilt: "-ms-10 translate-y-12 rotate-7" },
  { occasion: "birthday", locale: "en", host: "Lily", tilt: "hidden lg:block -ms-10 translate-y-28 rotate-14" },
];

const longDate = (locale: Locale) => new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(SAMPLE_DATE);

function Greeting({ locale, guest, cycle }: { locale: Locale; guest: string; cycle?: readonly string[] }) {
  const m = publicMessages(locale);
  return (
    <div>
      {m.greetingFormal && <p class="text-sm opacity-75">{m.greetingFormal}</p>}
      <p class="text-lg font-semibold [overflow-wrap:anywhere]">
        <span data-guest-name={cycle ? "" : undefined} data-names={cycle ? JSON.stringify(cycle) : undefined} class="inline-block">
          {guest}
        </span>
        {m.nameSuffixFormal && <span class="text-base font-normal"> {m.nameSuffixFormal}</span>}
      </p>
    </div>
  );
}

type CardProps = { occasion: OccasionKey; locale: Locale; host: string; class: string; children: Child; main?: boolean };

function InvitationCard({ occasion, locale, host, class: extra, children, main = false }: CardProps) {
  return (
    <div
      data-theme={OCCASION_LOOKS[occasion].theme}
      data-card
      data-lively
      data-phone={main ? "" : undefined}
      lang={locale}
      dir={textDirection(locale)}
      class={`shrink-0 overflow-hidden rounded-2xl bg-base-100 text-center text-base-content shadow-xl ${extra}`}
    >
      <OccasionArt occasion={occasion} />
      <div class={`flex flex-col items-center px-5 ${main ? "gap-5 py-7" : "gap-3 pt-5 pb-24"}`}>
        <div class="flex flex-col gap-1">
          <p class="text-sm opacity-75">{siteMessages(locale).occasions[occasion]}</p>
          <p class={`font-card text-balance text-primary [overflow-wrap:anywhere] ${main ? "text-5xl" : "text-3xl"}`}>{host}</p>
          <p class="text-sm opacity-75">{longDate(locale)}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

function SideCard({ occasion, locale, host, tilt }: Sample) {
  return (
    <InvitationCard occasion={occasion} locale={locale} host={host} class={`w-60 ${tilt}`}>
      <Greeting locale={locale} guest={siteMessages(locale).sampleGuests[1] ?? ""} />
    </InvitationCard>
  );
}

/** Five invitations held like a hand of cards; the front one greets a new guest every few seconds. */
export function CardFan({ locale, m }: { locale: Locale; m: SiteMessages }) {
  return (
    <div data-fan aria-hidden="true" dir="ltr" class="flex items-start justify-center">
      {LEFT.map((sample) => <SideCard {...sample} />)}
      <InvitationCard main occasion="wedding" locale={locale} host="Budi & Ani" class="relative z-10 w-76">
        <Greeting locale={locale} guest={m.sampleGuests[0] ?? ""} cycle={m.sampleGuests} />
        <span class="btn btn-primary pointer-events-none px-8">RSVP</span>
      </InvitationCard>
      {RIGHT.map((sample) => <SideCard {...sample} />)}
    </div>
  );
}

const isOccasionKey = (key: string): key is OccasionKey => Object.hasOwn(OCCASION_LOOKS, key);
const occasionsOf = (kind: PageKind) => Object.keys(OCCASIONS).filter(isOccasionKey).filter((key) => OCCASIONS[key]?.kind === kind);

/** The theme each occasion shows itself in when its card plays; each theme has its own movement, so neighbours differ. */
const DEMO_THEMES: Record<OccasionKey, PageTheme> = {
  wedding: "roses",
  birthday: "party",
  aqiqah: "arab",
  khitanan: "melayu",
  syukuran: "jawa",
  graduation: "campus",
  gathering: "bali",
  anniversary: "france",
  engagement: "india",
  baby_shower: "japan",
  housewarming: "portugal",
  eid_fitr: "arab",
  christmas: "alpine",
  lunar_new_year: "china",
  new_year: "fireworks",
  thank_you: "korea",
  congratulations: "campus",
  birthday_card: "party",
  valentine: "roses",
  mothers_day: "france",
};

/** Every occasion Wrenletters supports. */
export function OccasionGallery({ m, locale }: { m: SiteMessages; locale: Locale }) {
  const groups = [["invitation", m.invitations], ["card", m.cards]] as const;
  return (
    <div class="flex flex-col gap-12">
      {groups.map(([kind, label]) => (
        <div class="flex flex-col gap-5">
          <h3 class="text-xl font-semibold">{label}</h3>
          <ul class="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
            {occasionsOf(kind).map((key) => (
              <li>
                <a href={sitePath(`/catalog/${key}`, locale)} data-lively data-demo={demoPath(key, DEMO_THEMES[key])} class="flex min-w-0 flex-col gap-2.5 underline-offset-4 hover:underline">
                  <div data-demo-box data-theme={OCCASION_LOOKS[key].theme} class="relative overflow-hidden rounded-2xl">
                    <OccasionArt occasion={key} />
                  </div>
                  <span class="font-medium">{m.occasions[key]}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Covers of the country templates, each leading to its demo. Still pictures: drawn into the page they made it over 2 MB. */
export function SceneGallery({ templates, locale }: { templates: readonly TemplateChoice[]; locale: Locale }) {
  const countries = new Intl.DisplayNames([locale], { type: "region" });
  return (
    <ul class="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
      {templates.map(({ code, theme }) => {
        const { country, depth } = themeSpec(theme);
        if (!country) return null;
        return (
          <li>
            <a href={sitePath(`/catalog/wedding/${code}`, locale)} data-lively data-demo={demoPath("wedding", theme)} class="flex min-w-0 flex-col gap-2.5 underline-offset-4 hover:underline">
              <div data-demo-box data-theme={theme} class={`relative flex aspect-4/5 items-end overflow-hidden rounded-2xl ${SCENE_LOOKS[theme].cover}`}>
                <img src={assetUrl(`/assets/scenes/${scenePicture(theme, "wedding")}.svg`)} alt="" loading="lazy" width="520" height="650" class="lively-picture size-full object-cover" />
                <CardMotion theme={theme} />
              </div>
              <span class="flex items-center justify-between gap-2 font-medium">
                {countries.of(country)}
                <span class="rounded-full bg-base-200 px-2.5 py-0.5 text-sm">{depth.toUpperCase()}</span>
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

const panel = "flex min-h-66 flex-col justify-center gap-2.5 rounded-2xl bg-base-200 p-5";

function PickMoment({ m }: { m: SiteMessages }) {
  const shown: OccasionKey[] = ["wedding", "birthday", "eid_fitr", "graduation", "christmas", "thank_you"];
  return (
    <div class={`${panel} content-center`}>
      <div class="flex flex-wrap justify-center gap-2">
        {shown.map((key, index) => (
          <span class={`mini-pick rounded-full px-4 py-2 text-sm font-medium ${index > 0 ? `mini-${index}` : ""} ${index === 0 ? "bg-primary text-primary-content" : "bg-base-100"}`}>{m.occasions[key]}</span>
        ))}
      </div>
    </div>
  );
}

function PersonalLinks({ m }: { m: SiteMessages }) {
  return (
    <div class={panel}>
      {SAMPLE_CODES.map((code, index) => (
        <div class={`mini-arrive min-w-0 rounded-xl bg-base-100 px-4 py-2.5 ${index > 0 ? `mini-${index}` : ""}`}>
          <p class="font-semibold">{m.sampleGuests[index]}</p>
          <p dir="ltr" class="truncate text-sm text-primary rtl:text-right">{decodeURI(guestPath(SAMPLE_SLUG, m.sampleGuests[index] ?? "", code))}</p>
        </div>
      ))}
    </div>
  );
}

function Replies({ locale, m }: { locale: Locale; m: SiteMessages }) {
  const p = publicMessages(locale);
  const replies = [[p.attending, "bg-accent text-accent-content"], [p.unsure, "bg-secondary text-secondary-content"], [p.attending, "bg-accent text-accent-content"]];
  return (
    <div class={panel}>
      {replies.map(([label, tone], index) => (
        <div class="flex min-w-0 items-center justify-between gap-3 rounded-xl bg-base-100 px-4 py-3">
          <span class="min-w-0 truncate font-semibold">{m.sampleGuests[index]}</span>
          <span class={`mini-pop shrink-0 rounded-full px-3 py-1 text-sm font-medium ${index > 0 ? `mini-${index}` : ""} ${tone}`}>{label}</span>
        </div>
      ))}
    </div>
  );
}

/** Each step next to a small piece of the screen it describes. */
export function Steps({ locale, m }: { locale: Locale; m: SiteMessages }) {
  const demos = [<PickMoment m={m} />, <PersonalLinks m={m} />, <Replies locale={locale} m={m} />];
  return (
    <ol class="grid gap-10 md:grid-cols-3 md:gap-6">
      {m.steps.map(([title, text], index) => (
        <li class="flex min-w-0 flex-col gap-5">
          <div data-mini aria-hidden="true">{demos[index]}</div>
          <div class="flex flex-col gap-1.5">
            <h3 class="text-xl font-semibold">
              {index + 1}. {title}
            </h3>
            <p class="leading-relaxed opacity-80">{text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
