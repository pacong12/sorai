const UNITS = [
  ["days", "hari"],
  ["hours", "jam"],
  ["minutes", "menit"],
  ["seconds", "detik"],
] as const;

/**
 * daisyUI countdown. Hidden until the browser script fills in the values,
 * because the digits come from a CSS variable that inline styles (blocked by CSP) cannot set server-side.
 */
export function Countdown({ target, label }: { target: string; label: string }) {
  return (
    <section data-countdown={target} hidden class="flex flex-col items-center gap-4" aria-label={label}>
      <h2 class="text-center text-2xl font-semibold text-primary">{label}</h2>
      <div class="flex flex-wrap justify-center gap-4 text-center">
        {UNITS.map(([unit, text]) => (
          <div class="flex min-w-16 flex-col items-center rounded-box bg-base-200 p-3">
            <span class="countdown font-mono text-4xl">
              <span data-unit={unit} aria-live="polite">
                0
              </span>
            </span>
            <span class="text-sm opacity-70">{text}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
