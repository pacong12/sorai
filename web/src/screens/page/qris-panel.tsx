import { CopyIcon, DownloadIcon } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { qrisDrawing, qrisMerchant } from "@domain/qris"
import type { Order } from "@/components/orders"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { copyText } from "@/lib/copy-link"
import { formatPrice, m } from "@/lib/i18n"
import { savePicture } from "@/lib/save-picture"
import { Hint } from "./page-kit"

const SAVED_PX = 1200
const SECOND_MS = 1000

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`

/** Counts from the server's seconds, so a wrong clock on the phone does not matter. */
function TimeLeft({ seconds, onEnd }: { seconds: number; onEnd: () => Promise<void> }) {
  const [left, setLeft] = useState(seconds)
  useEffect(() => {
    const end = performance.now() + seconds * SECOND_MS
    const timer = setInterval(() => {
      const next = Math.max(0, Math.ceil((end - performance.now()) / SECOND_MS))
      setLeft(next)
      if (next > 0) return
      clearInterval(timer)
      void onEnd()
    }, SECOND_MS)
    return () => clearInterval(timer)
  }, [seconds, onEnd])
  return (
    <p className="flex items-center justify-between gap-2 text-sm">
      <span className="text-muted-foreground">{m.qrisLeft}</span>
      <bdi dir="ltr" role="timer" className="font-medium tabular-nums">
        {clock(left)}
      </bdi>
    </p>
  )
}

/** T-087: paying without leaving Wrenletters. The code comes from Nyecan; whether it is paid comes from our own server. */
export function QrisPanel({ order, code, refresh }: { order: Order; code: string; refresh: () => Promise<void> }) {
  const drawing = useRef<SVGSVGElement>(null)
  const { size, path } = useMemo(() => qrisDrawing(code), [code])
  const merchant = qrisMerchant(code)
  return (
    <section aria-labelledby="qris-title" className="flex flex-col gap-4">
      <h2 id="qris-title" className="text-center font-heading text-lg font-semibold">
        {m.qrisTitle}
      </h2>
      <svg ref={drawing} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${size} ${size}`} role="img" aria-label="QRIS" shapeRendering="crispEdges" className="mx-auto aspect-square w-full max-w-72 rounded-lg border">
        <rect width={size} height={size} fill="#ffffff" />
        <path d={path} fill="#000000" />
      </svg>
      <div className="flex flex-col items-center gap-1 text-center">
        <p className="text-2xl font-semibold tabular-nums">{formatPrice(order.totalAmount, order.currency)}</p>
        <Hint>{m.qrisExact}</Hint>
        {merchant && <Hint>{m.qrisReceiver(merchant)}</Hint>}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button variant="outline" onClick={() => void copyText(String(order.totalAmount), m.amountCopied)}>
          <CopyIcon data-icon="inline-start" />
          {m.copyAmount}
        </Button>
        <Button variant="outline" onClick={() => drawing.current && void savePicture(drawing.current, SAVED_PX, `qris-${order.publicId}.png`)}>
          <DownloadIcon data-icon="inline-start" />
          {m.downloadImage}
        </Button>
      </div>
      <Hint>{m.qrisPhone}</Hint>
      <TimeLeft key={order.publicId} seconds={order.secondsLeft} onEnd={refresh} />
      <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner className="shrink-0" />
        {m.waitingPayment}
      </p>
      <Button variant="link" className="h-auto self-start p-0 whitespace-normal" render={<a href={order.checkoutUrl} />}>
        {m.qrisFallback}
      </Button>
    </section>
  )
}
