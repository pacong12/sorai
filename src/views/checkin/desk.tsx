import type { Child } from "hono/jsx";
import { brand } from "../../config/brand";
import type { CheckinSummary, DeskGuest } from "../../modules/checkin/checkin.repository";
import { Document } from "../layout";
import { ActionForm, Badge, Button, Card, EmptyState, Field, Flash, Form, Grid, List, ListItem, PageHeader, Stat } from "../ui";

function DeskShell({ title, children }: { title: string; children: Child }) {
  return (
    <Document title={`${title} · ${brand.name}`} noindex>
      <main class="mx-auto flex w-full max-w-xl flex-col gap-4 p-4">{children}</main>
    </Document>
  );
}

export function DeskSignIn({ pageTitle, action, flash }: { pageTitle: string; action: string; flash?: string | undefined }) {
  return (
    <DeskShell title="Meja penerima tamu">
      <PageHeader title="Meja penerima tamu" subtitle={pageTitle} />
      <Flash code={flash} />
      <Card>
        <Form action={action}>
          <Field label="PIN" name="pin" type="password" required maxLength={6} autocomplete="off" />
          <Button>Masuk</Button>
        </Form>
      </Card>
    </DeskShell>
  );
}

export function arrivalBadge(guest: DeskGuest): Child {
  return guest.checkedInAt ? <Badge tone="success">Hadir · {guest.checkedInPax ?? 0} orang</Badge> : <Badge tone="neutral">Belum datang</Badge>;
}

type DeskProps = { pageTitle: string; base: string; summary: CheckinSummary; query: string; results: DeskGuest[]; flash?: string | undefined };

export function DeskView({ pageTitle, base, summary, query, results, flash }: DeskProps) {
  return (
    <DeskShell title="Meja penerima tamu">
      <PageHeader title="Meja penerima tamu" subtitle={pageTitle} />
      <Flash code={flash} />
      <Grid>
        <Stat label="Tamu hadir" value={summary.arrived} />
        <Stat label="Orang hadir" value={summary.arrivedPax} />
        <Stat label="Penerima" value={summary.guests} />
      </Grid>
      <form method="get" action={base} class="flex flex-wrap items-end gap-2">
        <Field label="Cari nama atau kode" name="q" value={query} maxLength={80} />
        <Button>Cari</Button>
      </form>
      {query &&
        (results.length === 0 ? (
          <EmptyState>Tidak ada tamu yang cocok.</EmptyState>
        ) : (
          <List>
            {results.map((guest) => (
              <ListItem title={guest.name} detail={guest.groupLabel} href={`${base}/${guest.code}`} aside={arrivalBadge(guest)} />
            ))}
          </List>
        ))}
      <ActionForm action={`${base}/logout`}>
        <Button variant="secondary">Keluar dari meja</Button>
      </ActionForm>
    </DeskShell>
  );
}

export function DeskGuestView({ base, guest, flash }: { base: string; guest: DeskGuest; flash?: string | undefined }) {
  const suggested = guest.checkedInPax ?? guest.rsvpPax ?? 1;
  return (
    <DeskShell title={guest.name}>
      <a href={base} class="link-hover text-sm opacity-70">
        ← Kembali ke meja
      </a>
      <PageHeader title={guest.name} {...(guest.groupLabel ? { subtitle: guest.groupLabel } : {})} />
      <Flash code={flash} />
      <Card>
        {arrivalBadge(guest)}
        {guest.rsvpPax !== null && <p class="text-sm opacity-70">Konfirmasi RSVP: {guest.rsvpPax} orang</p>}
        <Form action={`${base}/${guest.code}`}>
          <Field label="Jumlah orang" name="pax" type="number" value={suggested} min={1} max={20} required />
          <Button>{guest.checkedInAt ? "Perbarui" : "Tandai hadir"}</Button>
        </Form>
        {guest.checkedInAt && (
          <ActionForm action={`${base}/${guest.code}/undo`}>
            <Button variant="secondary">Batalkan check-in</Button>
          </ActionForm>
        )}
      </Card>
    </DeskShell>
  );
}
