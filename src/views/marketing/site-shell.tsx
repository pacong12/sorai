import type { Child } from "hono/jsx";
import { brand } from "../../config/brand";
import { Document } from "../layout";

/** Public marketing pages: indexable, with their own description, sharing the app's brand theme. */
type SiteShellProps = { title: string; description: string; children: Child; scripts?: string[] };

export function SiteShell({ title, description, children, scripts = [] }: SiteShellProps) {
  return (
    <Document title={title} description={description} scripts={scripts}>
      <header class="border-b border-base-300 bg-base-100">
        <nav class="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <a href="/" class="text-lg font-semibold text-primary">
            {brand.name}
          </a>
          <div class="flex flex-wrap items-center gap-4 text-sm">
            <a href="/harga" class="link-hover">
              Harga
            </a>
            <a href="/app/login" class="link-hover">
              Masuk
            </a>
          </div>
        </nav>
      </header>
      <main class="mx-auto flex w-full max-w-5xl flex-col gap-16 px-4 py-12">{children}</main>
      <footer class="border-t border-base-300 bg-base-100">
        <div class="mx-auto flex w-full max-w-5xl flex-wrap justify-between gap-3 px-4 py-6 text-sm opacity-70">
          <span>{brand.name}</span>
          <a href={`mailto:${brand.supportEmail}`} class="link-hover">
            {brand.supportEmail}
          </a>
        </div>
      </footer>
    </Document>
  );
}
