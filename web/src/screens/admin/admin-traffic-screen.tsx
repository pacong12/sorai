import { useState } from "react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { z } from "zod"
import { type Device, TRAFFIC_PERIODS } from "@domain/traffic"
import { CardsSkeleton, LoadError } from "@/components/loading"
import { RankedList, type Ranked } from "@/components/ranked-list"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useApi } from "@/lib/use-api"
import { Figure, FIGURES_GRID, REPORT_GRID, StaffOnly } from "./admin-kit"

const namedSchema = z.array(z.object({ name: z.string(), count: z.number() }))
const slotSchema = z.object({ at: z.string(), visitors: z.number(), views: z.number() })
const trafficSchema = z.object({
  since: z.string().nullable(),
  slots: z.array(slotSchema),
  visitors: z.number(),
  views: z.number(),
  guestVisitors: z.number(),
  guestViews: z.number(),
  botVisits: z.number(),
  signUps: z.number(),
  published: z.number(),
  paid: z.number(),
  pages: namedSchema,
  sources: namedSchema,
  countries: namedSchema,
  devices: namedSchema,
  bots: namedSchema,
})
type Traffic = z.infer<typeof trafficSchema>
type Named = Traffic["pages"]

const number = new Intl.NumberFormat("id-ID")
const percent = new Intl.NumberFormat("id-ID", { style: "percent", maximumFractionDigits: 1 })
const shortDay = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" })
const longDay = new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeZone: "UTC" })
/** "2026-12-26 13" is an hour, "2026-12-26" a day. */
const isHour = (at: string) => at.includes(" ")
const hourOf = (at: string) => `${at.slice(11)}.00`
const shortSlot = (at: string) => (isHour(at) ? hourOf(at) : shortDay.format(new Date(at)))
const longSlot = (at: string) => (isHour(at) ? `${longDay.format(new Date(at.slice(0, 10)))}, ${hourOf(at)} sampai ${at.slice(11)}.59` : longDay.format(new Date(at)))
const countryNames = new Intl.DisplayNames("id-ID", { type: "region" })
const DEVICE_NAMES: Record<Device, string> = { phone: "HP", tablet: "Tablet", desktop: "Komputer" }
const isDevice = (name: string): name is Device => name in DEVICE_NAMES

const NOTHING = "Belum ada catatan di periode ini."
const CHART = { visitors: { label: "Pengunjung", color: "var(--primary)" }, views: { label: "Halaman dibuka" } } satisfies ChartConfig

const ranked = (rows: Named, nameOf: (name: string) => string = (name) => name): Ranked[] => rows.map(({ name, count }) => ({ name: nameOf(name), value: count, text: number.format(count) }))

function SlotsChart({ slots }: { slots: Traffic["slots"] }) {
  return (
    <>
      <ChartContainer config={CHART} className="aspect-auto h-64 w-full">
        <BarChart accessibilityLayer data={slots} margin={{ left: 0, right: 0, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="at" tickLine={false} axisLine={false} tickMargin={8} minTickGap={28} tickFormatter={shortSlot} />
          <YAxis width={40} tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={(value: number) => number.format(value)} />
          <ChartTooltip
            content={
              <ChartTooltipContent
                hideIndicator
                labelFormatter={(_, [bar]) => (bar ? longSlot(slotSchema.parse(bar.payload).at) : null)}
                formatter={(value, _, item) => (
                  <span className="grid gap-1 tabular-nums">
                    <span>{number.format(Number(value))} pengunjung</span>
                    <span className="text-muted-foreground">{number.format(slotSchema.parse(item.payload).views)} halaman dibuka</span>
                  </span>
                )}
              />
            }
          />
          <Bar dataKey="visitors" fill="var(--color-visitors)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
        </BarChart>
      </ChartContainer>
      <div className="sr-only">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Waktu</TableHead>
              <TableHead>Pengunjung</TableHead>
              <TableHead>Halaman dibuka</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {slots.map(({ at, visitors, views }) => (
              <TableRow key={at}>
                <TableCell>{longSlot(at)}</TableCell>
                <TableCell>{visitors}</TableCell>
                <TableCell>{views}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  )
}

function stepsOf({ visitors, signUps, published, paid }: Traffic): Ranked[] {
  const step = (name: string, value: number): Ranked => ({ name, value, text: number.format(value), ...(visitors > 0 && name !== "Pengunjung" ? { note: percent.format(value / visitors) } : {}) })
  return [step("Pengunjung", visitors), step("Akun baru", signUps), step("Halaman diterbitkan", published), step("Pesanan lunas", paid)]
}

function TrafficReport() {
  const [days, setDays] = useState("30")
  const { data, error, reload } = useApi(`/admin/traffic?days=${days}`, trafficSchema)
  const isHourly = data?.slots.some(({ at }) => isHour(at)) ?? false
  if (!data && error) return <LoadError error={error} onRetry={reload} />
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ToggleGroup variant="outline" aria-label="Periode" value={[days]} onValueChange={([next]) => next && setDays(String(next))}>
          {TRAFFIC_PERIODS.map((period) => (
            <ToggleGroupItem key={period} value={String(period)}>
              {period === 1 ? "24 jam" : `${period} hari`}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {data && <p className="text-sm text-muted-foreground">{data.since ? `Dicatat sejak ${shortDay.format(new Date(data.since))} ${data.since.slice(0, 4)}, menurut hari WIB.` : "Pencatatan baru dimulai; buka situsnya untuk melihat angka pertama."}</p>}
      </div>
      <div className={FIGURES_GRID}>
        <Figure label="Pengunjung" value={data ? number.format(data.visitors) : undefined} note="Orang yang membuka situs kita, dihitung per hari" />
        <Figure label="Halaman dibuka" value={data ? number.format(data.views) : undefined} note="Beranda, harga, katalog, dan panduan" />
        <Figure label="Pembuka undangan dan kartu" value={data ? number.format(data.guestVisitors) : undefined} note={data ? `${number.format(data.guestViews)} kali dibuka` : "Dari semua halaman pelanggan"} />
        <Figure label="Kunjungan bot" value={data ? number.format(data.botVisits) : undefined} note="Tidak masuk hitungan pengunjung" />
      </div>
      {data ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle>
                <h2>{isHourly ? "Pengunjung per jam" : "Pengunjung per hari"}</h2>
              </CardTitle>
              <CardDescription>{isHourly ? "Dihitung pada jam pertama mereka datang hari itu, menurut WIB." : "Orang yang datang lagi di hari lain dihitung lagi."}</CardDescription>
            </CardHeader>
            <CardContent>{data.visitors > 0 ? <SlotsChart slots={data.slots} /> : <p className="text-sm text-muted-foreground">{NOTHING}</p>}</CardContent>
          </Card>
          <div className={REPORT_GRID}>
            <RankedList title="Dari pengunjung sampai membayar" description="Persentase dibanding jumlah pengunjung." rows={stepsOf(data)} of={data.visitors} empty={NOTHING} />
            <RankedList title="Asal pengunjung" description="Dari mana mereka datang pertama kali di hari itu." rows={ranked(data.sources)} empty={NOTHING} />
            <RankedList title="Halaman terbanyak dibuka" description="Semua bahasa digabung." rows={ranked(data.pages, (name) => (name === "/" ? "Beranda" : name))} empty={NOTHING} />
            <RankedList title="Negara" rows={ranked(data.countries, (code) => (code ? (countryNames.of(code) ?? code) : "Tidak diketahui"))} empty={NOTHING} />
            <RankedList title="Perangkat" rows={ranked(data.devices, (name) => (isDevice(name) ? DEVICE_NAMES[name] : name))} empty={NOTHING} />
            <RankedList title="Bot" description="Mesin pencari, asisten AI, dan program lain." rows={ranked(data.bots)} empty={NOTHING} />
          </div>
        </>
      ) : (
        <CardsSkeleton />
      )}
    </div>
  )
}

export function AdminTrafficScreen() {
  return (
    <StaffOnly>
      <TrafficReport />
    </StaffOnly>
  )
}
