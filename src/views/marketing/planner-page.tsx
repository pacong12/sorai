import type { Child } from "hono/jsx";
import { COMMON_TASKS, CUSTOM_TASKS, type PlanTaskKey } from "../../domain/planner";
import { sitePath } from "../../lib/languages";
import { customsFor, planTaskNames } from "../../i18n/plan-tasks";
import type { Locale } from "../../i18n/locales";
import { fillIn, plannerTexts, type PlannerTexts } from "../../i18n/planner-texts";
import type { SiteMessages } from "../../i18n/site-messages";
import { BAND, ClosingBand, pageTitle, PLANNER_PATH, SiteShell } from "./site-shell";
import { breadcrumbs } from "./structured-data";

/** Where the checklist starts a new heading: days before the wedding, and how people say them. */
const MARKS = [[360, 12, "month"], [270, 9, "month"], [180, 6, "month"], [90, 3, "month"], [60, 2, "month"], [30, 1, "month"], [14, 2, "week"], [7, 1, "week"], [1, 1, "day"]] as const;
const TASKS = Object.entries(COMMON_TASKS) as [PlanTaskKey, number][];

type Group = { label: string; tasks: readonly PlanTaskKey[] };

/** The common tasks under the time by which they start to matter. */
export function checklistGroups(locale: Locale, t: PlannerTexts): Group[] {
  const before = MARKS.map(([from, count, unit], index) => {
    const until = MARKS[index + 1]?.[0] ?? 0;
    const time = new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "long" }).format(count);
    return { label: fillIn(t.before, time), tasks: TASKS.filter(([, days]) => days <= from && days > until).map(([key]) => key) };
  });
  return [...before, { label: t.after, tasks: TASKS.filter(([, days]) => days <= 0).map(([key]) => key) }].filter(({ tasks }) => tasks.length > 0);
}

const Box = ({ isDone }: { isDone: boolean }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true" class="mt-0.5 size-6 shrink-0 fill-none stroke-primary" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="2" y="2" width="16" height="16" rx="4.5" class={isDone ? "fill-primary" : ""} />
    {isDone && <path d="M6 10.300 9 13.200 14.200 7.200" class="stroke-primary-content" />}
  </svg>
);

/** A corner of the real planner: some tasks and how far the money goes. */
function Preview({ t, names }: { t: PlannerTexts; names: Record<PlanTaskKey, string> }) {
  const tasks = [["budget", true], ["venue", true], ["catering", false], ["photographer", false]] as const;
  const money = [["venue", 92], ["catering", 64], ["decor", 30]] as const;
  return (
    <div class="flex w-full max-w-md flex-col gap-6 self-center rounded-3xl bg-base-100 p-6 text-base-content shadow-xl sm:p-8 md:rotate-1 dark:bg-base-300">
      <ul class="flex flex-col gap-3">
        {tasks.map(([key, isDone]) => (
          <li class="flex gap-3">
            <Box isDone={isDone} />
            <span class={isDone ? "line-through opacity-70" : "font-medium"}>{names[key]}</span>
          </li>
        ))}
      </ul>
      <ul class="flex flex-col gap-3 border-t border-base-content/15 pt-5">
        {money.map(([category, share]) => (
          <li class="flex flex-col gap-1.5">
            <span class="text-sm font-medium">{t.categories[category]}</span>
            <svg viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true" class="h-2 w-full rounded-full bg-base-content/15 rtl:-scale-x-100">
              <rect width={share} height="4" class="fill-primary" />
            </svg>
          </li>
        ))}
      </ul>
    </div>
  );
}

const Heading = ({ children }: { children: Child }) => <h2 class="font-display text-4xl font-bold tracking-tight text-balance sm:text-5xl">{children}</h2>;

function TaskList({ tasks, names }: { tasks: readonly PlanTaskKey[]; names: Record<PlanTaskKey, string> }) {
  return (
    <ul class="flex flex-col gap-3 text-lg leading-relaxed">
      {tasks.map((key) => (
        <li class="flex gap-3">
          <Box isDone={false} />
          <span class="min-w-0">{names[key]}</span>
        </li>
      ))}
    </ul>
  );
}

const StartPlan = ({ t }: { t: PlannerTexts }) => (
  <a href="/app/planner" class="btn btn-primary min-h-13 self-start px-8 text-lg">
    {t.start}
  </a>
);

/** T-122: what the wedding planner does, with the whole checklist to read before signing up. */
export function PlannerPage({ locale, m }: { locale: Locale; m: SiteMessages }) {
  const t = plannerTexts(locale);
  const names = planTaskNames(locale);
  const features = [[t.featureTasks, t.featureTasksText], [t.featureBudget, t.featureBudgetText], [t.featureTogether, t.featureTogetherText], [t.featureGuests, t.featureGuestsText]] as const;
  return (
    <SiteShell title={pageTitle(t.pageTitle)} description={t.pageIntro} locale={locale} m={m} path={PLANNER_PATH} structuredData={[breadcrumbs([{ name: t.planner, path: PLANNER_PATH }], locale)]}>
      <section class={`overflow-hidden ${BAND}`}>
        <div class="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 py-14 md:grid-cols-[1.3fr_1fr]">
          <div class="flex min-w-0 flex-col gap-6">
            <h1 class="font-display text-4xl font-extrabold tracking-tight text-balance hyphens-auto sm:text-6xl dark:text-secondary">{t.pageTitle}</h1>
            <p class="max-w-2xl text-lg leading-relaxed">{t.pageIntro}</p>
            <StartPlan t={t} />
          </div>
          <Preview t={t} names={names} />
        </div>
      </section>
      <section class="mx-auto grid w-full max-w-6xl gap-x-14 gap-y-10 px-5 py-16 md:grid-cols-2">
        {features.map(([title, text]) => (
          <div class="flex flex-col gap-2">
            <h2 class="font-display text-2xl font-bold text-balance">{title}</h2>
            <p class="max-w-prose text-lg leading-relaxed">{text}</p>
          </div>
        ))}
      </section>
      <section class="bg-base-200">
        <div class="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-16">
          <Heading>{t.listTitle}</Heading>
          <ol class="flex flex-col">
            {checklistGroups(locale, t).map(({ label, tasks }) => (
              <li class="grid gap-4 border-t border-base-content/15 py-7 md:grid-cols-[1fr_2.5fr]">
                <h3 class="font-display text-2xl font-bold">{label}</h3>
                <TaskList tasks={tasks} names={names} />
              </li>
            ))}
          </ol>
          <StartPlan t={t} />
        </div>
      </section>
      <section class="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-16">
        <Heading>{t.customs}</Heading>
        <div class="grid gap-x-14 gap-y-10 md:grid-cols-2">
          {customsFor(locale).map((custom) => (
            <div class="flex flex-col gap-4">
              <h3 class="font-display text-2xl font-bold">{t.customNames[custom]}</h3>
              <TaskList tasks={Object.keys(CUSTOM_TASKS[custom]) as PlanTaskKey[]} names={names} />
            </div>
          ))}
        </div>
      </section>
      <ClosingBand m={m} locale={locale} />
    </SiteShell>
  );
}

/** On the wedding catalog, for couples who are still far from sending anything. */
export function PlannerNote({ locale }: { locale: Locale }) {
  const t = plannerTexts(locale);
  return (
    <section class="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-10 gap-y-4 px-5 pb-14">
      <div class="flex min-w-0 flex-col gap-1">
        <h2 class="font-display text-2xl font-bold">{t.planner}</h2>
        <p class="max-w-prose text-lg leading-relaxed">{t.intro}</p>
      </div>
      <a href={sitePath(PLANNER_PATH, locale)} class="btn btn-outline min-h-12 px-6">
        {t.start}
      </a>
    </section>
  );
}
