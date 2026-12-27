import { ImagePlusIcon } from "lucide-react"
import { memo, type CSSProperties, type ReactNode } from "react"
import { decorPicture } from "@domain/design/decor"
import { COUNTDOWN_UNITS, timeLeft } from "@domain/design/event"
import { type Design, type DesignElement, fillText, type Names, type Sheet } from "@domain/design/model"
import { boxStyle, curveOf, drawingOf, enterStyle, entranceOf, innerStyle, isLetters, letterDelay, letterPieces, photoStyle, sheetStyle, WEATHER_PIECES } from "@domain/design/style"
import "../../../../src/design.css"

// The same markup as src/views/public/formats/canvas.tsx, with the same styles, set here on the elements themselves.
function Inside({ element, names }: { element: DesignElement; names: Names }) {
  const style: CSSProperties = innerStyle(element, names)
  switch (element.type) {
    case "text": {
      if (element.curve !== 0) {
        const { words, size, width, height, path, spacing, edge, colors } = curveOf(element, names)
        const at = `dzc-${element.id}`
        return (
          <svg className="dz-in" data-type="curve" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={words} style={style}>
            <defs>
              <path id={at} d={path} />
              {colors && <linearGradient id={`${at}g`}>{colors.map((color, index) => <stop key={index} offset={index / (colors.length - 1)} stopColor={color} />)}</linearGradient>}
            </defs>
            <text fontSize={size} letterSpacing={spacing} textAnchor="middle" fill={colors ? `url(#${at}g)` : "currentColor"} {...(edge ? { stroke: edge.color, strokeWidth: edge.width * 2, strokeLinejoin: "round", paintOrder: "stroke" } : {})}>
              <textPath href={`#${at}`} startOffset="50%">{words}</textPath>
            </text>
          </svg>
        )
      }
      const text = fillText(element, names)
      const pieces = isLetters(element) ? letterPieces(text) : null
      return (
        <div className="dz-in" data-type="text" dir="auto" style={style}>
          {pieces
            ? pieces.map((piece, index) => (
                <span key={index} style={{ animationDelay: letterDelay(element, index, pieces.length) }}>
                  {piece}
                </span>
              ))
            : text}
        </div>
      )
    }
    case "photo":
      // An empty frame: only its owner sees it.
      if (!element.asset)
        return (
          <div className="dz-in grid! place-items-center" data-type="photo" data-shape={element.shape} style={{ background: "#d9d6e3", color: "#6f6888" }}>
            <ImagePlusIcon className="size-1/4 max-h-1/3" strokeWidth={1.5} />
          </div>
        )
      return (
        <div className="dz-in" data-type="photo" data-shape={element.shape} style={style}>
          <img src={`/asset/${element.asset}`} alt={element.alt} draggable={false} style={photoStyle(element)} />
        </div>
      )
    case "shape":
      return <div className="dz-in" data-type="shape" data-shape={element.shape} style={style} />
    case "draw": {
      const { viewBox, paths, line } = drawingOf(element)
      return (
        <svg className="dz-in" data-type="draw" viewBox={viewBox} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={line} strokeLinecap="round" strokeLinejoin="round" style={style}>
          {paths.map((d, index) => <path key={index} d={d} />)}
        </svg>
      )
    }
    case "decor":
      return <img className="dz-in" data-type="decor" src={decorPicture(element.name)} alt="" draggable={false} style={style} />
    case "button":
      return <span className="dz-in" data-type="button" dir="auto" style={style}>{element.text}</span>
    case "countdown": {
      const left = timeLeft(names.event, Date.now())
      return (
        <div className="dz-in" data-type="countdown" style={style}>
          {COUNTDOWN_UNITS.map((unit, index) => (
            <span key={unit}>
              <b>{left?.[unit] ?? 0}</b>
              <small dir="auto">{names.event?.units[index]}</small>
            </span>
          ))}
        </div>
      )
    }
  }
}

type PieceProps = { element: DesignElement; size: Design["size"]; names: Names; children?: ReactNode }

/** Only what changed is drawn again, so a drag stays smooth on a full sheet. */
const Piece = memo(function Piece({ element, size, names, children }: PieceProps) {
  return (
    <div className="dz-el" data-id={element.id} style={boxStyle(element, { size } as Design)}>
      <div className="dz-enter" data-enter={entranceOf(element)} style={enterStyle(element)}>
        <div className="dz-loop" data-loop={element.loop}>
          {children ?? <Inside element={element} names={names} />}
        </div>
      </div>
    </div>
  )
})

type DrawingProps = { design: Design; names: Names; playing?: boolean; /** Takes the place of one text while it is typed. */ typing?: { id: string; field: ReactNode } | null }

/** Drawn again only when something about it changed, for a card of many sheets. */
export const SheetDrawing = memo(function SheetDrawing({ sheet, size, names }: { sheet: Sheet; size: Design["size"]; names: Names }) {
  return <Drawing design={{ version: 1, size, background: sheet.background, weather: sheet.weather, elements: sheet.elements }} names={names} />
})

export function Drawing({ design, names, playing = false, typing }: DrawingProps) {
  return (
    <div className="dz" data-playing={playing || undefined} style={sheetStyle(design)}>
      {design.weather !== "none" && <div className="dz-air" data-weather={design.weather} aria-hidden="true">{Array.from({ length: WEATHER_PIECES }, (_, index) => <i key={index} />)}</div>}
      {design.elements.map((element) => (
        <Piece key={element.id} element={element} size={design.size} names={names}>
          {typing?.id === element.id ? typing.field : undefined}
        </Piece>
      ))}
    </div>
  )
}
