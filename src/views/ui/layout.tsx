import type { Child } from "hono/jsx";

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div class="mb-6">
      <h1 class="text-2xl font-semibold text-balance [overflow-wrap:anywhere]">{title}</h1>
      {subtitle && <p class="mt-1 opacity-70">{subtitle}</p>}
    </div>
  );
}

export function Section({ title, children }: { title: string; children: Child }) {
  return (
    <section class="mb-8">
      <h2 class="mb-3 text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function Card({ children }: { children: Child }) {
  return (
    <div class="card border border-base-300 bg-base-100">
      <div class="card-body gap-4 p-4">{children}</div>
    </div>
  );
}

export function Stack({ children }: { children: Child }) {
  return <div class="flex flex-wrap items-center gap-3">{children}</div>;
}

export function Grid({ children }: { children: Child }) {
  return <div class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3">{children}</div>;
}

/** Collapsible panel used for "add" forms so lists stay scannable. */
export function Disclosure({ summary, children }: { summary: string; children: Child }) {
  return (
    <details class="collapse collapse-arrow border border-dashed border-base-300 bg-base-100">
      <summary class="collapse-title text-sm font-medium text-primary">{summary}</summary>
      <div class="collapse-content">{children}</div>
    </details>
  );
}
