const HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "www.youtube-nocookie.com"]);
const VIDEO_ID = /^[\w-]{11}$/;
/** Addresses that carry the id in the path: a short, a live stream or an embed. */
const ID_IN_PATH = /^\/(?:shorts|live|embed|v)\/([^/]+)/;

/** The id of the video a YouTube link leads to; null for anything else. Only the id is kept, so nothing else of the link reaches the page. */
export function parseYoutubeId(raw: string): string | null {
  const text = raw.trim();
  let url: URL;
  try {
    // People copy the address without its beginning, too.
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  let id: string | null | undefined;
  if (url.hostname === "youtu.be") id = url.pathname.split("/")[1];
  else if (HOSTS.has(url.hostname)) id = url.pathname === "/watch" ? url.searchParams.get("v") : ID_IN_PATH.exec(url.pathname)?.[1];
  return id && VIDEO_ID.test(id) ? id : null;
}

export const youtubeLink = (id: string) => `https://www.youtube.com/watch?v=${id}`;
/** The player that sets no cookies until the guest plays the video. */
export const YOUTUBE_PLAYER = "https://www.youtube-nocookie.com";
