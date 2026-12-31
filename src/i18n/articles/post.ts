import type { Occasion } from "../../domain/occasions";
import type { Article, ArticleBlock, ArticleSection } from "../articles";

/** Whose templates stand in the article as pictures with a demo: those of an occasion, or one of them first ("wedding/invitation-wayang"). */
export type Look = Occasion | `${Occasion}/${string}`;

/** One article in both languages. `date` is the day it comes out by itself. */
export type Post = { slug: string; date: string; look: Look; id: Article; en: Article };

const slugOf = (heading: string) => heading.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const pair = (text: string): readonly [string, string] => {
  const at = text.indexOf(" | ");
  if (at < 0) throw new Error(`Missing " | " in: ${text}`);
  return [text.slice(0, at), text.slice(at + 3)];
};

/**
 * Reads the plain text an article is written in, one block per line:
 * "# " title, "> " introduction, "## " heading, "- " point, "1. " step, "= label | text" words to copy,
 * "@ /path | label" link to a page of ours, and anything else is a paragraph. *Asterisks* make bold.
 */
function read(text: string): { title: string; intro: string; sections: [string, ArticleBlock[]][] } {
  const read = { title: "", intro: "", sections: [] as [string, ArticleBlock[]][] };
  let list = null as { kind: "points" | "steps"; items: string[] } | null;
  for (const line of text.split("\n").map((each) => each.trim()).filter(Boolean)) {
    const kind = line.startsWith("- ") ? "points" : /^\d+\. /.test(line) ? "steps" : null;
    if (line.startsWith("# ")) read.title = line.slice(2);
    else if (line.startsWith("> ")) read.intro = line.slice(2);
    else if (line.startsWith("## ")) read.sections.push([line.slice(3), []]);
    else {
      const blocks = read.sections.at(-1)?.[1];
      if (!blocks) throw new Error(`Words before the first heading: ${line}`);
      if (kind) {
        const item = line.slice(line.indexOf(" ") + 1);
        if (list?.kind === kind) list.items.push(item);
        else {
          list = { kind, items: [item] };
          blocks.push(kind === "points" ? { points: list.items } : { steps: list.items });
        }
        continue;
      }
      if (line.startsWith("= ")) blocks.push({ sample: pair(line.slice(2)) });
      else if (line.startsWith("@ ")) blocks.push({ link: pair(line.slice(2)) });
      else blocks.push(line);
    }
    list = null;
  }
  return read;
}

/** The sections of both languages share their addresses, which come from the English headings, unless one language has a section that the other does not need. */
export function post(slug: string, date: string, look: Look, indonesian: string, english: string): Post {
  const [id, en] = [read(indonesian), read(english)];
  const sameSections = id.sections.length === en.sections.length;
  const named = (sections: typeof en.sections): ArticleSection[] => sections.map(([heading, blocks], index) => [slugOf((sameSections && en.sections[index]?.[0]) || heading), heading, blocks]);
  return { slug, date, look, id: { ...id, sections: named(id.sections) }, en: { ...en, sections: named(en.sections) } };
}

export const occasionOf = ({ look }: Post): Occasion => look.split("/")[0] as Occasion;

const MOST_PICTURES = 3;
/** In place of a template code, for a subject that should not show any, such as condolences. */
export const NO_PICTURES = "none";
/** The templates shown in an article. Articles about the same occasion begin at another one, so they do not all look alike. */
export function templatesFor<T extends { code: string; suits: boolean }>(post: Post, templates: readonly T[]): T[] {
  const suited = templates.filter(({ suits }) => suits);
  const code = post.look.split("/")[1];
  if (code === NO_PICTURES) return [];
  const named = suited.findIndex((template) => template.code === code);
  const from = named >= 0 ? named : [...post.slug].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % Math.max(suited.length, 1);
  return [...suited.slice(from), ...suited.slice(0, from)].slice(0, MOST_PICTURES);
}
