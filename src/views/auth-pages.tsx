import type { Child } from "hono/jsx";
import { brand } from "../config/brand";
import { AppShell } from "./layout";
import { Button, Card, Field, Flash, Form, HiddenField, LinkButton, PageHeader, Stack } from "./ui";

function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: Child; footer: Child }) {
  return (
    <AppShell title={title} signedIn={false}>
      <div class="mx-auto max-w-sm">
        <PageHeader title={title} subtitle={subtitle} />
        <Card>{children}</Card>
        <p class="mt-6 text-sm opacity-70">{footer}</p>
      </div>
    </AppShell>
  );
}

type AuthPageProps = { error?: string | undefined; email?: string };

export function ForgotPasswordPage({ error, email = "" }: AuthPageProps) {
  return (
    <AuthLayout
      title="Lupa kata sandi"
      subtitle="Kami kirim link untuk membuat kata sandi baru ke email Anda."
      footer={
        <a href="/login" class="link link-primary">
          Kembali ke halaman masuk
        </a>
      }
    >
      <Flash code={error} />
      <Form action="/forgot-password">
        <Field label="Email" name="email" type="email" value={email} required autocomplete="email" />
        <Button>Kirim link</Button>
      </Form>
    </AuthLayout>
  );
}

export function ResetPasswordPage({ token, error }: { token: string; error?: string | undefined }) {
  return (
    <AuthLayout
      title="Kata sandi baru"
      subtitle="Setelah disimpan, semua sesi lama akan keluar."
      footer={
        <a href="/forgot-password" class="link link-primary">
          Minta link baru
        </a>
      }
    >
      <Flash code={error} />
      <Form action="/reset-password">
        <HiddenField name="token" value={token} />
        <Field label="Kata sandi baru" name="password" type="password" required autocomplete="new-password" />
        <Button>Simpan</Button>
      </Form>
    </AuthLayout>
  );
}

export function LandingPage() {
  return (
    <AppShell title={brand.tagline} signedIn={false}>
      <div class="flex flex-col items-center gap-6 py-12 text-center">
        <PageHeader
          title={brand.tagline}
          subtitle="Buat undangan pernikahan, ulang tahun, atau kartu Idulfitri, lalu kirim link personal ke setiap orang lewat WhatsApp."
        />
        <Stack>
          <LinkButton href="/register">Mulai gratis</LinkButton>
          <LinkButton href="/login" variant="secondary">
            Masuk
          </LinkButton>
        </Stack>
      </div>
    </AppShell>
  );
}
