import type { Child } from "hono/jsx";
import { brand } from "../config/brand";
import { AppShell } from "./layout";
import { Button, Card, Field, Flash, Form, LinkButton, PageHeader, Stack } from "./ui";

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

export function LoginPage({ error, email = "" }: AuthPageProps) {
  return (
    <AuthLayout
      title="Masuk"
      subtitle="Kelola undangan dan kartu ucapan Anda."
      footer={
        <>
          Belum punya akun? <a href="/register" class="link link-primary">Daftar</a>
        </>
      }
    >
      <Flash code={error} />
      <Form action="/login">
        <Field label="Email" name="email" type="email" value={email} required autocomplete="email" />
        <Field label="Kata sandi" name="password" type="password" required autocomplete="current-password" />
        <Button>Masuk</Button>
      </Form>
    </AuthLayout>
  );
}

export function RegisterPage({ error, email = "", name = "" }: AuthPageProps & { name?: string }) {
  return (
    <AuthLayout
      title="Daftar"
      subtitle={`Buat halaman pertama Anda di ${brand.name} dalam beberapa menit.`}
      footer={
        <>
          Sudah punya akun? <a href="/login" class="link link-primary">Masuk</a>
        </>
      }
    >
      <Flash code={error} />
      <Form action="/register">
        <Field label="Nama" name="name" value={name} required maxLength={80} autocomplete="name" />
        <Field label="Email" name="email" type="email" value={email} required autocomplete="email" />
        <Field label="Kata sandi" name="password" type="password" required autocomplete="new-password" />
        <Button>Daftar</Button>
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
