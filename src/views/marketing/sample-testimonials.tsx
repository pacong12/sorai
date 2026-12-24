import type { Locale } from "../../i18n/locales";
import { OCCASION_LOOKS, OccasionArt, type OccasionKey } from "./motifs";

// PLACEHOLDER CONTENT. These people do not exist. The section shows only where SAMPLE_TESTIMONIALS is "on"
// (local and staging). Replace it with real, consented quotes before turning it on in production.
type Quote = { occasion: OccasionKey; name: string; text: string };

const TITLES: Record<Locale, readonly [title: string, sample: string]> = {
  id: ["Kata mereka", "Contoh"],
  en: ["What people say", "Sample"],
  ms: ["Kata mereka", "Contoh"],
  es: ["Lo que dicen", "Ejemplo"],
  pt: ["O que dizem", "Exemplo"],
  fr: ["Ce qu'ils en disent", "Exemple"],
  de: ["Das sagen andere", "Beispiel"],
  ar: ["ماذا يقولون", "مثال"],
  hi: ["लोग क्या कहते हैं", "नमूना"],
  zh: ["用户怎么说", "示例"],
  ja: ["お客様の声", "サンプル"],
  ko: ["사용 후기", "예시"],
};

const INDONESIAN: readonly Quote[] = [
  { occasion: "wedding", name: "Rina & Dimas", text: "Tamu senang karena undangannya menyebut nama mereka. Kami tinggal melihat siapa yang sudah konfirmasi." },
  { occasion: "eid_fitr", name: "Keluarga Hasan", text: "Kartu Lebaran untuk seluruh keluarga besar selesai dalam satu sore, lengkap dengan nama masing-masing." },
  { occasion: "birthday", name: "Mama Naya", text: "Daftar teman sekelas tinggal ditempel, lalu dikirim lewat WhatsApp. Jumlah kue jadi pas." },
];

const ENGLISH: readonly Quote[] = [
  { occasion: "wedding", name: "Rina & Dimas", text: "Guests loved seeing their own name on the invitation, and we could see right away who was coming." },
  { occasion: "eid_fitr", name: "The Hasan family", text: "We finished Eid cards for the whole family in one afternoon, each with the right name on it." },
  { occasion: "birthday", name: "Naya's mum", text: "I pasted in the class list and sent it on WhatsApp. We baked exactly enough cake." },
];

export function SampleTestimonials({ locale }: { locale: Locale }) {
  const [title, sample] = TITLES[locale];
  const indonesian = locale === "id" || locale === "ms";
  return (
    <section class="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-20">
      <div class="flex flex-wrap items-center gap-4">
        <h2 class="font-display text-4xl font-bold tracking-tight text-balance sm:text-5xl">{title}</h2>
        <span class="rounded-full bg-secondary px-3 py-1 text-sm font-medium text-secondary-content">{sample}</span>
      </div>
      <div lang={indonesian ? "id" : "en"} dir="ltr" class="grid gap-x-8 gap-y-12 md:grid-cols-3">
        {(indonesian ? INDONESIAN : ENGLISH).map((quote) => (
          <figure class="flex min-w-0 flex-col gap-5">
            <blockquote class="font-display text-xl leading-snug font-medium text-pretty">“{quote.text}”</blockquote>
            <figcaption class="mt-auto flex items-center gap-3">
              <div data-theme={OCCASION_LOOKS[quote.occasion].theme} class="w-18 shrink-0 overflow-hidden rounded-lg">
                <OccasionArt occasion={quote.occasion} />
              </div>
              <span class="font-semibold">{quote.name}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
