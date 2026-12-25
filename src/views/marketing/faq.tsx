export type Questions = readonly (readonly string[])[];

export function Faq({ title, questions }: { title: string; questions: Questions }) {
  return (
    <section class="mx-auto grid w-full max-w-6xl gap-8 px-5 py-20 md:grid-cols-[1fr_2fr]">
      <h2 class="font-display text-4xl font-bold tracking-tight text-balance">{title}</h2>
      <div class="flex flex-col gap-3">
        {questions.map(([question, answer], index) => (
          <details class="group rounded-2xl bg-base-200" open={index === 0}>
            <summary class="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 font-semibold [&::-webkit-details-marker]:hidden">
              {question}
              <svg viewBox="0 0 20 20" aria-hidden="true" class="size-5 shrink-0 fill-none stroke-primary transition-transform group-open:rotate-45" stroke-width="2.5" stroke-linecap="round">
                <path d="M10 4V16M4 10H16" />
              </svg>
            </summary>
            <p class="max-w-prose px-5 pb-5 leading-relaxed opacity-80">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
