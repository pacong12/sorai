/** Records one voice message in the browser; used by the public pages and the dashboard. */
export type Recording = { stop: () => void; /** null when nothing was recorded. */ done: Promise<File | null> };

/** Every browser plays MP4; the others are what older Chrome and Firefox can write. */
const TYPES = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg"];
const BITS_PER_SECOND = 48_000;

export const canRecord = () => typeof MediaRecorder !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);

/** Asks for the microphone; rejects when it is not allowed or there is none. */
export async function startRecording(maxSeconds: number, onSecond: (seconds: number) => void): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mimeType = TYPES.find((type) => MediaRecorder.isTypeSupported(type));
  const recorder = new MediaRecorder(stream, { audioBitsPerSecond: BITS_PER_SECOND, ...(mimeType ? { mimeType } : {}) });
  const pieces: Blob[] = [];
  let seconds = 0;
  const stop = () => {
    if (recorder.state !== "inactive") recorder.stop();
  };
  const done = new Promise<File | null>((resolve) => {
    recorder.addEventListener("dataavailable", ({ data }) => {
      if (data.size > 0) pieces.push(data);
    });
    recorder.addEventListener("stop", () => {
      window.clearInterval(clock);
      // Also turns off the red light of the microphone.
      for (const track of stream.getTracks()) track.stop();
      resolve(pieces.length > 0 ? new File(pieces, "voice", { type: recorder.mimeType }) : null);
    });
  });
  const clock = window.setInterval(() => {
    seconds += 1;
    onSecond(seconds);
    if (seconds >= maxSeconds) stop();
  }, 1000);
  recorder.start();
  onSecond(0);
  return { stop, done };
}

export const clockText = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
