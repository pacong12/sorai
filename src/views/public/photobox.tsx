import { BOX_LAYOUT_NAMES, BOX_LOOKS, BOX_PAPERS } from "../../domain/photobox";
import type { PublicMessages } from "../../i18n/public-messages";
import { Card, Field } from "../ui";
import { PageHeading } from "./blocks";

function Options<T extends string>({ label, name, options, labels }: { label: string; name: string; options: readonly T[]; labels: Record<T, string> }) {
  return (
    <div role="radiogroup" aria-label={label} class="flex flex-wrap items-center gap-2">
      <span class="w-full text-sm opacity-80">{label}</span>
      {options.map((option, index) => (
        <label class="btn btn-outline btn-sm has-checked:btn-primary has-focus-visible:outline-2">
          <input type="radio" name={name} value={option} checked={index === 0} class="sr-only" />
          {labels[option]}
        </label>
      ))}
    </div>
  );
}

type Props = { action: string; title: string; day: string; m: PublicMessages };

/** T-117: hidden until src/client/photobox.ts knows that this phone has a camera to use. */
export function Photobox({ action, title, day, m }: Props) {
  return (
    <section id="photobox" hidden data-photobox data-action={action} data-title={title} data-day={day} data-denied={m.boxDenied} data-sending={m.sendingPhotos} data-failed={m.boxFailed} data-full={m.album_full} class="flex flex-col gap-4">
      <PageHeading>{m.photobox}</PageHeading>
      <Card>
        <p>{m.boxLead}</p>
        <button type="button" data-box-open class="btn btn-primary">
          {m.boxOpen}
        </button>
        <div data-box-stage hidden class="box-stage flex flex-col gap-4">
          <div class="box-view relative mx-auto w-full overflow-hidden rounded-box bg-neutral">
            <video data-box-camera playsinline muted aria-label={m.photobox} class="size-full object-cover" />
            <p data-box-count aria-live="assertive" class="box-count absolute inset-0 grid place-items-center font-bold text-white" />
            <div data-box-flash aria-hidden="true" class="box-flash absolute inset-0 bg-white" />
          </div>
          <fieldset data-box-choices class="flex flex-col gap-3">
            <Options label={m.boxFrame} name="layout" options={BOX_LAYOUT_NAMES} labels={m.boxLayouts} />
            <Options label={m.boxPaper} name="paper" options={BOX_PAPERS} labels={m.boxPapers} />
            <Options label={m.boxLook} name="look" options={BOX_LOOKS} labels={m.boxLooks} />
          </fieldset>
          <div class="flex flex-wrap gap-2">
            <button type="button" data-box-start class="btn btn-primary">
              {m.boxStart}
            </button>
            <button type="button" data-box-turn class="btn btn-outline">
              {m.boxTurn}
            </button>
          </div>
        </div>
        <div data-box-result hidden class="flex flex-col gap-4">
          <canvas data-box-print role="img" aria-label={m.boxPrint} class="mx-auto max-h-[70svh] max-w-full rounded shadow-lg" />
          <Field label={m.nameOptional} name="box-name" maxLength={80} autocomplete="name" />
          <p class="text-sm opacity-80">{m.boxNote}</p>
          <div class="flex flex-wrap gap-2">
            <button type="button" data-box-send class="btn btn-primary">
              {m.boxSend}
            </button>
            <button type="button" data-box-save class="btn btn-outline">
              {m.boxSave}
            </button>
            <button type="button" data-box-again class="btn btn-ghost">
              {m.boxAgain}
            </button>
          </div>
        </div>
        <p role="status" data-box-status class="text-sm empty:hidden" />
      </Card>
    </section>
  );
}
