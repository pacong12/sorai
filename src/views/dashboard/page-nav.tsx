import type { PageRow } from "../../modules/pages/pages.repository";
import { StatusBadge } from "./status-badge";

export type PageTab = "editor" | "recipients" | "responses" | "checkin" | "plan";

const TABS: readonly (readonly [PageTab, string, string])[] = [
  ["editor", "Isi halaman", ""],
  ["recipients", "Penerima", "/recipients"],
  ["responses", "Tanggapan", "/responses"],
  ["checkin", "Check-in", "/checkin"],
  ["plan", "Paket", "/plan"],
];

export function PageNav({ page, active }: { page: PageRow; active: PageTab }) {
  return (
    <div class="mb-6">
      <a href="/app/" class="link-hover text-sm opacity-70">
        ← Halaman saya
      </a>
      <div class="mt-2 flex flex-wrap items-center gap-3">
        <h1 class="min-w-0 text-2xl font-semibold [overflow-wrap:anywhere]">{page.title || page.slug}</h1>
        <StatusBadge status={page.status} />
      </div>
      <nav role="tablist" class="tabs tabs-border mt-4">
        {TABS.filter(([tab]) => tab !== "checkin" || page.kind === "invitation").map(([tab, label, suffix]) => (
          <a
            role="tab"
            href={`/dashboard/p/${page.id}${suffix}`}
            aria-current={tab === active ? "page" : undefined}
            class={`tab ${tab === active ? "tab-active" : ""}`}
          >
            {label}
          </a>
        ))}
      </nav>
    </div>
  );
}
