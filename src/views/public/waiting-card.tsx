import { formatMoment } from "../../domain/datetime";
import { occasionSpec } from "../../domain/occasions";
import type { PageTheme } from "../../domain/themes";
import { DEFAULT_TIMEZONE } from "../../domain/timezones";
import { brand } from "../../config/brand";
import { DEFAULT_LOCALE, isLocale } from "../../i18n/locales";
import { publicMessages } from "../../i18n/public-messages";
import type { PageRow } from "../../modules/pages/pages.repository";
import { Document } from "../layout";
import { SCENE_LOOKS, SceneHangings, SceneStage } from "../scenes";
import { SceneMotion } from "../scenes/motion";
import { Countdown } from "../ui";

type Props = { page: PageRow; theme: PageTheme; recipientName: string | null; opens: string };

/** T-092: the theme, a greeting and the time left. The title and the words of the card stay a surprise. */
export function WaitingCardView({ page, theme, recipientName, opens }: Props) {
  const locale = isLocale(page.locale) ? page.locale : DEFAULT_LOCALE;
  const m = publicMessages(locale);
  const { cover, title } = SCENE_LOOKS[theme];
  const formal = occasionSpec(page.occasion)?.register === "formal";
  return (
    <Document title={`${m.waiting} · ${brand.name}`} theme={theme} tint={page.tint} lang={locale} noindex>
      <main class="overflow-x-clip bg-base-100" data-body={theme} data-occasion={page.occasion} data-name-font={page.nameFont}>
        <div class={`relative flex min-h-svh flex-col overflow-hidden ${cover}`}>
          <SceneHangings theme={theme} />
          <div data-cover class="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-5 px-6 pt-28 pb-6 text-center">
            {recipientName && (
              <p class="text-xl font-semibold [overflow-wrap:anywhere]">
                <span class="block text-sm font-normal opacity-80">{formal ? m.greetingFormal : m.greetingCasual}</span>
                {recipientName}
              </p>
            )}
            <h1 class={`font-card text-4xl leading-tight text-balance sm:text-5xl ${title}`}>{m.waiting}</h1>
            {page.senderName && <p class="opacity-80 [overflow-wrap:anywhere]">{m.from(page.senderName)}</p>}
            <Countdown target={opens} labels={{ title: m.countdown, days: m.days, hours: m.hours, minutes: m.minutes, seconds: m.seconds }} opensPage />
            {page.opensAt && <p>{m.opensOn(formatMoment(page.opensAt, page.opensZone ?? DEFAULT_TIMEZONE, locale))}</p>}
          </div>
          <SceneStage theme={theme} occasion={page.occasion} class="shrink-0 [--scene-height:clamp(14rem,38svh,28rem)]" />
          <SceneMotion theme={theme} occasion={page.occasion} />
        </div>
      </main>
    </Document>
  );
}
