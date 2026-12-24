import type { CheckinSummary, DeskGuest } from "../../modules/checkin/checkin.repository";
import type { PageRow } from "../../modules/pages/pages.repository";
import { arrivalBadge } from "../checkin/desk";
import { AppShell } from "../layout";
import { ActionForm, Button, Card, CopyButton, EmptyState, Field, Flash, Form, Grid, LinkButton, List, ListItem, Section, Stat } from "../ui";
import { PageNav } from "./page-nav";

type CheckinProps = {
  page: PageRow;
  hasCheckin: boolean;
  deskUrl: string;
  summary: CheckinSummary;
  arrived: DeskGuest[];
  flash?: string | undefined;
};

function DeskSetup({ page, deskUrl }: Pick<CheckinProps, "page" | "deskUrl">) {
  const base = `/dashboard/p/${page.id}/checkin`;
  return (
    <Section title="Meja penerima tamu">
      <Card>
        {page.checkinPinHash ? (
          <>
            <a href={deskUrl} class="link link-primary text-sm [overflow-wrap:anywhere]" target="_blank" rel="noopener noreferrer">
              {deskUrl}
            </a>
            <CopyButton value={deskUrl} label="Salin link meja" />
          </>
        ) : (
          <p class="text-sm opacity-70">Buat PIN untuk membuka meja penerima tamu.</p>
        )}
        {page.status !== "published" && <p class="text-sm opacity-70">Meja dan QR tamu aktif setelah halaman terbit.</p>}
        <Form action={`${base}/pin`}>
          <Field label={page.checkinPinHash ? "PIN baru" : "PIN"} name="pin" type="password" required maxLength={6} autocomplete="new-password" />
          <Button>Simpan PIN</Button>
        </Form>
        {page.checkinPinHash && (
          <ActionForm action={`${base}/pin/clear`}>
            <Button variant="secondary">Tutup meja</Button>
          </ActionForm>
        )}
      </Card>
    </Section>
  );
}

export function CheckinView({ page, hasCheckin, deskUrl, summary, arrived, flash }: CheckinProps) {
  return (
    <AppShell title={`Check-in · ${page.title || page.slug}`}>
      <PageNav page={page} active="checkin" />
      <Flash code={flash} />
      {!hasCheckin ? (
        <Section title="Check-in tamu">
          <p class="mb-3 text-sm opacity-70">Check-in dengan QR tersedia di paket Undangan Premium.</p>
          <LinkButton href={`/dashboard/p/${page.id}/plan`}>Lihat paket</LinkButton>
        </Section>
      ) : (
        <>
          <Grid>
            <Stat label="Tamu hadir" value={summary.arrived} />
            <Stat label="Orang hadir" value={summary.arrivedPax} />
            <Stat label="Penerima" value={summary.guests} />
          </Grid>
          <DeskSetup page={page} deskUrl={deskUrl} />
          <Section title="Sudah hadir">
            {arrived.length === 0 ? (
              <EmptyState>Belum ada tamu yang check-in.</EmptyState>
            ) : (
              <List>
                {arrived.map((guest) => (
                  <ListItem title={guest.name} detail={guest.groupLabel} aside={arrivalBadge(guest)} />
                ))}
              </List>
            )}
          </Section>
        </>
      )}
    </AppShell>
  );
}
