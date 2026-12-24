import { AppShell } from "./layout";
import { LinkButton, PageHeader } from "./ui";

export function NotFoundPage() {
  return (
    <AppShell title="Halaman tidak ditemukan" signedIn={false}>
      <PageHeader title="Halaman tidak ditemukan" subtitle="Periksa kembali link yang Anda buka." />
      <LinkButton href="/" variant="secondary">
        Ke beranda
      </LinkButton>
    </AppShell>
  );
}
