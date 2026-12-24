import type { Child } from "hono/jsx";

export type ButtonVariant = "primary" | "secondary" | "danger" | "link";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "btn btn-primary",
  secondary: "btn btn-outline",
  danger: "btn btn-ghost text-error",
  link: "btn btn-link px-0",
};

export function Button({ children, variant = "primary" }: { children: Child; variant?: ButtonVariant }) {
  return (
    <button type="submit" class={VARIANTS[variant]}>
      {children}
    </button>
  );
}

type LinkButtonProps = { href: string; children: Child; variant?: ButtonVariant; external?: boolean };

export function LinkButton({ href, children, variant = "primary", external = false }: LinkButtonProps) {
  return (
    <a href={href} class={VARIANTS[variant]} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {children}
    </a>
  );
}

/** Copies `value` to the clipboard via public/assets/app.js. */
export function CopyButton({ value, label = "Salin", copiedLabel = "Tersalin" }: { value: string; label?: string; copiedLabel?: string }) {
  return (
    <button type="button" data-copy={value} data-copied={copiedLabel} class="btn btn-sm btn-outline">
      {label}
    </button>
  );
}
