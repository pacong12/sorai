import type { Child } from "hono/jsx";
import { SCENE_LOOKS, SceneStage } from "../../scenes";
import { bodyOf } from "../../scenes/body";
import { SceneMotion } from "../../scenes/motion";
import { CoverFrame } from "../scene-cover";
import { type FormatProps, Greeting, Replies, Title } from "./kit";

type EnvelopeProps = Pick<FormatProps, "page" | "cover" | "viewer" | "flash"> & { /** What it lies on. */ ground: string; scene?: Child; band?: Child; heading?: Child; seal?: Child; /** Above the envelope: whose day it is. */ title?: string | undefined };
/** The closed envelope that comes before a page. */
export function EnvelopeStage({ page, cover, viewer, flash, ground, scene, band, heading, seal, title }: EnvelopeProps) {
  return (
    <div class={`envelope-stage relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-5 pt-10 ${ground}`} data-opens={flash ? "open" : "closed"}>
      {scene}
      <a href="#inside" data-opener class="relative z-10 flex w-full flex-col items-center gap-6">
        {title && <span class="envelope-title text-center leading-tight text-balance [overflow-wrap:anywhere]">{title}</span>}
        <Greeting viewer={viewer} greeting={cover.greeting} class="envelope-greeting text-center" />
        <span class="envelope" aria-hidden="true" data-depth="envelope">
          <span class="envelope-back">{band}</span>
          <span class="envelope-card">
            {heading}
            <span class="font-card text-2xl leading-tight text-primary [overflow-wrap:anywhere]">{page.title || page.senderName}</span>
          </span>
          <span class="envelope-pocket" />
          <span class="envelope-flap" />
          {/* Twice, since it breaks in two. */}
          <span class="envelope-seal" data-depth="seal">{seal ?? <span class="size-3 rounded-full bg-current" />}</span>
          <span class="envelope-seal envelope-seal-half" data-depth="seal">{seal ?? <span class="size-3 rounded-full bg-current" />}</span>
        </span>
        <span class="page-open btn rounded-full btn-secondary">{cover.open}</span>
      </a>
    </div>
  );
}

/** An addressed envelope. Tapping it lifts the flap, the card rises, and the page is what the card says. */
export function EnvelopeFormat(props: FormatProps) {
  const { theme, page, cover, parts, flash } = props;
  const { cover: ground, title } = SCENE_LOOKS[theme];
  const { band, heading, seal } = bodyOf(theme) ?? {};
  const scene = (
    <>
      <SceneMotion theme={theme} occasion={page.occasion} />
      <div class="absolute inset-x-0 bottom-0">
        <SceneStage theme={theme} occasion={page.occasion} class="[--scene-height:clamp(11rem,30svh,20rem)]" />
      </div>
    </>
  );
  return (
    <>
      <EnvelopeStage {...props} ground={`pb-[clamp(9rem,26svh,17rem)] ${ground}`} scene={scene} band={band} heading={heading} seal={seal} />
      <div data-opened>
        <article id="inside" class="page-body mx-auto flex w-full max-w-xl flex-col gap-12 px-5 pt-14">
          {flash}
          <header class="flex flex-col items-center gap-5 text-center">
            <CoverFrame theme={theme} occasion={page.occasion} photoKey={cover.photoKey} />
            <Title cover={cover} class={`text-5xl ${title.replace("text-secondary", "text-primary")}`} />
          </header>
          {parts.map(({ node }) => node)}
        </article>
        <Replies {...props} />
      </div>
    </>
  );
}

/** A folded paper card: the front lifts over the top edge and shows the photo; the message lies below it. */
export function FoldFormat(props: FormatProps) {
  const { theme, page, cover, viewer, parts, flash } = props;
  const { cover: ground, title } = SCENE_LOOKS[theme];
  const { band, heading } = bodyOf(theme) ?? {};
  return (
    <>
      <div class="fold-stage relative flex min-h-svh flex-col items-center overflow-hidden bg-base-300 px-5 py-10" data-opens={flash ? "open" : "closed"}>
        <Greeting viewer={viewer} greeting={cover.greeting} class="relative z-10 text-center" />
        <div class="fold">
          <a href="#inside" data-opener class="fold-front">
            <span class={`fold-face relative flex flex-col items-center overflow-hidden pt-8 text-center ${ground}`}>
              <span class="relative z-10 flex flex-col items-center gap-3 px-5">
                <Title cover={cover} class={`text-4xl ${title}`} />
                <span class="page-open btn btn-sm rounded-full btn-secondary">{cover.open}</span>
              </span>
              <span class="mt-auto w-full">
                <SceneStage theme={theme} occasion={page.occasion} class="[--scene-height:13rem]" />
              </span>
              <SceneMotion theme={theme} occasion={page.occasion} />
            </span>
            <span class="fold-face fold-back flex flex-col items-center justify-center gap-4 bg-base-100 p-6 text-center">
              {cover.photoKey ? <CoverFrame theme={theme} occasion={page.occasion} photoKey={cover.photoKey} /> : heading && <span aria-hidden="true" class="scale-150">{heading}</span>}
            </span>
          </a>
          <article id="inside" class="fold-inside bg-base-100">
            <div class="flex flex-col gap-8 px-6 py-9">
              {flash}
              {parts.map(({ node }) => node)}
              {page.kind === "card" && page.senderName && <p class="text-center font-card text-2xl [overflow-wrap:anywhere]">{page.senderName}</p>}
            </div>
            {band && <div aria-hidden="true">{band}</div>}
          </article>
        </div>
      </div>
      <Replies {...props} />
    </>
  );
}
