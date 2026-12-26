import type { Locale } from "../i18n/locales";
import { serverTexts } from "../i18n/server-texts";
import { sitePath } from "../lib/languages";
import { AccountLayout } from "./account-layout";

export function NotFoundPage({ locale }: { locale: Locale }) {
  const m = serverTexts(locale).notFound;
  return (
    <AccountLayout locale={locale} title={m.title} subtitle={m.intro}>
      <a href={sitePath("/", locale)} class="btn btn-primary min-h-12 self-start px-6 text-base">
        {m.home}
      </a>
    </AccountLayout>
  );
}
