import { SCENE_LOOKS, SceneHangings, SceneStage } from "../../scenes";
import { bodyOf } from "../../scenes/body";
import { SceneMotion } from "../../scenes/motion";
import { CoverFrame } from "../scene-cover";
import { BigDay, EventLines, type FormatProps, Greeting, Replies, Title, without } from "./kit";

/** One card with everything on it. Nothing to open: the drawing, the names and the facts are there at once. */
export function SheetFormat(props: FormatProps) {
  const { theme, page, cover, viewer, parts, flash, locale, events } = props;
  const { cover: ground, title } = SCENE_LOOKS[theme];
  return (
    <>
      <div class={`sheet-ground relative ${ground}`}>
        <SceneMotion theme={theme} occasion={page.occasion} />
        <article id="inside" class="sheet relative z-10 mx-auto flex w-full max-w-lg flex-col overflow-hidden bg-base-100 text-base-content">
          <header class={`relative flex flex-col items-center gap-3 overflow-hidden px-6 pt-8 text-center ${ground}`}>
            <Greeting viewer={viewer} greeting={cover.greeting} />
            <Title cover={cover} class={`text-4xl ${title}`} />
            <SceneStage theme={theme} occasion={page.occasion} class="[--scene-height:15rem]" />
          </header>
          <div class="sheet-text flex flex-col gap-9 px-6 py-9">
            {(flash || events.length > 0 || cover.photoKey) && (
              <div class="sheet-facts flex flex-col gap-9">
                {flash}
                {events.length > 0 && (
                  <section class="flex flex-col gap-5">
                    <div class="text-primary">
                      <BigDay events={events} locale={locale} />
                    </div>
                    <EventLines {...props} />
                  </section>
                )}
                <CoverFrame theme={theme} occasion={page.occasion} photoKey={cover.photoKey} />
              </div>
            )}
            <div class="flex flex-col gap-9">{without(parts, "events").map(({ node }) => node)}</div>
          </div>
        </article>
      </div>
      <Replies {...props} />
    </>
  );
}

/** A poster on a wall: the title and the day as large as they go, the drawing across the whole foot. */
export function PosterFormat(props: FormatProps) {
  const { theme, page, cover, viewer, parts, flash, locale, events } = props;
  const { cover: ground, title } = SCENE_LOOKS[theme];
  const first = events[0];
  return (
    <>
      <header class={`poster relative flex min-h-svh flex-col overflow-hidden ${ground}`}>
        <SceneHangings theme={theme} />
        <SceneMotion theme={theme} occasion={page.occasion} />
        <div class="poster-text relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 pt-24">
          <Greeting viewer={viewer} greeting={cover.greeting} />
          <Title cover={cover} class={`poster-title ${title}`} />
          <BigDay events={events} locale={locale} />
        </div>
        {cover.photoKey && (
          <div class="poster-photo relative z-10 mx-auto -mb-10 w-full max-w-3xl px-6 pt-4">
            <CoverFrame theme={theme} occasion={page.occasion} photoKey={cover.photoKey} class="justify-end" />
          </div>
        )}
        <SceneStage theme={theme} occasion={page.occasion} class="shrink-0 [--scene-height:clamp(15rem,40svh,30rem)]" />
        {first && (
          <p class="relative z-10 bg-neutral px-6 py-4 text-center text-lg text-neutral-content [overflow-wrap:anywhere]">
            {first.startsAt.slice(11).replace(":", ".")}, {first.venueName}
          </p>
        )}
      </header>
      <Replies {...props} before={<div id="inside" class="page-parts flex flex-col gap-12">{flash}{parts.map(({ node }) => node)}</div>} />
    </>
  );
}

/** An entry ticket with the guest's name on the stub, and the check-in code where the plan has one. */
export function TicketFormat(props: FormatProps) {
  const { theme, page, cover, viewer, m, parts, flash, locale, events, checkinQr } = props;
  const { cover: ground, title } = SCENE_LOOKS[theme];
  const seal = bodyOf(theme)?.seal;
  return (
    <>
      <div class="ticket-ground bg-neutral px-4 py-10">
        {flash && <div class="mx-auto max-w-lg">{flash}</div>}
        <article id="inside" class="ticket mx-auto w-full max-w-lg">
          <div class="ticket-main overflow-hidden bg-base-100">
            <header class={`relative flex flex-col items-center gap-2 overflow-hidden px-6 pt-8 text-center ${ground}`}>
              <div class="relative z-10">
                <Title cover={cover} class={`text-4xl ${title}`} />
              </div>
              <SceneStage theme={theme} occasion={page.occasion} class="[--scene-height:12rem]" />
              <SceneMotion theme={theme} occasion={page.occasion} />
            </header>
            <div class="flex flex-col gap-6 px-6 pt-6 pb-10">
              <div class="text-primary">
                <BigDay events={events} locale={locale} />
              </div>
              <EventLines {...props} />
            </div>
          </div>
          <div class="ticket-stub flex items-center justify-between gap-4 bg-base-100 px-6 pt-9 pb-7">
            <div class="min-w-0">
              <Greeting viewer={viewer} greeting={cover.greeting} />
              <p class="text-sm opacity-80">{m.admits(viewer.paxQuota)}</p>
              {checkinQr && <p class="mt-2 text-sm">{m.checkinHint}</p>}
            </div>
            {checkinQr ? <img src={checkinQr} alt={m.checkinTitle} width={128} height={128} class="shrink-0 bg-white p-1.5" /> : seal && <span aria-hidden="true" class="ticket-seal">{seal}</span>}
          </div>
        </article>
      </div>
      <Replies
        {...props}
        before={
          <>
            <CoverFrame theme={theme} occasion={page.occasion} photoKey={cover.photoKey} />
            {without(parts, "events").map(({ node }) => node)}
          </>
        }
      />
    </>
  );
}
