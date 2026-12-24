import type { Child } from "hono/jsx";
import { messageText } from "../messages";

export function List({ children }: { children: Child }) {
  return <ul class="list mb-3 rounded-box border border-base-300 bg-base-100">{children}</ul>;
}

type ListItemProps = {
  title: string;
  detail?: string | null | undefined;
  href?: string;
  actions?: Child;
  aside?: Child;
};

export function ListItem({ title, detail, href, actions, aside }: ListItemProps) {
  const body = (
    <span class="min-w-0">
      <span class="block font-medium [overflow-wrap:anywhere]">{title}</span>
      {detail && <span class="block text-sm opacity-60 [overflow-wrap:anywhere]">{detail}</span>}
    </span>
  );
  return (
    <li class="list-row items-center">
      <div class="list-col-grow min-w-0">
        {href ? (
          <a href={href} class="link-hover block">
            {body}
          </a>
        ) : (
          body
        )}
      </div>
      {aside}
      {actions && <div class="flex flex-wrap items-center gap-1">{actions}</div>}
    </li>
  );
}

export function EmptyState({ children }: { children: Child }) {
  return <p class="rounded-box border border-dashed border-base-300 px-4 py-6 text-center text-sm opacity-60">{children}</p>;
}

export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger";

const TONES: Record<BadgeTone, string> = {
  neutral: "badge-ghost",
  info: "badge-info",
  success: "badge-success",
  warning: "badge-warning",
  danger: "badge-error",
};

export function Badge({ tone, children }: { tone: BadgeTone; children: Child }) {
  return <span class={`badge badge-sm whitespace-nowrap ${TONES[tone]}`}>{children}</span>;
}

export function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div class="stat rounded-box border border-base-300 bg-base-100 p-3">
      <div class="stat-value text-2xl tabular-nums">{value}</div>
      <div class="stat-desc text-sm">{label}</div>
    </div>
  );
}

/** Shows a message by code; codes starting with "ok_" are confirmations. `text` replaces it on public pages, which use the guest's language. */
export function Flash({ code, text: override }: { code: string | undefined; text?: string | undefined }) {
  const text = override ?? (code ? messageText(code) : undefined);
  if (!code || !text) return null;
  const isError = !code.startsWith("ok_");
  return (
    <div role={isError ? "alert" : "status"} class={`alert alert-soft mb-4 text-sm ${isError ? "alert-error" : "alert-success"}`}>
      {text}
    </div>
  );
}
