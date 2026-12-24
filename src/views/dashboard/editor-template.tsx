import { PAGE_THEMES, templateAllowed, type TemplateTier } from "../../domain/themes";
import type { TemplateChoice } from "../../modules/pages/template.repository";
import { Button, Card, Form } from "../ui";

export type TemplatePicker = { choices: TemplateChoice[]; planCode: string };

const TIER_LABEL: Record<TemplateTier, string> = { free: "Gratis", basic: "Paket berbayar", premium: "Paket Premium" };

/** Each option previews its theme by setting data-theme on a small swatch. */
function ThemeSwatch({ theme }: { theme: string }) {
  return (
    <span data-theme={theme} aria-hidden="true" class="flex shrink-0 gap-1 rounded-field border border-base-300 bg-base-100 p-1.5">
      <span class="size-4 rounded-full bg-primary"></span>
      <span class="size-4 rounded-full bg-secondary"></span>
      <span class="size-4 rounded-full bg-accent"></span>
    </span>
  );
}

export function TemplateSection({ base, current, picker }: { base: string; current: number; picker: TemplatePicker }) {
  if (picker.choices.length < 2) return null;
  return (
    <section id="template" class="flex flex-col gap-3">
      <h2 class="text-lg font-semibold">Template</h2>
      <Card>
        <Form action={`${base}/template`}>
          <fieldset class="flex flex-col gap-2">
            <legend class="sr-only">Pilih template</legend>
            {picker.choices.map((choice) => {
              const allowed = templateAllowed(choice.tier, picker.planCode);
              return (
                <label class={`flex min-h-11 min-w-0 flex-wrap items-center gap-3 rounded-field px-2 py-1.5 ${allowed ? "cursor-pointer hover:bg-base-200" : "opacity-60"}`}>
                  <input type="radio" name="templateId" value={choice.id} checked={choice.id === current} disabled={!allowed} class="radio radio-sm radio-primary" />
                  <ThemeSwatch theme={choice.theme} />
                  <span class="min-w-0 flex-1">
                    <span class="font-medium">{choice.name}</span>
                    <span class="block text-sm opacity-70">{PAGE_THEMES[choice.theme]}</span>
                  </span>
                  {!allowed && <span class="text-sm opacity-70">{TIER_LABEL[choice.tier]}</span>}
                </label>
              );
            })}
          </fieldset>
          <Button>Simpan</Button>
        </Form>
      </Card>
    </section>
  );
}
