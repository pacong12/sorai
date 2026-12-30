import type { Child } from "hono/jsx";
import type { NumberRow } from "../../../modules/pages/page-content.repository";
import type { PublicMessages } from "../../../i18n/public-messages";
import { SCENE_LOOKS, SceneHangings, SceneStage } from "../../scenes";
import { bodyOf } from "../../scenes/body";
import { SceneMotion } from "../../scenes/motion";
import { CoverFrame } from "../scene-cover";
import { type FormatProps, Greeting, pagesOf, Replies, Title, withPhotoPages } from "./kit";
import { galleryPages } from "../gallery";

function Steps({ m }: { m: PublicMessages }) {
  return (
    <div class="steps-nav flex items-center justify-center gap-3">
      <button type="button" data-step="-1" class="btn btn-secondary">
        {m.previous}
      </button>
      <button type="button" data-step="1" class="btn btn-secondary">
        {m.next}
      </button>
    </div>
  );
}

/** T-118: src/client/formats.ts counts it up when its screen comes in. */
const BigNumber = ({ number: { value, label } }: { number: NumberRow }) => (
  <div class="wrapped-number">
    <p class="wrapped-value" data-count={value}>
      {value}
    </p>
    <p class="wrapped-label">{label}</p>
  </div>
);

/** All of them on one screen, for a screenshot. */
const Recap = ({ numbers, title }: { numbers: NumberRow[]; title: string }) => (
  <div class="wrapped-recap">
    <p class="font-card text-3xl leading-tight text-balance [overflow-wrap:anywhere]">{title}</p>
    <dl>
      {numbers.map(({ value, label }) => (
        <div>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  </div>
);

type Slide = { id?: string; kind: "cover" | "paper" | "photo" | "number" | "recap"; node: Child };

/** Full screens swiped sideways. Without scripts it is still a row a guest can swipe or reach through the bars on top. */
export function StoryFormat(props: FormatProps) {
  const { theme, page, cover, viewer, m, parts, galleryKeys, numbers, replies, flash, music, watermark } = props;
  const { cover: ground, title } = SCENE_LOOKS[theme];
  const canAnswer = replies.some(({ id }) => id === "rsvp");
  const photos = galleryPages({ layout: page.galleryLayout, photos: galleryKeys, m }).map((node): Slide => ({ kind: "photo", node }));
  const slides: Slide[] = [
    {
      kind: "cover",
      node: (
        <div class="story-cover flex flex-col items-center gap-5 text-center">
          {!canAnswer && flash}
          <Greeting viewer={viewer} greeting={cover.greeting} />
          <CoverFrame theme={theme} occasion={page.occasion} photoKey={cover.photoKey} class="my-2" />
          <Title cover={cover} class={`text-5xl ${title}`} />
        </div>
      ),
    },
    ...numbers.map((number): Slide => ({ kind: "number", node: <BigNumber number={number} /> })),
    ...(numbers.length > 1 ? [{ kind: "recap" as const, node: <Recap numbers={numbers} title={page.title || page.senderName} /> }] : []),
    ...withPhotoPages(parts, pagesOf(parts), (group): Slide => ({ kind: "paper", node: group.map(({ node }) => node) }), photos),
    // Only these two blocks carry their own id for the bars to point at.
    ...replies.map(({ id, node }): Slide => ({ ...(id === "rsvp" || id === "wishes" ? { id } : {}), kind: "paper", node: id === "rsvp" ? [flash, node] : node })),
  ];
  const start = flash && canAnswer ? "rsvp" : "";
  return (
    <div class={`story ${ground}`} data-story={start}>
      <div aria-hidden="true" class="absolute inset-0 flex flex-col justify-end overflow-hidden">
        <SceneHangings theme={theme} />
        <SceneMotion theme={theme} occasion={page.occasion} />
        <SceneStage theme={theme} occasion={page.occasion} class="[--scene-height:clamp(14rem,40svh,28rem)]" />
      </div>
      <nav aria-label={m.menu} class="story-bars">
        {slides.map(({ id }, index) => (
          <a href={`#${id ?? `s${index + 1}`}`} aria-label={`${index + 1} / ${slides.length}`} />
        ))}
      </nav>
      <div class="story-track" tabindex={0}>
        {slides.map(({ id, kind, node }, index) => (
          <section id={id ? undefined : `s${index + 1}`} data-slide={kind} class="story-slide">
            {kind === "paper" ? <div class="story-paper flex flex-col gap-8 bg-base-100 text-base-content">{node}</div> : node}
          </section>
        ))}
      </div>
      <Steps m={m} />
      {music && <div class="music-corner">{music}</div>}
      {watermark && <div class="story-mark">{watermark}</div>}
    </div>
  );
}

/** An album. With scripts its pages turn; without, they lie below each other. */
export function BookFormat(props: FormatProps) {
  const { theme, page, cover, viewer, m, parts, galleryKeys, flash } = props;
  const { cover: ground, title } = SCENE_LOOKS[theme];
  const { heading } = bodyOf(theme) ?? {};
  const photos = galleryPages({ layout: page.galleryLayout, photos: galleryKeys, m });
  const inner = withPhotoPages<Child>(parts, pagesOf(parts), (group) => <div class="flex min-h-full flex-col justify-center gap-8">{group.map(({ node }) => node)}</div>, photos);
  return (
    <>
      <div class="book-stage relative flex flex-col items-center gap-6 bg-base-300 px-5 py-8">
        {flash && <div class="w-full max-w-md">{flash}</div>}
        <Greeting viewer={viewer} greeting={cover.greeting} class="book-greeting text-center" />
        <div id="inside" class="book" data-book={flash ? "last" : "first"}>
          <section class={`book-page book-cover relative flex flex-col items-center overflow-hidden text-center ${ground}`}>
            <div class="book-names relative z-10 flex flex-1 flex-col items-center justify-center gap-4 px-6 pt-8">
              <CoverFrame theme={theme} occasion={page.occasion} photoKey={cover.photoKey} />
              <Title cover={cover} class={`text-4xl ${title}`} />
            </div>
            <SceneStage theme={theme} occasion={page.occasion} class="shrink-0 [--scene-height:13rem]" />
            <SceneMotion theme={theme} occasion={page.occasion} />
          </section>
          {inner.map((node) => (
            <section class="book-page bg-base-100">
              <div class="book-paper">{node}</div>
            </section>
          ))}
          <section class="book-page bg-base-100">
            <div class="book-paper flex flex-col items-center justify-center gap-4 text-center">
              {heading && <span aria-hidden="true">{heading}</span>}
              <p class="font-card text-3xl text-primary [overflow-wrap:anywhere]">{page.senderName || page.title}</p>
            </div>
          </section>
        </div>
        <Steps m={m} />
      </div>
      <Replies {...props} />
    </>
  );
}
