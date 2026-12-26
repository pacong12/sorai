import { MAX_VOICE_SECONDS } from "../../domain/voice";
import type { PublicMessages } from "../../i18n/public-messages";
import { PageHeading } from "./blocks";

export const VoicePlayer = ({ voiceKey, label }: { voiceKey: string; label: string }) => <audio src={`/voice/${voiceKey}`} controls preload="none" aria-label={label} class="w-full max-w-sm" />;

/** T-093: the sender says it out loud. */
export function VoiceBlock({ voiceKey, m }: { voiceKey: string | null; m: PublicMessages }) {
  if (!voiceKey) return null;
  return (
    <section data-reveal class="flex flex-col items-center gap-4">
      <PageHeading>{m.voice}</PageHeading>
      <VoicePlayer voiceKey={voiceKey} label={m.voice} />
    </section>
  );
}

/** Shown by src/client/voice-field.ts, and only in a browser that can record. */
export function VoiceField({ m }: { m: PublicMessages }) {
  return (
    <div hidden data-voice-field={MAX_VOICE_SECONDS} data-denied={m.voiceDenied} class="flex flex-col gap-2">
      <p class="text-sm font-medium">{m.addVoice}</p>
      <input type="file" name="voice" class="hidden" tabindex={-1} aria-hidden="true" />
      <div class="flex flex-wrap items-center gap-3">
        <button type="button" data-voice-start class="btn btn-secondary btn-outline">
          {m.voiceStart}
        </button>
        <button type="button" data-voice-stop hidden class="btn btn-secondary">
          <span aria-hidden="true" class="size-3 animate-pulse rounded-full bg-error" />
          {m.voiceStop} <span data-voice-clock class="tabular-nums" />
        </button>
        <audio data-voice-preview controls hidden aria-label={m.voice} class="w-full min-w-0" />
        <button type="button" data-voice-remove hidden class="btn btn-ghost">
          {m.voiceRemove}
        </button>
      </div>
      <p role="alert" data-voice-problem class="text-sm text-error empty:hidden" />
    </div>
  );
}
