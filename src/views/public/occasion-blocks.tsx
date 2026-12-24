import { useContext } from "hono/jsx";
import { formatDate } from "../../domain/datetime";
import type { OccasionDetails } from "../../domain/occasion-content";
import type { PublicMessages } from "../../i18n/public-messages";
import { Card, LinkButton } from "../ui";
import { bodyOf } from "../scenes/body";
import { Block, ThemeContext } from "./blocks";

type DetailsProps = { details: OccasionDetails; m: PublicMessages };

function QuoteOrnament() {
  const ornament = bodyOf(useContext(ThemeContext))?.heading;
  return ornament ? <span aria-hidden="true" class="self-center">{ornament}</span> : null;
}

export function QuoteBlock({ details: { quote, quoteSource } }: { details: OccasionDetails }) {
  if (!quote) return null;
  return (
    <figure data-reveal class="page-quote flex flex-col gap-3 border-y border-primary/30 py-8 text-center">
      <QuoteOrnament />
      <blockquote class="font-card text-xl leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">{quote}</blockquote>
      {quoteSource && <figcaption class="text-sm opacity-70 [overflow-wrap:anywhere]">{quoteSource}</figcaption>}
    </figure>
  );
}

const FACTS = ["birthDate", "birthWeight", "birthLength", "campus", "major", "degree"] as const;
export const hasFacts = (details: OccasionDetails) => FACTS.some((name) => details[name]);

/** A baby's birth facts, or a graduate's campus and degree. */
export function FactsBlock({ details, m, locale }: DetailsProps & { locale: string }) {
  const { birthDate, birthWeight, birthLength, campus, major, degree } = details;
  const facts = [
    [m.details.birthDate, birthDate && formatDate(birthDate, locale)],
    [m.details.birthWeight, birthWeight && `${Number(birthWeight).toLocaleString(locale)} g`],
    [m.details.birthLength, birthLength && `${birthLength} cm`],
    [m.details.campus, campus],
    [m.details.major, major],
    [m.details.degree, degree],
  ].filter(([, value]) => value);
  if (facts.length === 0) return null;
  return (
    <dl data-reveal class="flex flex-wrap gap-3 text-center">
      {facts.map(([label, value]) => (
        <div class="page-tile grow basis-36 rounded-box bg-base-200 p-4">
          <dt class="text-sm opacity-70">{label}</dt>
          <dd class="font-semibold [overflow-wrap:anywhere]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function YearsBlock({ details: { years }, m }: DetailsProps) {
  return <BigLine text={years && m.details.years(Number(years))} />;
}

/** One line set large: the years together, the zodiac of the year, or what someone achieved. */
export function BigLine({ text }: { text: string | undefined }) {
  if (!text) return null;
  return (
    <p data-reveal class="text-center font-card text-4xl text-balance text-primary [overflow-wrap:anywhere]">
      {text}
    </p>
  );
}

export const occasionLine = ({ zodiac, achievement, turning }: OccasionDetails, m: PublicMessages): string | undefined => zodiac || achievement || (turning && m.age(Number(turning)));

/** A titled paragraph: the reason for a thanksgiving, or a prayer. */
export function PassageBlock({ title, text }: { title: string; text: string | undefined }) {
  if (!text) return null;
  return (
    <Block title={title}>
      <p class="text-center whitespace-pre-line [overflow-wrap:anywhere]">{text}</p>
    </Block>
  );
}

/** One item per line, as the owner typed them. */
export function LinesBlock({ title, text, ordered = false }: { title: string; text: string | undefined; ordered?: boolean }) {
  const lines = (text ?? "").split("\n").map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) return null;
  const List = ordered ? "ol" : "ul";
  return (
    <Block title={title}>
      <List class="page-lines flex flex-col divide-y divide-base-content/10 rounded-box bg-base-200 px-4">
        {lines.map((line) => (
          <li class="py-3 [overflow-wrap:anywhere]">{line}</li>
        ))}
      </List>
    </Block>
  );
}

export function ContactBlock({ details: { contactName, contactPhone }, m }: DetailsProps) {
  if (!contactName && !contactPhone) return null;
  return (
    <Block title={m.details.contact}>
      <Card>
        {contactName && <p class="text-lg font-semibold [overflow-wrap:anywhere]">{contactName}</p>}
        {contactPhone && (
          <>
            <p>
              <bdi dir="ltr">{contactPhone}</bdi>
            </p>
            <div>
              <LinkButton href={`https://wa.me/${contactPhone.slice(1)}`} variant="secondary" external>
                WhatsApp
              </LinkButton>
            </div>
          </>
        )}
      </Card>
    </Block>
  );
}
