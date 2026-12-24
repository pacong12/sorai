import type { Child } from "hono/jsx";
import { brand } from "../../config/brand";
import { OCCASIONS, type PageKind } from "../../domain/occasions";
import type { Locale } from "../../i18n/locales";
import type { SiteMessages } from "../../i18n/site-messages";
import type { PlanRow } from "../../modules/payments/payments.repository";
import { InvitationWall, PhoneMock } from "./landing-showcase";
import { PricingTable, StartButtons } from "./pricing-table";
import { SiteShell } from "./site-shell";

type LandingProps = { plans: PlanRow[]; locale: Locale; m: SiteMessages };

const LANDING_SCRIPT = "/assets/landing.js";

function occasionNames(kind: PageKind, m: SiteMessages): string {
  const named = (key: string): key is keyof SiteMessages["occasions"] => key in m.occasions;
  return Object.entries(OCCASIONS)
    .filter(([, spec]) => spec.kind === kind)
    .map(([key]) => (named(key) ? m.occasions[key] : key))
    .join(", ");
}

function Hero({ locale, m }: { locale: Locale; m: SiteMessages }) {
  return (
    <section class="overflow-hidden bg-neutral text-neutral-content">
      <div class="mx-auto grid w-full max-w-6xl grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))] items-center gap-12 px-5 py-16 sm:py-24">
        <div data-hero-copy class="flex min-w-0 flex-col gap-6">
          <h1 class="font-display text-5xl leading-[1.02] font-bold tracking-tight text-balance sm:text-7xl">{m.tagline}</h1>
          <p class="max-w-xl text-lg leading-relaxed opacity-80">{m.description}</p>
          <StartButtons m={m} tone="dark" />
        </div>
        <PhoneMock locale={locale} m={m} />
      </div>
    </section>
  );
}

function Section({ title, children, tone = "base" }: { title: string; children: Child; tone?: "base" | "muted" }) {
  return (
    <section class={tone === "muted" ? "bg-base-200" : "bg-base-100"}>
      <div class="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-20">
        <h2 class="font-display text-3xl font-bold tracking-tight text-balance sm:text-4xl">{title}</h2>
        {children}
      </div>
    </section>
  );
}

export function LandingPage({ plans, locale, m }: LandingProps) {
  return (
    <SiteShell title={`${brand.name} · ${m.tagline}`} description={m.description} locale={locale} m={m} path="/" scripts={[LANDING_SCRIPT]}>
      <Hero locale={locale} m={m} />

      <Section title={m.occasionsTitle} tone="muted">
        <InvitationWall />
        <dl class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-6 text-sm">
          <div class="flex min-w-0 flex-col gap-1">
            <dt class="font-semibold">{m.invitations}</dt>
            <dd class="opacity-70">{occasionNames("invitation", m)}</dd>
          </div>
          <div class="flex min-w-0 flex-col gap-1">
            <dt class="font-semibold">{m.cards}</dt>
            <dd class="opacity-70">{occasionNames("card", m)}</dd>
          </div>
        </dl>
      </Section>

      <Section title={m.howTitle}>
        <ol class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-10">
          {m.steps.map(([title, text], index) => (
            <li class="flex min-w-0 flex-col gap-3">
              <span class="font-display text-6xl leading-none font-bold text-primary tabular-nums">{index + 1}</span>
              <h3 class="text-xl font-semibold">{title}</h3>
              <p class="leading-relaxed opacity-70">{text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section title={m.featuresTitle} tone="muted">
        <dl class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-x-10 gap-y-8">
          {m.features.map(([title, text]) => (
            <div class="flex min-w-0 flex-col gap-1 border-t-2 border-base-content/10 pt-4">
              <dt class="font-semibold">{title}</dt>
              <dd class="leading-relaxed opacity-70">{text}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title={m.pricingTitle}>
        <p class="-mt-6 max-w-2xl text-lg opacity-70">{m.pricingSubtitle}</p>
        <PricingTable plans={plans} m={m} locale={locale} />
        <a href="/harga" class="link link-primary self-start">
          {m.pricingLink}
        </a>
      </Section>

      <section class="bg-neutral text-neutral-content">
        <div class="mx-auto flex w-full max-w-6xl flex-col items-start gap-6 px-5 py-20">
          <h2 class="font-display text-4xl font-bold tracking-tight text-balance sm:text-5xl">{m.closingTitle}</h2>
          <StartButtons m={m} tone="dark" />
        </div>
      </section>
    </SiteShell>
  );
}
