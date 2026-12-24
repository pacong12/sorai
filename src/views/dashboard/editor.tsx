import { occasionSpec } from "../../domain/occasions";
import type { PublishBlocker } from "../../domain/page-rules";
import type { PageMedia, TrackRow } from "../../modules/media/media.repository";
import type { PageContent } from "../../modules/pages/page-content.repository";
import type { PageRow } from "../../modules/pages/pages.repository";
import { AppShell } from "../layout";
import { messageText } from "../messages";
import { LOCALES } from "../../i18n/locales";
import { ActionForm, Button, Card, Checkbox, Field, Flash, Form, HiddenField, LinkButton, Section, Select, Stack, TextArea, type Option } from "../ui";

const LOCALE_OPTIONS: Option[] = Object.entries(LOCALES);
import { EventsSection, GiftsSection, PeopleSection, StoriesSection } from "./editor-sections";
import { MusicSection, PhotosSection } from "./editor-media";
import { TemplateSection, type TemplatePicker } from "./editor-template";
import { PageNav } from "./page-nav";

type EditorProps = {
  page: PageRow;
  content: PageContent;
  blockers: PublishBlocker[];
  publicUrl: string;
  media: PageMedia;
  allowance: { used: number; max: number; hasMusic: boolean };
  tracks: TrackRow[];
  templates: TemplatePicker;
  flash?: string | undefined;
};

type StatusProps = Pick<EditorProps, "page" | "blockers" | "publicUrl"> & { base: string };

function StatusPanel({ page, blockers, publicUrl, base }: StatusProps) {
  return (
    <Card>
      <Stack>
        <LinkButton href={`${base}/preview`} variant="secondary" external>
          Pratinjau
        </LinkButton>
        {page.status === "draft" && (
          <ActionForm action={`${base}/publish`}>
            <Button>Terbitkan</Button>
          </ActionForm>
        )}
        {page.status === "published" && (
          <ActionForm action={`${base}/unpublish`}>
            <Button variant="secondary">Batalkan terbit</Button>
          </ActionForm>
        )}
      </Stack>
      {page.status === "published" && (
        <a href={publicUrl} class="link link-primary text-sm [overflow-wrap:anywhere]" target="_blank" rel="noopener noreferrer">
          {publicUrl}
        </a>
      )}
      {page.status === "suspended" && (
        <p role="alert" class="text-sm text-error [overflow-wrap:anywhere]">
          Ditangguhkan oleh admin: {page.suspendedReason ?? "-"}
        </p>
      )}
      {page.status === "draft" && blockers.length > 0 && (
        <ul class="list-disc ps-5 text-sm opacity-70">
          {blockers.map((blocker) => (
            <li>{messageText(blocker)}</li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function EditorView({ page, content, blockers, publicUrl, media, allowance, tracks, templates, flash }: EditorProps) {
  const spec = occasionSpec(page.occasion);
  const base = `/dashboard/p/${page.id}`;
  const isCard = page.kind === "card";
  return (
    <AppShell title={page.title || page.slug}>
      <PageNav page={page} active="editor" />
      <Flash code={flash} />

      <Section title="Status">
        <StatusPanel page={page} blockers={blockers} publicUrl={publicUrl} base={base} />
      </Section>

      <TemplateSection base={base} current={page.templateId} picker={templates} />

      <Section title="Teks utama">
        <Card>
          <Form action={`${base}/details`}>
            <HiddenField name="lockVersion" value={page.lockVersion} />
            <Select label="Bahasa halaman" name="locale" options={LOCALE_OPTIONS} value={page.locale} />
            <Field label="Judul sampul" name="title" value={page.title} maxLength={120} placeholder={spec?.defaultTitle} />
            <Field label={isCard ? "Nama pengirim" : "Nama yang mengundang"} name="senderName" value={page.senderName} maxLength={120} />
            {isCard && <TextArea label="Pesan ucapan" name="message" value={page.message} rows={5} maxLength={1000} />}
            <TextArea label="Teks pembuka" name="openingText" value={page.openingText} maxLength={1000} />
            <TextArea label="Teks penutup" name="closingText" value={page.closingText} maxLength={1000} />
            <Checkbox label="Tampilkan form ucapan" name="allowWishes" checked={page.allowWishes} />
            <Button>Simpan</Button>
          </Form>
        </Card>
      </Section>

      <PeopleSection base={base} people={content.people} roles={spec?.personRoles ?? []} />
      {!isCard && <EventsSection base={base} events={content.events} />}
      {!isCard && <StoriesSection base={base} stories={content.stories} />}
      <GiftsSection base={base} gifts={content.gifts} />
      <PhotosSection base={base} media={media} people={content.people} allowance={allowance} isCard={isCard} />
      <MusicSection base={base} current={media.music} tracks={tracks} hasMusic={allowance.hasMusic} />

      <Section title="Duplikat halaman">
        <Card>
          <Form action={`${base}/duplicate`}>
            <Field label="Alamat halaman baru" name="slug" required maxLength={40} placeholder={`${page.slug}-2027`} />
            <Button variant="secondary">Duplikat</Button>
          </Form>
        </Card>
      </Section>
    </AppShell>
  );
}
