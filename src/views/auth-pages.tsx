import type { Child } from "hono/jsx";
import { contactTexts } from "../i18n/contact-texts";
import type { Locale } from "../i18n/locales";
import { serverMessage, serverTexts } from "../i18n/server-texts";
import { AccountLayout } from "./account-layout";
import { Button, Field, Flash, Form, HiddenField } from "./ui";

function AuthLayout({ locale, title, subtitle, children, footer }: { locale: Locale; title: string; subtitle: string; children: Child; footer: Child }) {
  return (
    <AccountLayout locale={locale} title={title} subtitle={subtitle}>
      <div class="flex flex-col gap-6">
        {children}
        <p class="text-sm">{footer}</p>
      </div>
    </AccountLayout>
  );
}

type AuthPageProps = { locale: Locale; error?: string | undefined; email?: string };

export function ForgotPasswordPage({ locale, error, email = "" }: AuthPageProps) {
  const texts = serverTexts(locale);
  const m = texts.forgot;
  return (
    <AuthLayout
      locale={locale}
      title={m.title}
      subtitle={m.intro}
      footer={
        <a href="/login" class="link link-primary">
          {m.back}
        </a>
      }
    >
      <Flash code={error} text={serverMessage(texts, error)} />
      <Form action="/forgot-password">
        <Field label={m.email} name="email" type="email" value={email} required autocomplete="email" />
        <Button>{m.send}</Button>
      </Form>
    </AuthLayout>
  );
}

export function ResetPasswordPage({ locale, token, error }: { locale: Locale; token: string; error?: string | undefined }) {
  const texts = serverTexts(locale);
  const m = texts.reset;
  return (
    <AuthLayout
      locale={locale}
      title={m.title}
      subtitle={m.intro}
      footer={
        <a href="/forgot-password" class="link link-primary">
          {m.again}
        </a>
      }
    >
      <Flash code={error} text={serverMessage(texts, error)} />
      <Form action="/reset-password">
        <HiddenField name="token" value={token} />
        <Field label={m.password} name="password" type="password" required autocomplete="new-password" />
        <Button>{m.save}</Button>
      </Form>
    </AuthLayout>
  );
}

/** T-089: stops tips and reminders without signing in. */
export function UnsubscribePage({ locale, action, isDone }: { locale: Locale; action: string; isDone: boolean }) {
  const m = contactTexts(locale).stopPage;
  return (
    <AccountLayout locale={locale} title={m.title} subtitle={m.intro}>
      {isDone ? (
        <p role="status">{m.done}</p>
      ) : (
        <Form action={action}>
          <Button>{m.button}</Button>
        </Form>
      )}
    </AccountLayout>
  );
}
