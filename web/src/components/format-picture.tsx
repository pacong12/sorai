import type { ReactNode } from "react"
import type { PageFormat } from "@domain/page-formats"

/** The shape of each format in a few lines, drawn in the text color. */
const SHAPES: Record<PageFormat, ReactNode> = {
  scroll: <path d="M10 3h20v42H10zM14 9h12v8H14zM14 22h12M14 27h12M14 32h8M20 37v6m-3-3 3 3 3-3" />,
  sheet: <path d="M7 6h26v36H7zM12 11h16v9H12zM12 26h16M12 31h16M12 36h9" />,
  poster: <path d="M5 4h30v40H5zM10 11h18M10 17h12M10 25h6v7h-6zM5 38l10-7 8 5 5-4 7 5" />,
  envelope: <path d="M3 18h34v24H3zM3 18l17 13 17-13M9 18V6h22v12M14 11h12" />,
  fold: <path d="M6 24h28v20H6zM6 24l4-18h20l4 18M12 31h16M12 37h10" />,
  story: <path d="M9 3h22v42H9zM12 7h4M18 7h4M24 7h4M4 10v28M36 10v28M17 21l7 4-7 4z" />,
  ticket: <path d="M6 5h28v23a3 3 0 0 0 0 6v9H6v-9a3 3 0 0 0 0-6zM11 31h18M12 12h16M12 18h10M22 37h6" />,
  book: <path d="M20 11C15 7 9 7 3 9v31c6-2 12-2 17 2 5-4 11-4 17-2V9c-6-2-12-2-17 2zM20 11v31M8 16h7M8 22h7M25 16h7v9h-7z" />,
  cake: <path d="M5 42h30M8 42V27h24v15M8 33c3 3 5 3 8 0s5-3 8 0 5 3 8 0M14 27v-9M20 27v-9M26 27v-9M14 13v1M20 13v1M26 13v1" />,
  wrapped: <path d="M9 3h22v42H9zM13 38V28M20 38V20M27 38V24M14 12l3-3v9M22 9h5v4h-5v5h5" />,
  canvas: <path d="M6 4h28v40H6zM11 33l7-9 5 6 3-4 4 7M12 11h9M12 16h14M29 9v6m-3-3h6" />,
}

export function FormatPicture({ format, className }: { format: PageFormat; className?: string }) {
  return (
    <svg viewBox="0 0 40 48" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {SHAPES[format]}
    </svg>
  )
}
