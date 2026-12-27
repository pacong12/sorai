/** Sends one photo to the album of the guests. Gives back the code of the problem, or null. */
export async function sendPhoto(action: string, photo: Blob, name: string): Promise<string | null> {
  const body = new FormData();
  body.set("name", name);
  body.set("file", photo, "photo.jpg");
  const answer = await fetch(action, { method: "POST", body });
  if (answer.ok) return null;
  return ((await answer.json()) as { error?: string }).error ?? "failed";
}
