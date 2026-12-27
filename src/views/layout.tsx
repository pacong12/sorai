import type { PageTheme } from "../domain/themes";
import { tintOf } from "../domain/theme-tints";
import { DEFAULT_LOCALE, textDirection, type Locale } from "../i18n/locales";
import { raw } from "hono/html";
import type { Child } from "hono/jsx";
import { absoluteUrl, assetUrl } from "../lib/assets";
import type { languageLinks } from "../lib/languages";
import { brand } from "../config/brand";
import type { StructuredData } from "./marketing/structured-data";

const DOCTYPE = raw("<!DOCTYPE html>");

/** Data, not code, so the CSP lets it through; "<" is escaped so no text can end the element. */
const jsonLd = (items: readonly StructuredData[]) => raw(JSON.stringify({ "@context": "https://schema.org", "@graph": items }).replaceAll("<", "\\u003c"));

/** Palettes of our own pages; customers' pages use a PageTheme. */
export type ThemeName = PageTheme | "site" | "brand";

type DocumentProps = { title: string; children: Child; theme?: ThemeName; /** One of the theme's colors (src/domain/theme-tints.ts). */ tint?: string | null | undefined; noindex?: boolean | /** Not listed, but the pages it links to may be. */ "follow"; description?: string; scripts?: string[]; /** Only for pages that need more than app.css. */ styles?: string[]; /** Made by us, never from free text. */ inlineCss?: { css: string; nonce: string | undefined }; headScript?: string; shareImage?: string; lang?: Locale; /** The one address of this page, and the same page in other languages. */ links?: ReturnType<typeof languageLinks>; structuredData?: readonly StructuredData[] };

export function Document({ title, children, theme = "brand", tint, noindex = false, description, scripts = [], styles = [], inlineCss, headScript, shareImage, lang = DEFAULT_LOCALE, links, structuredData = [] }: DocumentProps) {
  return (
    <>
      {DOCTYPE}
      <html lang={lang} dir={textDirection(lang)} data-theme={theme} data-tint={theme === "site" || theme === "brand" ? undefined : tintOf(theme, tint)}>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          {noindex && <meta name="robots" content={noindex === "follow" ? "noindex, follow" : "noindex, nofollow"} />}
          {description && <meta name="description" content={description} />}
          <title>{title}</title>
          {links && <link rel="canonical" href={links.canonical} />}
          {links?.alternates.map(({ code, href }) => (
            <link rel="alternate" hreflang={code} href={href} />
          ))}
          {structuredData.length > 0 && <script type="application/ld+json">{jsonLd(structuredData)}</script>}
          <link rel="icon" href="/favicon.ico" sizes="32x32" />
          <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
          <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png" />
          <link rel="manifest" href="/site.webmanifest" />
          {shareImage && (
            <>
              <meta property="og:type" content="website" />
              <meta property="og:site_name" content={brand.name} />
              {links && <meta property="og:url" content={links.canonical} />}
              <meta property="og:locale" content={lang} />
              <meta property="og:title" content={title} />
              {description && <meta property="og:description" content={description} />}
              <meta property="og:image" content={absoluteUrl(shareImage)} />
              <meta property="og:image:width" content="1200" />
              <meta property="og:image:height" content="630" />
              <meta name="twitter:card" content="summary_large_image" />
            </>
          )}
          {/* Blocking on purpose: it picks the theme before the first paint. */}
          {headScript && <script src={assetUrl(headScript)}></script>}
          <link rel="stylesheet" href={assetUrl("/assets/app.css")} />
          {styles.map((href) => (
            <link rel="stylesheet" href={assetUrl(href)} />
          ))}
          {inlineCss && <style nonce={inlineCss.nonce}>{raw(inlineCss.css)}</style>}
          <script type="module" src={assetUrl("/assets/app.js")}></script>
          {scripts.map((src) => (
            <script type="module" src={assetUrl(src)}></script>
          ))}
        </head>
        <body class="min-h-dvh bg-base-200 text-base-content antialiased">{children}</body>
      </html>
    </>
  );
}
