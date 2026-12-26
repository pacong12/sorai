import { canRecord, clockText, startRecording } from "./recorder";

/** T-093: a recording joins the form as an ordinary file, so the form is still sent by the browser itself. */
function setupField(field: HTMLElement): void {
  const part = <E extends HTMLElement>(name: string) => field.querySelector<E>(name);
  const file = part<HTMLInputElement>('input[name="voice"]');
  const start = part<HTMLButtonElement>("[data-voice-start]");
  const stop = part<HTMLButtonElement>("[data-voice-stop]");
  const remove = part<HTMLButtonElement>("[data-voice-remove]");
  const clock = part("[data-voice-clock]");
  const player = part("[data-voice-preview]");
  const preview = player?.querySelector("audio");
  const problem = part("[data-voice-problem]");
  const message = field.closest("form")?.querySelector("textarea");
  const send = field.closest("form")?.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (!file || !start || !stop || !remove || !clock || !player || !preview || !problem) return;

  const show = (state: "empty" | "recording" | "ready") => {
    start.hidden = state !== "empty";
    stop.hidden = state !== "recording";
    player.hidden = remove.hidden = state !== "ready";
    // Sent halfway, the recording would be lost.
    if (send) send.disabled = state === "recording";
    // A voice is enough on its own.
    if (message) message.required = state !== "ready";
  };

  start.addEventListener("click", async () => {
    problem.textContent = "";
    start.disabled = true;
    try {
      const recording = await startRecording(Number(field.dataset.voiceField), (seconds) => {
        clock.textContent = clockText(seconds);
      });
      show("recording");
      stop.onclick = recording.stop;
      stop.focus();
      const voice = await recording.done;
      if (!voice) return show("empty");
      const files = new DataTransfer();
      files.items.add(voice);
      file.files = files.files;
      preview.src = URL.createObjectURL(voice);
      show("ready");
      remove.focus();
    } catch {
      show("empty");
      problem.textContent = field.dataset.denied ?? "";
    } finally {
      start.disabled = false;
    }
  });
  remove.addEventListener("click", () => {
    file.value = "";
    URL.revokeObjectURL(preview.src);
    preview.removeAttribute("src");
    preview.load();
    show("empty");
    start.focus();
  });
  field.hidden = false;
}

export function setupVoiceFields(): void {
  if (!canRecord()) return;
  for (const field of document.querySelectorAll<HTMLElement>("[data-voice-field]")) setupField(field);
}
