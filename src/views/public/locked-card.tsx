import { MAX_LOCK_ANSWER } from "../../domain/card-lock";
import { occasionSpec } from "../../domain/occasions";
import type { PageTheme } from "../../domain/themes";
import { brand } from "../../config/brand";
import { DEFAULT_LOCALE, isLocale } from "../../i18n/locales";
import { publicFlash, publicMessages } from "../../i18n/public-messages";
import type { PageRow } from "../../modules/pages/pages.repository";
import { Document } from "../layout";
import { SCENE_LOOKS, SceneHangings, SceneStage } from "../scenes";
import { SceneMotion } from "../scenes/motion";
import { Flash } from "../ui";

type Props = { page: PageRow; theme: PageTheme; recipientName: string | null; recipientCode: string | null; flash: string | undefined };

/** T-111: the theme, a greeting and the question. The title and the words of the card stay behind the lock. */
export function LockedCardView({ page, theme, recipientName, recipientCode, flash }: Props) {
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
            <form method="post" action={`/u/${page.slug}/unlock`} data-lock class="flex w-full max-w-sm flex-col gap-3 rounded-box bg-base-100 p-5 text-start text-base-content shadow-lg">
              <Flash code={flash} text={publicFlash(m, flash)} />
              {recipientCode && <input type="hidden" name="to" value={recipientCode} />}
              <label class="flex flex-col gap-2">
                <span class="font-semibold [overflow-wrap:anywhere]">{page.lockQuestion ?? m.lockPin}</span>
                <input name="answer" required maxlength={MAX_LOCK_ANSWER} autocomplete="off" autocapitalize="off" spellcheck={false} class="input h-12 w-full text-base" />
              </label>
              <button type="submit" class="btn h-12 btn-primary">
                {m.openCard}
              </button>
            </form>
          </div>
          <SceneStage theme={theme} occasion={page.occasion} class="shrink-0 [--scene-height:clamp(12rem,30svh,24rem)]" />
          <SceneMotion theme={theme} occasion={page.occasion} />
        </div>
      </main>
    </Document>
  );
}
