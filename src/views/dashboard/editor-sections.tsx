import type { Child } from "hono/jsx";
import { formatEventTime } from "../../domain/datetime";
import { PERSON_ROLE_LABELS, type PersonRole } from "../../domain/occasions";
import type { EventRow, GiftRow, PersonRow, StoryRow } from "../../modules/pages/page-content.repository";
import { ActionForm, Button, Disclosure, Field, Form, List, ListItem, Section, Select, TextArea, type Option } from "../ui";

const TIMEZONE_OPTIONS: Option[] = [
  ["Asia/Jakarta", "WIB"],
  ["Asia/Makassar", "WITA"],
  ["Asia/Jayapura", "WIT"],
];

const GIFT_KIND_OPTIONS: Option[] = [
  ["bank", "Rekening bank"],
  ["ewallet", "E-wallet"],
  ["address", "Alamat kirim hadiah"],
];

type Row = { id: number; title: string; detail?: string | null };

/** Shared shape of every editor section: a deletable list plus a collapsible add form. */
function ContentSection({ title, base, path, rows, addLabel, children }: { title: string; base: string; path: string; rows: Row[]; addLabel: string; children: Child }) {
  return (
    <Section title={title}>
      {rows.length > 0 && (
        <List>
          {rows.map((row) => (
            <ListItem
              title={row.title}
              detail={row.detail}
              actions={
                <ActionForm action={`${base}/${path}/${row.id}/delete`}>
                  <Button variant="danger">Hapus</Button>
                </ActionForm>
              }
            />
          ))}
        </List>
      )}
      <Disclosure summary={addLabel}>
        <Form action={`${base}/${path}`}>
          {children}
          <Button>Tambah</Button>
        </Form>
      </Disclosure>
    </Section>
  );
}

export function PeopleSection({ base, people, roles }: { base: string; people: PersonRow[]; roles: readonly PersonRole[] }) {
  const rows = people.map((p) => ({ id: p.id, title: `${PERSON_ROLE_LABELS[p.role]}: ${p.fullName}`, detail: p.parentsText }));
  return (
    <ContentSection title="Orang yang ditampilkan" base={base} path="people" rows={rows} addLabel="Tambah orang">
      <Select label="Peran" name="role" options={roles.map((role) => [role, PERSON_ROLE_LABELS[role]] as const)} />
      <Field label="Nama lengkap" name="fullName" required maxLength={120} />
      <Field label="Nama panggilan" name="nickname" maxLength={40} />
      <Field label="Keterangan orang tua" name="parentsText" maxLength={200} placeholder="Putra pertama Bpk. Ahmad & Ibu Siti" />
      <Field label="Usia" name="age" type="number" min={0} max={150} />
    </ContentSection>
  );
}

export function EventsSection({ base, events }: { base: string; events: EventRow[] }) {
  const rows = events.map((e) => ({ id: e.id, title: e.title, detail: `${formatEventTime(e.startsAt, e.timezone, e.endsAt)} · ${e.venueName}` }));
  return (
    <ContentSection title="Acara" base={base} path="events" rows={rows} addLabel="Tambah acara">
      <Field label="Nama acara" name="title" required maxLength={80} placeholder="Resepsi" />
      <Field label="Mulai" name="startsAt" type="datetime-local" required />
      <Field label="Selesai" name="endsAt" type="datetime-local" />
      <Select label="Zona waktu" name="timezone" options={TIMEZONE_OPTIONS} />
      <Field label="Nama tempat" name="venueName" required maxLength={120} />
      <TextArea label="Alamat" name="address" required maxLength={300} rows={2} />
      <Field label="Link Google Maps" name="mapsUrl" type="url" maxLength={500} placeholder="https://maps.app.goo.gl/…" />
      <Field label="Dress code" name="dressCode" maxLength={80} />
    </ContentSection>
  );
}

export function StoriesSection({ base, stories }: { base: string; stories: StoryRow[] }) {
  const rows = stories.map((s) => ({ id: s.id, title: s.title, detail: s.happenedOn }));
  return (
    <ContentSection title="Cerita" base={base} path="stories" rows={rows} addLabel="Tambah cerita">
      <Field label="Judul" name="title" required maxLength={80} placeholder="Pertama bertemu" />
      <Field label="Tanggal" name="happenedOn" type="date" />
      <TextArea label="Cerita" name="body" required maxLength={1000} rows={4} />
    </ContentSection>
  );
}

export function GiftsSection({ base, gifts }: { base: string; gifts: GiftRow[] }) {
  const rows = gifts.map((g) => ({ id: g.id, title: `${g.provider} · ${g.accountNumber}`, detail: `a.n. ${g.holderName}` }));
  return (
    <ContentSection title="Amplop digital" base={base} path="gifts" rows={rows} addLabel="Tambah rekening">
      <Select label="Jenis" name="kind" options={GIFT_KIND_OPTIONS} />
      <Field label="Bank / e-wallet" name="provider" required maxLength={40} placeholder="BCA" />
      <Field label="Nomor rekening / alamat" name="accountNumber" required maxLength={200} />
      <Field label="Atas nama" name="holderName" required maxLength={80} />
    </ContentSection>
  );
}
