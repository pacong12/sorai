import type { RsvpSummary } from "../../domain/rsvp-summary";
import type { PageRow } from "../../modules/pages/pages.repository";
import type { RsvpRow, WishRow } from "../../modules/responses/responses.repository";
import { AppShell } from "../layout";
import { ActionForm, Badge, Button, EmptyState, Flash, Grid, List, ListItem, Section, Stat } from "../ui";
import { PageNav } from "./page-nav";

type ResponsesProps = {
  page: PageRow;
  summary: RsvpSummary;
  recipientCount: number;
  rsvps: RsvpRow[];
  wishes: WishRow[];
  flash?: string | undefined;
};

const ATTENDANCE_LABEL = { yes: "Hadir", no: "Tidak hadir", maybe: "Ragu" } as const;

function RsvpStats({ summary }: { summary: RsvpSummary }) {
  return (
    <Grid>
      <Stat label="Hadir" value={summary.yes} />
      <Stat label="Total orang hadir" value={summary.attendingPax} />
      <Stat label="Tidak hadir" value={summary.no} />
      <Stat label="Ragu" value={summary.maybe} />
      <Stat label="Belum menjawab" value={summary.unanswered} />
    </Grid>
  );
}

export function ResponsesView({ page, summary, recipientCount, rsvps, wishes, flash }: ResponsesProps) {
  const base = `/dashboard/p/${page.id}`;
  const isInvitation = page.kind === "invitation";
  return (
    <AppShell title={`Tanggapan · ${page.title || page.slug}`}>
      <PageNav page={page} active="responses" />
      <Flash code={flash} />

      {isInvitation ? (
        <>
          <Section title="Rekap kehadiran">
            <RsvpStats summary={summary} />
          </Section>
          <Section title="Konfirmasi kehadiran">
            {rsvps.length === 0 ? (
              <EmptyState>Belum ada konfirmasi.</EmptyState>
            ) : (
              <List>
                {rsvps.map((rsvp) => (
                  <ListItem
                    title={rsvp.name}
                    detail={rsvp.attendance === "yes" ? `${rsvp.pax} orang` : null}
                    aside={<Badge tone={rsvp.attendance === "yes" ? "success" : "neutral"}>{ATTENDANCE_LABEL[rsvp.attendance]}</Badge>}
                  />
                ))}
              </List>
            )}
          </Section>
        </>
      ) : (
        <Section title="Rekap">
          <Grid>
            <Stat label="Penerima" value={recipientCount} />
            <Stat label="Ucapan" value={wishes.length} />
          </Grid>
        </Section>
      )}

      <Section title={`Ucapan (${wishes.length})`}>
        {wishes.length === 0 ? (
          <EmptyState>Belum ada ucapan.</EmptyState>
        ) : (
          <List>
            {wishes.map((wish) => (
              <ListItem
                title={wish.name}
                detail={wish.message}
                aside={wish.isHidden ? <Badge tone="warning">Disembunyikan</Badge> : undefined}
                actions={
                  <ActionForm action={`${base}/wishes/${wish.id}/${wish.isHidden ? "show" : "hide"}`}>
                    <Button variant="link">{wish.isHidden ? "Tampilkan" : "Sembunyikan"}</Button>
                  </ActionForm>
                }
              />
            ))}
          </List>
        )}
      </Section>
    </AppShell>
  );
}
