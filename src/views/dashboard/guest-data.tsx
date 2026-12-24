import { guestDataPurgeDate } from "../../modules/privacy/guest-data.repository";
import type { PageRow } from "../../modules/pages/pages.repository";
import { Button, Card, Checkbox, Form, Section } from "../ui";

const DAY = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" });
const formatDay = (iso: string) => DAY.format(new Date(iso));

/** BR-05: tells the owner when guest data goes, and lets them delete it now. */
export function GuestDataSection({ page }: { page: PageRow }) {
  const note = page.guestDataPurgedAt
    ? `Data tamu dihapus pada ${formatDay(page.guestDataPurgedAt)}.`
    : page.archivedAt
      ? `Nama, nomor WhatsApp, RSVP, dan ucapan akan dihapus otomatis pada ${formatDay(guestDataPurgeDate(page.archivedAt))}.`
      : "Nama, nomor WhatsApp, RSVP, dan ucapan dihapus otomatis 90 hari setelah halaman diarsipkan.";
  return (
    <Section title="Data tamu">
      <Card>
        <p class="text-sm opacity-70">{note}</p>
        <Form action={`/dashboard/p/${page.id}/guest-data/delete`}>
          <Checkbox label="Saya paham semua penerima, RSVP, dan ucapan di halaman ini akan dihapus permanen" name="confirm" checked={false} />
          <Button variant="danger">Hapus data tamu sekarang</Button>
        </Form>
      </Card>
    </Section>
  );
}
