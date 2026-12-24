import type { Child } from "hono/jsx";
import { formatEventTime } from "../../domain/datetime";
import { DEFAULT_TIMEZONE } from "../../domain/timezones";
import { PERSON_ROLE_LABELS, type PersonRole } from "../../domain/occasions";
import type { EventRow, GiftRow, PersonRow, StoryRow } from "../../modules/pages/page-content.repository";
import { ActionForm, Button, Disclosure, Field, Form, List, ListItem, Section, Select, TextArea, type Option } from "../ui";
import { TIMEZONE_GROUPS } from "./timezone-options";


const GIFT_KIND_OPTIONS: Option[] = [
  ["bank", "Rekening bank"],
  ["ewallet", "E-wallet"],
  ["address", "Alamat kirim hadiah"],
];

type Row = { id: number; title: string; detail?: string | null; fields: Child };

type ContentSectionProps = { title: string; base: string; path: string; rows: Row[]; addLabel: string; children: Child };

/** Shared shape of every editor section: rows with edit/delete plus a collapsible add form. */
function ContentSection({ title, base, path, rows, addLabel, children }: ContentSectionProps) {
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
            >
              <Disclosure summary="Ubah">
                <Form action={`${base}/${path}/${row.id}`}>
                  {row.fields}
                  <Button>Simpan</Button>
                </Form>
              </Disclosure>
            </ListItem>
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

function PersonFields({ roles, value }: { roles: readonly PersonRole[]; value?: PersonRow }) {
  return (
    <>
      <Select label="Peran" name="role" value={value?.role} options={roles.map((role) => [role, PERSON_ROLE_LABELS[role]] as const)} />
      <Field label="Nama lengkap" name="fullName" value={value?.fullName} required maxLength={120} />
      <Field label="Nama panggilan" name="nickname" value={value?.nickname} maxLength={40} />
      <Field label="Keterangan orang tua" name="parentsText" value={value?.parentsText} maxLength={200} placeholder="Putra pertama Bpk. Ahmad & Ibu Siti" />
      <Field label="Usia" name="age" type="number" value={value?.age} min={0} max={150} />
    </>
  );
}

function EventFields({ value, timezone }: { value?: EventRow; timezone: string }) {
  return (
    <>
      <Field label="Nama acara" name="title" value={value?.title} required maxLength={80} placeholder="Resepsi" />
      <Field label="Mulai" name="startsAt" type="datetime-local" value={value?.startsAt} required />
      <Field label="Selesai" name="endsAt" type="datetime-local" value={value?.endsAt} />
      <Select label="Zona waktu" name="timezone" value={timezone} groups={TIMEZONE_GROUPS} />
      <Field label="Nama tempat" name="venueName" value={value?.venueName} required maxLength={120} />
      <TextArea label="Alamat" name="address" value={value?.address} required maxLength={300} rows={2} />
      <Field label="Link Google Maps" name="mapsUrl" type="url" value={value?.mapsUrl} maxLength={500} placeholder="https://maps.app.goo.gl/…" />
      <Field label="Dress code" name="dressCode" value={value?.dressCode} maxLength={80} />
    </>
  );
}

function StoryFields({ value }: { value?: StoryRow }) {
  return (
    <>
      <Field label="Judul" name="title" value={value?.title} required maxLength={80} placeholder="Pertama bertemu" />
      <Field label="Tanggal" name="happenedOn" type="date" value={value?.happenedOn} />
      <TextArea label="Cerita" name="body" value={value?.body} required maxLength={1000} rows={4} />
    </>
  );
}

function GiftFields({ value }: { value?: GiftRow }) {
  return (
    <>
      <Select label="Jenis" name="kind" value={value?.kind} options={GIFT_KIND_OPTIONS} />
      <Field label="Bank / e-wallet" name="provider" value={value?.provider} required maxLength={40} placeholder="BCA" />
      <Field label="Nomor rekening / alamat" name="accountNumber" value={value?.accountNumber} required maxLength={200} />
      <Field label="Atas nama" name="holderName" value={value?.holderName} required maxLength={80} />
    </>
  );
}

export function PeopleSection({ base, people, roles }: { base: string; people: PersonRow[]; roles: readonly PersonRole[] }) {
  const rows = people.map((p) => ({
    id: p.id,
    title: `${PERSON_ROLE_LABELS[p.role]}: ${p.fullName}`,
    detail: p.parentsText,
    fields: <PersonFields roles={roles} value={p} />,
  }));
  return (
    <ContentSection title="Orang yang ditampilkan" base={base} path="people" rows={rows} addLabel="Tambah orang">
      <PersonFields roles={roles} />
    </ContentSection>
  );
}

export function EventsSection({ base, events }: { base: string; events: EventRow[] }) {
  const rows = events.map((e) => ({
    id: e.id,
    title: e.title,
    detail: `${formatEventTime(e.startsAt, e.timezone, e.endsAt)} · ${e.venueName}`,
    fields: <EventFields value={e} timezone={e.timezone} />,
  }));
  return (
    <ContentSection title="Acara" base={base} path="events" rows={rows} addLabel="Tambah acara">
      {/* Events of one invitation usually share a zone. */}
      <EventFields timezone={events.at(-1)?.timezone ?? DEFAULT_TIMEZONE} />
    </ContentSection>
  );
}

export function StoriesSection({ base, stories }: { base: string; stories: StoryRow[] }) {
  const rows = stories.map((s) => ({ id: s.id, title: s.title, detail: s.happenedOn, fields: <StoryFields value={s} /> }));
  return (
    <ContentSection title="Cerita" base={base} path="stories" rows={rows} addLabel="Tambah cerita">
      <StoryFields />
    </ContentSection>
  );
}

export function GiftsSection({ base, gifts }: { base: string; gifts: GiftRow[] }) {
  const rows = gifts.map((g) => ({
    id: g.id,
    title: `${g.provider} · ${g.accountNumber}`,
    detail: `a.n. ${g.holderName}`,
    fields: <GiftFields value={g} />,
  }));
  return (
    <ContentSection title="Amplop digital" base={base} path="gifts" rows={rows} addLabel="Tambah rekening">
      <GiftFields />
    </ContentSection>
  );
}
