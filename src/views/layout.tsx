import type { OccasionTheme } from "../domain/occasions";
import { raw } from "hono/html";
import type { Child } from "hono/jsx";
import { brand } from "../config/brand";
import { ActionForm, Button } from "./ui";

const DOCTYPE = raw("<!DOCTYPE html>");

export type ThemeName = OccasionTheme;

type DocumentProps = { title: string; children: Child; theme?: ThemeName; noindex?: boolean };

export function Document({ title, children, theme = "brand", noindex = false }: DocumentProps) {
  return (
    <>
      {DOCTYPE}
      <html lang="id" data-theme={theme}>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          {noindex && <meta name="robots" content="noindex, nofollow" />}
          <title>{title}</title>
          <link rel="stylesheet" href="/assets/app.css" />
          <script type="module" src="/assets/app.js"></script>
        </head>
        <body class="min-h-dvh bg-base-200 text-base-content antialiased">{children}</body>
      </html>
    </>
  );
}

type AppShellProps = { title: string; children: Child; signedIn?: boolean };

export function AppShell({ title, children, signedIn = true }: AppShellProps) {
  return (
    <Document title={`${title} · ${brand.name}`} noindex>
      <header class="navbar border-b border-base-300 bg-base-100">
        <div class="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-3 px-2">
          <a href={signedIn ? "/app/" : "/"} class="text-lg font-semibold text-primary">
            {brand.name}
          </a>
          {signedIn && (
            <ActionForm action="/logout">
              <Button variant="link">Keluar</Button>
            </ActionForm>
          )}
        </div>
      </header>
      <main class="mx-auto max-w-3xl px-4 py-6">{children}</main>
    </Document>
  );
}
