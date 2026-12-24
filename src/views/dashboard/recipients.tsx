import type { RecipientWithRsvp } from "../../modules/recipients/recipients.repository";
import type { PageRow } from "../../modules/pages/pages.repository";
import type { CountryCode } from "../../domain/phone";
import { AppShell } from "../layout";
import { ActionForm, Badge, type BadgeTone, Button, Card, CopyButton, EmptyState, Field, Flash, Form, Grid, LinkButton, List, ListItem, Section, Select, Stat, TextArea } from "../ui";
import { COUNTRY_OPTIONS } from "./country-options";
import { GuestDataSection } from "./guest-data";
import { PageNav } from "./page-nav";

export type RecipientLinkRow = RecipientWithRsvp & { link: string; whatsappUrl: string };

type RecipientsProps = { page: PageRow; recipients: RecipientLinkRow[]; country: CountryCode; flash?: string | undefined; rejectedLines?: string[] };

const ATTENDANCE: Record<string, string> = { yes: "Hadir", no: "Tidak hadir", maybe: "Ragu" };

function deliveryStatus(recipient: RecipientLinkRow): [BadgeTone, string] {
  if (recipient.openedAt) return ["success", "Dibuka"];
  if (recipient.sentAt) return ["info", "Terkirim"];
  return ["neutral", "Belum dikirim"];
}

function DeliverySummary({ recipients }: { recipients: RecipientLinkRow[] }) {
  const sent = recipients.filter((recipient) => recipient.sentAt || recipient.openedAt).length;
  const opened = recipients.filter((recipient) => recipient.openedAt).length;
  return (
    <Grid>
      <Stat label="Penerima" value={recipients.length} />
      <Stat label="Terkirim" value={sent} />
      <Stat label="Dibuka" value={opened} />
    </Grid>
  );
}

function RecipientRow({ base, recipient, showRsvp }: { base: string; recipient: RecipientLinkRow; showRsvp: boolean }) {
  const answer = recipient.attendance ? ATTENDANCE[recipient.attendance] : undefined;
  const [tone, status] = deliveryStatus(recipient);
  return (
    <ListItem
      title={recipient.name}
      detail={recipient.phone ? `+${recipient.phone}` : "Tanpa nomor"}
      aside={
        <span class="flex flex-wrap gap-1">
          <Badge tone={tone}>{status}</Badge>
          {showRsvp && answer && <Badge tone={recipient.attendance === "yes" ? "success" : "neutral"}>{answer}</Badge>}
        </span>
      }
      actions={
        <>
          <ActionForm action={`${base}/recipients/${recipient.id}/whatsapp`} newTab>
            <Button variant="secondary">Kirim WA</Button>
          </ActionForm>
          <CopyButton value={recipient.link} label="Salin link" />
          <ActionForm action={`${base}/recipients/${recipient.id}/delete`}>
            <Button variant="danger">Hapus</Button>
          </ActionForm>
        </>
      }
    />
  );
}

export function RecipientsView({ page, recipients, country, flash, rejectedLines = [] }: RecipientsProps) {
  const base = `/dashboard/p/${page.id}`;
  return (
    <AppShell title={`Penerima · ${page.title || page.slug}`}>
      <PageNav page={page} active="recipients" />
      <Flash code={flash} />
      {rejectedLines.length > 0 && (
        <Card>
          <p class="text-sm font-medium">Baris yang dilewati:</p>
          <ul class="list-disc ps-5 text-sm opacity-70">
            {rejectedLines.map((line) => (
              <li class="[overflow-wrap:anywhere]">{line}</li>
            ))}
          </ul>
        </Card>
      )}

      <Section title={`Daftar penerima (${recipients.length})`}>
        {recipients.length === 0 ? (
          <EmptyState>Belum ada penerima.</EmptyState>
        ) : (
          <>
            <DeliverySummary recipients={recipients} />
            <div>
              <LinkButton href={`${base}/recipients.csv`} variant="secondary">
                Unduh CSV
              </LinkButton>
            </div>
          <List>
            {recipients.map((recipient) => (
              <RecipientRow base={base} recipient={recipient} showRsvp={page.kind === "invitation"} />
            ))}
          </List>
          </>
        )}
      </Section>

      <Section title="Tambah penerima">
        <Card>
          <Form action={`${base}/recipients`}>
            <Field label="Nama" name="name" required maxLength={80} />
            <Select label="Negara nomor (untuk nomor tanpa +)" name="country" options={COUNTRY_OPTIONS} value={country} />
            <Field label="Nomor WhatsApp" name="phone" type="tel" maxLength={30} placeholder={country === "ID" ? "08123456789" : undefined} />
            <Button>Tambah</Button>
          </Form>
        </Card>
      </Section>

      <Section title="Tempel dari spreadsheet">
        <Card>
          <Form action={`${base}/recipients/import`}>
            <Select label="Negara nomor (untuk nomor tanpa +)" name="country" options={COUNTRY_OPTIONS} value={country} />
            <TextArea label="Satu penerima per baris: nama, nomor" name="lines" rows={8} required maxLength={60000} placeholder={"Budi Santoso, 08123456789\nKeluarga Pak Ahmad, 0812-9876-5432\nMei Lin, +65 9123 4567"} />
            <Button>Tambahkan semua</Button>
          </Form>
        </Card>
      </Section>

      <GuestDataSection page={page} />
    </AppShell>
  );
}
