import type { Child } from "hono/jsx";
import { brand } from "../../config/brand";
import type { Locale } from "../../i18n/locales";
import { serverMessage, serverTexts, type ServerTexts } from "../../i18n/server-texts";
import type { CheckinSummary, DeskGuest } from "../../modules/checkin/checkin.repository";
import { Document } from "../layout";
import { ActionForm, Badge, Button, Card, EmptyState, Field, Flash, Form, Grid, List, ListItem, PageHeader, Stat } from "../ui";

function DeskShell({ locale, title, children }: { locale: Locale; title: string; children: Child }) {
  return (
    <Document title={`${title} · ${brand.name}`} lang={locale} noindex>
      <main class="mx-auto flex w-full max-w-xl flex-col gap-4 p-4">{children}</main>
    </Document>
  );
}

export function DeskSignIn({ locale, pageTitle, action, flash }: { locale: Locale; pageTitle: string; action: string; flash?: string | undefined }) {
  const texts = serverTexts(locale);
  return (
    <DeskShell locale={locale} title={texts.desk.title}>
      <PageHeader title={texts.desk.title} subtitle={pageTitle} />
      <Flash code={flash} text={serverMessage(texts, flash)} />
      <Card>
        <Form action={action}>
          <Field label="PIN" name="pin" type="password" required maxLength={6} autocomplete="off" />
          <Button>{texts.desk.signIn}</Button>
        </Form>
      </Card>
    </DeskShell>
  );
}

export function arrivalBadge(guest: DeskGuest, m: ServerTexts["desk"]): Child {
  return guest.checkedInAt ? <Badge tone="success">{m.arrived(guest.checkedInPax ?? 0)}</Badge> : <Badge tone="neutral">{m.notArrived}</Badge>;
}

type DeskProps = { locale: Locale; pageTitle: string; base: string; summary: CheckinSummary; query: string; results: DeskGuest[]; flash?: string | undefined };

export function DeskView({ locale, pageTitle, base, summary, query, results, flash }: DeskProps) {
  const texts = serverTexts(locale);
  const m = texts.desk;
  return (
    <DeskShell locale={locale} title={texts.desk.title}>
      <PageHeader title={texts.desk.title} subtitle={pageTitle} />
      <Flash code={flash} text={serverMessage(texts, flash)} />
      <Grid>
        <Stat label={m.guests} value={summary.arrived} />
        <Stat label={m.people} value={summary.arrivedPax} />
        <Stat label={m.recipients} value={summary.guests} />
      </Grid>
      <form method="get" action={base} class="flex flex-wrap items-end gap-2">
        <Field label={m.searchLabel} name="q" value={query} maxLength={80} />
        <Button>{m.search}</Button>
      </form>
      {query &&
        (results.length === 0 ? (
          <EmptyState>{m.noMatch}</EmptyState>
        ) : (
          <List>
            {results.map((guest) => (
              <ListItem title={guest.name} detail={guest.groupLabel} href={`${base}/${guest.code}`} aside={arrivalBadge(guest, m)} />
            ))}
          </List>
        ))}
      <ActionForm action={`${base}/logout`}>
        <Button variant="secondary">{m.signOut}</Button>
      </ActionForm>
    </DeskShell>
  );
}

export function DeskGuestView({ locale, base, guest, flash }: { locale: Locale; base: string; guest: DeskGuest; flash?: string | undefined }) {
  const texts = serverTexts(locale);
  const m = texts.desk;
  const suggested = guest.checkedInPax ?? guest.rsvpPax ?? 1;
  return (
    <DeskShell locale={locale} title={guest.name}>
      <a href={base} class="link-hover text-sm opacity-70">
        <span aria-hidden="true" class="inline-block rtl:rotate-180">
          ←
        </span>{" "}
        {m.back}
      </a>
      <PageHeader title={guest.name} {...(guest.groupLabel ? { subtitle: guest.groupLabel } : {})} />
      <Flash code={flash} text={serverMessage(texts, flash)} />
      <Card>
        {arrivalBadge(guest, m)}
        {guest.rsvpPax !== null && <p class="text-sm opacity-70">{m.rsvp(guest.rsvpPax)}</p>}
        <Form action={`${base}/${guest.code}`}>
          <Field label={m.count} name="pax" type="number" value={suggested} min={1} max={20} required />
          <Button>{guest.checkedInAt ? m.update : m.markArrived}</Button>
        </Form>
        {guest.checkedInAt && (
          <ActionForm action={`${base}/${guest.code}/undo`}>
            <Button variant="secondary">{m.undo}</Button>
          </ActionForm>
        )}
      </Card>
    </DeskShell>
  );
}
