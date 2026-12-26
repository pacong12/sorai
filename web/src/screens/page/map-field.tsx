import { MapPinIcon } from "lucide-react"
import { lazy, Suspense, useState } from "react"
import { mapPoint, type MapPoint } from "@domain/map-point"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldTitle } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { m } from "@/lib/i18n"

const MapPicker = lazy(() => import("./map-picker"))

/** T-079: the pin of an event, sent with the form as two numbers. The map only loads when it is asked for. */
export function MapField({ latitude, longitude }: { latitude: number | null; longitude: number | null }) {
  const [point, setPoint] = useState<MapPoint | null>(mapPoint(latitude, longitude))
  const [open, setOpen] = useState(false)
  return (
    <Field>
      <FieldTitle>{m.mapTitle}</FieldTitle>
      <FieldDescription>{m.mapIntro}</FieldDescription>
      <Input type="hidden" name="latitude" value={point?.latitude ?? ""} readOnly />
      <Input type="hidden" name="longitude" value={point?.longitude ?? ""} readOnly />
      {open && (
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <MapPicker point={point} onPick={setPoint} />
        </Suspense>
      )}
      <div className="flex flex-wrap gap-2">
        {!open && (
          <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
            <MapPinIcon data-icon="inline-start" />
            {point ? m.movePin : m.chooseOnMap}
          </Button>
        )}
        {point && (
          <Button variant="ghost" size="sm" onClick={() => setPoint(null)}>
            {m.removePin}
          </Button>
        )}
      </div>
    </Field>
  )
}
