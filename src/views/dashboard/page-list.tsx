import { OCCASIONS, type Occasion, occasionSpec } from "../../domain/occasions";
import type { PageSummary } from "../../modules/pages/pages.repository";
import { AppShell } from "../layout";
import { Button, Card, EmptyState, Field, Flash, Form, List, ListItem, PageHeader, Section, Select, type Option } from "../ui";
import { StatusBadge } from "./status-badge";

const OCCASION_OPTIONS: Option[] = (Object.keys(OCCASIONS) as Occasion[]).map((key) => {
  const spec = OCCASIONS[key];
  return [key, `${spec.label} (${spec.kind === "card" ? "kartu ucapan" : "undangan"})`];
});

type PageListProps = { pages: PageSummary[]; flash?: string | undefined; form?: { occasion?: string; slug?: string } };

export function PageListView({ pages, flash, form = {} }: PageListProps) {
  return (
    <AppShell title="Halaman saya">
      <PageHeader title="Halaman saya" subtitle="Undangan dan kartu ucapan yang Anda kelola." />
      <Flash code={flash} />

      <Section title="Daftar halaman">
        {pages.length === 0 ? (
          <EmptyState>Belum ada halaman.</EmptyState>
        ) : (
          <List>
            {pages.map((page) => (
              <ListItem
                href={`/dashboard/p/${page.id}`}
                title={page.title || page.slug}
                detail={`${occasionSpec(page.occasion)?.label ?? page.occasion} · /u/${page.slug}`}
                aside={<StatusBadge status={page.status} />}
              />
            ))}
          </List>
        )}
      </Section>

      <Section title="Buat halaman baru">
        <Card>
          <Form action="/dashboard/new">
            <Select label="Momen" name="occasion" options={OCCASION_OPTIONS} value={form.occasion ?? "wedding"} />
            <Field label="Alamat halaman" name="slug" value={form.slug ?? ""} required maxLength={40} placeholder="budi-ani" />
            <Button>Buat</Button>
          </Form>
        </Card>
      </Section>
    </AppShell>
  );
}
