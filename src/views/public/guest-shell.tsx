import type { Child } from "hono/jsx";
import type { PageTheme } from "../../domain/themes";
import { DEFAULT_LOCALE, isLocale } from "../../i18n/locales";
import { publicFlash, publicMessages, type PublicMessages } from "../../i18n/public-messages";
import type { PageRow } from "../../modules/pages/pages.repository";
import { Document } from "../layout";
import { SCENE_LOOKS, SceneStage } from "../scenes";
import { SceneMotion } from "../scenes/motion";
import { Flash } from "../ui";
import { ThemeContext } from "./blocks";

type Props = { page: PageRow; theme: PageTheme; heading: (m: PublicMessages) => string; flash: string | undefined; scripts?: string[]; children: (m: PublicMessages) => Child };

/** A page beside the invitation or card where guests add something of their own, in the same look. */
export function GuestShell({ page, theme, heading, flash, scripts = [], children }: Props) {
  const locale = isLocale(page.locale) ? page.locale : DEFAULT_LOCALE;
  const m = publicMessages(locale);
  const { cover, title } = SCENE_LOOKS[theme];
  const name = page.title || page.senderName;
  return (
    <Document title={name ? `${heading(m)} · ${name}` : heading(m)} theme={theme} tint={page.tint} lang={locale} noindex scripts={scripts}>
      <ThemeContext.Provider value={theme}>
        <main class="min-h-svh overflow-x-clip bg-base-100" data-body={theme} data-occasion={page.occasion} data-name-font={page.nameFont}>
          <header class={`relative flex flex-col items-center overflow-hidden px-6 pt-10 text-center ${cover}`}>
            <h1 class={`relative z-10 font-card text-4xl leading-tight text-balance [overflow-wrap:anywhere] ${title}`}>{name}</h1>
            <SceneStage theme={theme} occasion={page.occasion} class="[--scene-height:12rem]" />
            <SceneMotion theme={theme} occasion={page.occasion} />
          </header>
          <div class="page-body mx-auto flex w-full max-w-xl flex-col gap-8 px-5 py-10">
            <Flash code={flash} text={publicFlash(m, flash)} />
            {children(m)}
          </div>
        </main>
      </ThemeContext.Provider>
    </Document>
  );
}
