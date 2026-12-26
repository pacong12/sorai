import type { Locale } from "../../i18n/locales";
import { sitePath } from "../../lib/languages";

/** Where this page sits, for people who arrive from a search result. One line, also on a phone: only the last name gives way. */
export function Breadcrumb({ home, places, current, locale }: { home: string; places: readonly { name: string; path: string }[]; current: string; locale: Locale }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol class="flex items-center gap-2">
        {[{ name: home, path: "/" }, ...places].map(({ name, path }) => (
          <li class="flex shrink-0 items-center gap-2">
            <a href={sitePath(path, locale)} class="flex min-h-11 items-center underline-offset-4 hover:underline">
              {name}
            </a>
            <svg viewBox="0 0 20 20" aria-hidden="true" class="size-3.5 fill-none stroke-current opacity-60 rtl:rotate-180" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <path d="M7 4L13 10L7 16" />
            </svg>
          </li>
        ))}
        <li aria-current="page" class="min-w-0 truncate font-medium">
          {current}
        </li>
      </ol>
    </nav>
  );
}
