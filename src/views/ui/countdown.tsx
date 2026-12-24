export type CountdownLabels = { title: string; days: string; hours: string; minutes: string; seconds: string };
const UNITS = ["days", "hours", "minutes", "seconds"] as const;

/**
 * daisyUI countdown. Hidden until the browser script fills in the values,
 * because the digits come from a CSS variable that inline styles (blocked by CSP) cannot set server-side.
 */
export function Countdown({ target, labels }: { target: string; labels: CountdownLabels }) {
  return (
    <section data-countdown={target} hidden class="flex flex-col items-center gap-4" aria-label={labels.title}>
      <h2 class="page-heading text-center text-2xl font-semibold text-primary">{labels.title}</h2>
      <div class="flex flex-wrap justify-center gap-4 text-center">
        {UNITS.map((unit) => (
          <div class="flex min-w-16 flex-col items-center page-tile rounded-box bg-base-200 p-3">
            <span class="countdown font-mono text-4xl">
              <span data-unit={unit} aria-live="polite">
                0
              </span>
            </span>
            <span class="page-tile-label text-sm opacity-70">{labels[unit]}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
