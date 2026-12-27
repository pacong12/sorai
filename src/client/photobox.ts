import { BOX_LAYOUTS, type Box, type BoxLayoutName, type BoxLook, type BoxPaper, boxPlan, isBoxLayout } from "../domain/photobox";
import { sendPhoto } from "./guest-upload";

/** T-117: takes the shots with a countdown and prints them in a frame. Nothing leaves the phone until the guest sends it. */
const COUNT_FROM = 3;
const SECOND_MS = 1000;
const BETWEEN_MS = 700;
const FLASH_MS = 160;
const QUALITY = 0.86;
const PAPER_COLORS: Record<BoxPaper, [paper: string, ink: string]> = {
  light: ["--color-base-100", "--color-base-content"],
  color: ["--color-primary", "--color-primary-content"],
  dark: ["--color-neutral", "--color-neutral-content"],
};

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** By hand, because canvas filters do not work in Safari. */
function applyLook(pen: CanvasRenderingContext2D, { width, height }: HTMLCanvasElement, look: BoxLook): void {
  if (look === "natural") return;
  const picture = pen.getImageData(0, 0, width, height);
  const { data } = picture;
  for (let i = 0; i < data.length; i += 4) {
    const [r = 0, g = 0, b = 0] = [data[i], data[i + 1], data[i + 2]];
    const grey = r * 0.3 + g * 0.59 + b * 0.11;
    if (look === "mono") data[i] = data[i + 1] = data[i + 2] = (grey - 128) * 1.12 + 132;
    else {
      data[i] = r * 0.88 + grey * 0.12 + 20;
      data[i + 1] = g * 0.88 + grey * 0.12 + 8;
      data[i + 2] = b * 0.78 + grey * 0.1;
    }
  }
  pen.putImageData(picture, 0, 0);
}

/** What the guest saw: cut to the shape of the frame, and as in a mirror with the front camera. */
function shoot(video: HTMLVideoElement, { width, height }: Box, isMirrored: boolean, look: BoxLook): HTMLCanvasElement {
  const shot = document.createElement("canvas");
  shot.width = Math.round(width);
  shot.height = Math.round(height);
  const pen = shot.getContext("2d");
  if (!pen) throw new Error("no canvas");
  const scale = Math.max(shot.width / video.videoWidth, shot.height / video.videoHeight);
  const [w, h] = [video.videoWidth * scale, video.videoHeight * scale];
  pen.save();
  if (isMirrored) {
    pen.translate(shot.width, 0);
    pen.scale(-1, 1);
  }
  pen.drawImage(video, (shot.width - w) / 2, (shot.height - h) / 2, w, h);
  pen.restore();
  applyLook(pen, shot, look);
  return shot;
}

/** One line in the middle, made smaller until it fits. */
function line(pen: CanvasRenderingContext2D, text: string, { x, width }: Box, y: number, size: number, font: string): void {
  let fitted = size;
  do {
    pen.font = `${fitted}px ${font}`;
    fitted -= 2;
  } while (pen.measureText(text).width > width && fitted > size * 0.35);
  pen.fillText(text, x + width / 2, y, width);
}

type Words = { title: string; day: string; titleFont: string; bodyFont: string };

function print(canvas: HTMLCanvasElement, shots: HTMLCanvasElement[], layout: BoxLayoutName, [paper, ink]: [string, string], { title, day, titleFont, bodyFont }: Words): void {
  const { width } = BOX_LAYOUTS[layout];
  const { height, footer, places } = boxPlan(BOX_LAYOUTS[layout]);
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("no canvas");
  pen.fillStyle = paper;
  pen.fillRect(0, 0, width, height);
  places.forEach((place, index) => {
    const shot = shots[index];
    if (shot) pen.drawImage(shot, place.x, place.y, place.width, place.height);
  });
  pen.fillStyle = pen.strokeStyle = ink;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  line(pen, title, footer, footer.y + footer.height * (day ? 0.42 : 0.5), width * 0.095, titleFont);
  if (!day) return;
  pen.globalAlpha = 0.8;
  line(pen, day, footer, footer.y + footer.height * 0.74, width * 0.036, bodyFont);
  pen.globalAlpha = 1;
}

function setupBox(box: HTMLElement): void {
  const part = <E extends HTMLElement>(name: string) => {
    const found = box.querySelector<E>(`[data-box-${name}]`);
    if (!found) throw new Error(`photobox without ${name}`);
    return found;
  };
  const [open, stage, result] = [part<HTMLButtonElement>("open"), part("stage"), part("result")];
  const [video, count, flash, status] = [part<HTMLVideoElement>("camera"), part("count"), part("flash"), part("status")];
  const [start, turn, choices] = [part<HTMLButtonElement>("start"), part<HTMLButtonElement>("turn"), part<HTMLFieldSetElement>("choices")];
  const [canvas, send, save, again] = [part<HTMLCanvasElement>("print"), part<HTMLButtonElement>("send"), part<HTMLButtonElement>("save"), part<HTMLButtonElement>("again")];
  const name = box.querySelector<HTMLInputElement>('input[name="box-name"]');
  const { action = "", title = "", day = "", denied = "", sending = "", failed = "", full = "" } = box.dataset;
  let stream: MediaStream | null = null;
  let facing: "user" | "environment" = "user";

  const chosen = (group: string) => box.querySelector<HTMLInputElement>(`input[name="${group}"]:checked`)?.value ?? "";
  const layoutOf = (): BoxLayoutName => {
    const value = chosen("layout");
    return isBoxLayout(value) ? value : "strip";
  };
  const showChoice = () => {
    stage.dataset.layout = layoutOf();
    stage.dataset.look = chosen("look");
  };
  const stop = () => {
    for (const track of stream?.getTracks() ?? []) track.stop();
    stream = null;
  };
  const show = (state: "closed" | "camera" | "print") => {
    open.hidden = state !== "closed";
    stage.hidden = state !== "camera";
    result.hidden = state !== "print";
  };

  const begin = async () => {
    status.textContent = "";
    open.disabled = turn.disabled = true;
    stop();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1440 } } });
      video.srcObject = stream;
      video.toggleAttribute("data-mirrored", facing === "user");
      show("camera");
      await video.play();
    } catch {
      stop();
      show("closed");
      status.textContent = denied;
    } finally {
      open.disabled = turn.disabled = false;
    }
  };

  const take = async () => {
    const layout = layoutOf();
    const { places } = boxPlan(BOX_LAYOUTS[layout]);
    const shots: HTMLCanvasElement[] = [];
    start.disabled = turn.disabled = choices.disabled = true;
    try {
      for (const [index, place] of places.entries()) {
        for (let left = COUNT_FROM; left > 0; left -= 1) {
          count.textContent = String(left);
          await wait(SECOND_MS);
          // The guest left, or the camera was taken away.
          if (!stream?.active) return show("closed");
        }
        count.textContent = "";
        shots.push(shoot(video, place, facing === "user", chosen("look") as BoxLook));
        flash.toggleAttribute("data-on", true);
        await wait(FLASH_MS);
        flash.removeAttribute("data-on");
        if (index < places.length - 1) await wait(BETWEEN_MS);
      }
      const colors = getComputedStyle(box);
      const [paper, ink] = PAPER_COLORS[chosen("paper") as BoxPaper] ?? PAPER_COLORS.light;
      const heading = document.querySelector("h1");
      const bodyFont = colors.fontFamily;
      print(canvas, shots, layout, [colors.getPropertyValue(paper).trim(), colors.getPropertyValue(ink).trim()], { title, day, bodyFont, titleFont: heading ? getComputedStyle(heading).fontFamily : bodyFont });
      stop();
      show("print");
      send.disabled = false;
      result.scrollIntoView({ block: "nearest" });
    } finally {
      count.textContent = "";
      start.disabled = turn.disabled = choices.disabled = false;
    }
  };

  const picture = () => new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no picture"))), "image/jpeg", QUALITY));

  const keep = async () => {
    const file = new File([await picture()], "photobox.jpg", { type: "image/jpeg" });
    // On a phone this is the way into its own photos.
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) return void navigator.share({ files: [file] }).catch(() => undefined);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  };

  const share = async () => {
    send.disabled = true;
    status.textContent = sending;
    const problem = await picture().then((blob) => sendPhoto(action, blob, name?.value ?? "")).catch(() => "failed");
    if (!problem) return window.location.assign(`${action}?msg=ok_photos`);
    status.textContent = problem === "album_full" ? full : failed;
    send.disabled = false;
  };

  open.addEventListener("click", () => void begin());
  again.addEventListener("click", () => void begin());
  start.addEventListener("click", () => void take());
  turn.addEventListener("click", () => {
    facing = facing === "user" ? "environment" : "user";
    void begin();
  });
  save.addEventListener("click", () => void keep());
  send.addEventListener("click", () => void share());
  choices.addEventListener("change", showChoice);
  window.addEventListener("pagehide", stop);
  showChoice();
  show("closed");
  box.hidden = false;
}

for (const box of document.querySelectorAll<HTMLElement>("[data-photobox]")) if ("mediaDevices" in navigator) setupBox(box);
