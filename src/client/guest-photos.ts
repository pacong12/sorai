/** T-095: makes each photo smaller before it is sent, which also drops where it was taken, and sends them one by one. */
const LONGEST_SIDE = 2000;
const QUALITY = 0.82;

async function smaller(photo: File): Promise<Blob> {
  const image = await createImageBitmap(photo, { imageOrientation: "from-image" });
  const scale = Math.min(1, LONGEST_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("no canvas");
  // A see-through picture would turn black as a JPEG.
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no picture"))), "image/jpeg", QUALITY));
}

async function send(action: string, photo: File, name: string): Promise<string | null> {
  const body = new FormData();
  body.set("name", name);
  body.set("file", await smaller(photo), "photo.jpg");
  const answer = await fetch(action, { method: "POST", body });
  if (answer.ok) return null;
  return ((await answer.json()) as { error?: string }).error ?? "failed";
}

for (const fields of document.querySelectorAll<HTMLElement>("[data-guest-photos]")) {
  const form = fields.closest("form");
  const input = fields.querySelector<HTMLInputElement>('input[type="file"]');
  const name = fields.querySelector<HTMLInputElement>('input[name="name"]');
  const button = fields.querySelector("button");
  const progress = fields.querySelector("[data-photo-progress]");
  if (!form || !input || !name || !button || !progress) continue;
  const chosen = fields.querySelector("[data-chosen]");
  const showChosen = () => chosen && (chosen.textContent = [...(input.files ?? [])].map((photo) => photo.name).join(", "));
  input.addEventListener("change", showChosen);
  button.disabled = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const photos = [...(input.files ?? [])];
    const failed: File[] = [];
    let isFull = false;
    button.disabled = true;
    for (const [index, photo] of photos.entries()) {
      progress.textContent = `${fields.dataset.sending ?? ""} ${index + 1}/${photos.length}`;
      const problem = isFull ? "album_full" : await send(form.action, photo, name.value).catch(() => "failed");
      if (problem === "album_full") isFull = true;
      if (problem) failed.push(photo);
    }
    if (failed.length === 0) {
      window.location.assign(`${form.action}?msg=ok_photos`);
      return;
    }
    // Only what did not arrive stays chosen, so trying again sends nothing twice.
    const rest = new DataTransfer();
    for (const photo of failed) rest.items.add(photo);
    input.files = rest.files;
    showChosen();
    progress.textContent = `${isFull ? fields.dataset.full : fields.dataset.failed} (${failed.length}/${photos.length})`;
    button.disabled = false;
  });
}
