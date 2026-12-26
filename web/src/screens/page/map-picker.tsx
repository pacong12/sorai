import "leaflet/dist/leaflet.css"
import L from "leaflet"
import { SearchIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { z } from "zod"
import { MAP_ATTRIBUTION, MAP_SEARCH, MAP_TILES, type MapPoint } from "@domain/map-point"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { locale, m } from "@/lib/i18n"

const STREET_ZOOM = 16
const WORLD: L.LatLngTuple = [15, 20]
/** About ten centimetres. */
const DECIMALS = 6
const foundSchema = z.array(z.object({ lat: z.coerce.number(), lon: z.coerce.number() }))
const PIN = L.divIcon({
  className: "",
  iconSize: [32, 32],
  iconAnchor: [16, 31],
  html: '<svg viewBox="0 0 24 24" width="32" height="32" fill="#e11d48" stroke="#fff" stroke-width="1.5"><path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3" fill="#fff"/></svg>',
})

const round = (value: number) => Number(value.toFixed(DECIMALS))

type MapPickerProps = { point: MapPoint | null; onPick: (point: MapPoint) => void }

export default function MapPicker({ point, onPick }: MapPickerProps) {
  const place = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<L.Map>()
  const [query, setQuery] = useState("")
  const [state, setState] = useState<"idle" | "busy" | "missing">("idle")
  const pick = useRef(onPick)
  const start = useRef(point)
  useEffect(() => {
    pick.current = onPick
  })
  useEffect(() => {
    if (!place.current) return
    const first = start.current
    const next = L.map(place.current).setView(first ? [first.latitude, first.longitude] : WORLD, first ? STREET_ZOOM : 1)
    next.attributionControl.setPrefix(false)
    L.tileLayer(`${MAP_TILES}/{z}/{x}/{y}.png`, { maxZoom: 19, attribution: MAP_ATTRIBUTION }).addTo(next)
    next.on("click", ({ latlng }) => {
      const { lat, lng } = latlng.wrap()
      pick.current({ latitude: round(lat), longitude: round(lng) })
    })
    // The dialog is still growing when the map measures itself.
    const watcher = new ResizeObserver(() => next.invalidateSize())
    watcher.observe(place.current)
    setMap(next)
    return () => {
      watcher.disconnect()
      next.remove()
    }
  }, [])
  useEffect(() => {
    if (!map || !point) return
    const marker = L.marker([point.latitude, point.longitude], { icon: PIN, draggable: true }).addTo(map)
    marker.on("dragend", () => {
      const { lat, lng } = marker.getLatLng().wrap()
      pick.current({ latitude: round(lat), longitude: round(lng) })
    })
    return () => void marker.remove()
  }, [map, point])
  // One request per press, as the rules of OpenStreetMap's search ask.
  const search = async () => {
    if (!query.trim() || !map || state === "busy") return
    setState("busy")
    const url = `${MAP_SEARCH}/search?${new URLSearchParams({ q: query, format: "jsonv2", limit: "1", "accept-language": locale })}`
    const found = await fetch(url)
      .then(async (response) => foundSchema.safeParse(await response.json()))
      .catch(() => null)
    const first = found?.data?.[0]
    if (!first) return setState("missing")
    setState("idle")
    map.setView([first.lat, first.lon], STREET_ZOOM)
    onPick({ latitude: round(first.lat), longitude: round(first.lon) })
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input
          type="search"
          aria-label={m.findPlace}
          placeholder={m.findPlace}
          value={query}
          maxLength={200}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            // Enter would save the whole event.
            if (event.key !== "Enter") return
            event.preventDefault()
            void search()
          }}
        />
        <Button variant="outline" size="icon" aria-label={m.findPlace} disabled={state === "busy"} onClick={() => void search()}>
          <SearchIcon />
        </Button>
      </div>
      {state === "missing" && <p role="status" className="text-sm text-muted-foreground">{m.placeNotFound}</p>}
      <div ref={place} dir="ltr" className="isolate h-64 w-full rounded-lg border" />
    </div>
  )
}
