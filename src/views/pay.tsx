import type { Locale } from "../i18n/locales";
import { siteMessages } from "../i18n/site-messages";
import { assetUrl } from "../lib/assets";
import { AccountLayout } from "./account-layout";

const PADDLE_SCRIPT = "https://cdn.paddle.com/paddle/v2/paddle.js";

type PayPageProps = { clientToken: string; isSandbox: boolean; backUrl: string; locale: Locale };

/** Paddle opens its checkout over this page; what is written here shows before it opens and after it is closed. */
export function PayPage({ clientToken, isSandbox, backUrl, locale }: PayPageProps) {
  const m = siteMessages(locale);
  return (
    <AccountLayout locale={locale} title={m.payTitle} subtitle={m.payIntro}>
      <div class="flex flex-wrap gap-3" data-pay data-token={clientToken} data-sandbox={isSandbox ? "true" : undefined} data-back={backUrl} data-locale={locale}>
        <a href={backUrl} class="btn btn-primary min-h-12 px-6 text-base">
          {m.payBack}
        </a>
      </div>
      <script src={PADDLE_SCRIPT} defer></script>
      <script src={assetUrl("/assets/pay.js")} defer></script>
    </AccountLayout>
  );
}
