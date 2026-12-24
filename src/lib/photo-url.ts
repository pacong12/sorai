/** Where a page's photo is served. The demo pages use pictures of our own, whose key is already an address. */
export const photoUrl = (key: string): string => (key.startsWith("/") ? key : `/media/${key}`);
