import { contentOf, type CoverPhoto } from "../../domain/occasion-content";
import type { PageTheme } from "../../domain/themes";
import type { PageRow } from "../../modules/pages/pages.repository";
import { SCENE_LOOKS, SceneHangings, SceneStage } from "../scenes";
import { FramedPhoto } from "../scenes/body";
import { SceneMotion } from "../scenes/motion";
import type { Viewer } from "./page-view";
import { photoUrl } from "../../lib/photo-url";

export type CoverProps = { page: Pick<PageRow, "kind" | "occasion" | "title" | "senderName">; viewer: Viewer; greeting: { before: string; after: string }; from: string; /** The button that leads into the page. */ open: string; photoKey: string | undefined };

export function CoverText({ page, viewer, greeting, from, title }: Omit<CoverProps, "photoKey"> & { title: string }) {
  const names = page.kind === "card" ? page.senderName : page.title;
  return (
    <>
      {viewer.recipientName && (
        <div>
          {greeting.before && <p class="text-sm opacity-80">{greeting.before}</p>}
          <p class="text-xl font-semibold [overflow-wrap:anywhere]">
            {viewer.recipientName}
            {greeting.after && <span class="text-base font-normal opacity-80"> {greeting.after}</span>}
          </p>
        </div>
      )}
      <h1 class={`text-balance [overflow-wrap:anywhere] ${title}`}>{page.title || names}</h1>
      {page.kind === "card" && page.senderName && <p class="opacity-80">{from}</p>}
    </>
  );
}

const COVER_FRAMES: Record<CoverPhoto["frame"], string> = {
  arch: "h-36 w-28 rounded-t-full ring-4 ring-secondary ring-offset-4 ring-offset-base-100",
  circle: "size-36 rounded-full ring-4 ring-secondary ring-offset-4 ring-offset-base-100",
  portrait: "h-40 w-30 rounded-lg ring-2 ring-secondary ring-offset-8 ring-offset-base-100",
  polaroid: "size-36 -rotate-3 border-8 border-b-24 border-white shadow-lg",
  wide: "aspect-video w-full max-w-72 rounded-2xl ring-4 ring-secondary",
};

/** The owner's cover photo in the frame its occasion gives it. */
export function CoverFrame({ theme, occasion, photoKey, class: extra = "" }: { theme: PageTheme; occasion: string; photoKey: string | undefined; class?: string }) {
  if (!photoKey) return null;
  const { frame, place } = contentOf(occasion).cover;
  return (
    <div data-cover-photo={`${frame}-${place}`} class={`flex w-full justify-center ${extra}`}>
      <FramedPhoto theme={theme} shape={frame} src={photoUrl(photoKey)} alt="" size={frame === "wide" ? "[--photo:18rem]" : "[--photo:10rem]"} plain={COVER_FRAMES[frame]} />
    </div>
  );
}

/** The text on the sky, the scene standing below it and the theme's animation behind the text. The occasion decides the photo's frame and side of the title. */
export function SceneCover({ theme, photoKey, ...text }: CoverProps & { theme: PageTheme }) {
  const { cover, title } = SCENE_LOOKS[theme];
  const { occasion } = text.page;
  const { place } = contentOf(occasion).cover;
  const photo = <CoverFrame theme={theme} occasion={occasion} photoKey={photoKey} class="my-3" />;
  return (
    <header class={`relative flex min-h-svh flex-col overflow-hidden ${cover}`}>
      <SceneHangings theme={theme} />
      <div data-cover class="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-4 px-6 pt-28 pb-6 text-center">
        {place === "above" && photo}
        <CoverText {...text} title={`font-card text-5xl leading-tight sm:text-6xl ${title}`} />
        {place === "below" && photo}
        <a href="#inside" class="page-open btn mt-2 rounded-full btn-secondary">
          {text.open}
        </a>
      </div>
      <SceneStage theme={theme} occasion={occasion} class={`shrink-0 ${photoKey ? "[--scene-height:clamp(16rem,44svh,32rem)]" : ""}`} />
      <SceneMotion theme={theme} occasion={occasion} />
    </header>
  );
}
