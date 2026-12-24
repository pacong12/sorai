import { formatRupiah } from "../../domain/payment-outcome";
import type { OrderRow, PlanRow } from "../../modules/payments/payments.repository";
import type { PageRow } from "../../modules/pages/pages.repository";
import { AppShell } from "../layout";
import { ActionForm, Badge, type BadgeTone, Button, Card, EmptyState, Flash, HiddenField, LinkButton, List, ListItem, Section, Stack } from "../ui";
import { PageNav } from "./page-nav";

export type OrderView = OrderRow & { planName: string; displayStatus: OrderRow["status"] };

type PlanProps = {
  page: PageRow;
  current: PlanRow | undefined;
  plans: PlanRow[];
  orders: OrderView[];
  paymentsEnabled: boolean;
  flash?: string | undefined;
};

const ORDER_STATUS: Record<OrderRow["status"], [BadgeTone, string]> = {
  pending: ["warning", "Menunggu pembayaran"],
  paid: ["success", "Lunas"],
  expired: ["neutral", "Kedaluwarsa"],
  failed: ["danger", "Gagal"],
  refunded: ["neutral", "Dikembalikan"],
};

function features(plan: PlanRow): string {
  const recipients = plan.maxRecipients === null ? "Penerima tanpa batas" : `${plan.maxRecipients} penerima`;
  const parts = [recipients, `${plan.maxPhotos} foto`, plan.hasMusic ? "musik" : null, plan.hasWatermark ? null : "tanpa watermark"];
  return parts.filter((part) => part !== null).join(" · ");
}

function PlanCard({ plan, base, isCurrent, paymentsEnabled }: { plan: PlanRow; base: string; isCurrent: boolean; paymentsEnabled: boolean }) {
  return (
    <Card>
      <h3 class="font-semibold">{plan.name}</h3>
      <p class="text-xl font-semibold">{formatRupiah(plan.priceIdr)}</p>
      <p class="text-sm opacity-70">{features(plan)}</p>
      {isCurrent ? (
        <Badge tone="success">Paket aktif</Badge>
      ) : (
        paymentsEnabled && (
          <ActionForm action={`${base}/checkout`}>
            <HiddenField name="planId" value={plan.id} />
            <Button>Bayar dengan QRIS</Button>
          </ActionForm>
        )
      )}
    </Card>
  );
}

function OrderItem({ order }: { order: OrderView }) {
  const [tone, label] = ORDER_STATUS[order.displayStatus];
  return (
    <ListItem
      title={`${order.planName} · ${formatRupiah(order.totalIdr)}`}
      detail={order.publicId}
      aside={<Badge tone={tone}>{label}</Badge>}
      actions={
        order.displayStatus === "pending" ? (
          <LinkButton href={order.checkoutUrl} external>
            Lanjutkan bayar
          </LinkButton>
        ) : undefined
      }
    />
  );
}

export function PlanView({ page, current, plans, orders, paymentsEnabled, flash }: PlanProps) {
  const base = `/dashboard/p/${page.id}`;
  return (
    <AppShell title={`Paket · ${page.title || page.slug}`}>
      <PageNav page={page} active="plan" />
      <Flash code={flash} />
      <Section title="Paket saat ini">
        <p>{current ? `${current.name} · ${features(current)}` : "-"}</p>
      </Section>
      <Section title="Pilih paket">
        {!paymentsEnabled && <p class="mb-3 text-sm opacity-70">Pembayaran belum tersedia.</p>}
        <Stack>
          {plans.map((plan) => (
            <PlanCard plan={plan} base={base} isCurrent={plan.id === page.planId} paymentsEnabled={paymentsEnabled} />
          ))}
        </Stack>
      </Section>
      <Section title="Pesanan">
        {orders.length === 0 ? (
          <EmptyState>Belum ada pesanan.</EmptyState>
        ) : (
          <List>
            {orders.map((order) => (
              <OrderItem order={order} />
            ))}
          </List>
        )}
      </Section>
    </AppShell>
  );
}
