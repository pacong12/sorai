import type { PageTheme } from "../../domain/themes";
import type { PageRow } from "../../modules/pages/pages.repository";
import { LinkButton } from "../ui";
import { PageHeading, WishForm } from "./blocks";
import { GuestShell } from "./guest-shell";

const NOBODY = { recipientName: null, recipientCode: null, paxQuota: 1 };

/** T-094: where friends or colleagues write on one card. What others wrote stays a surprise until it opens. */
export function SignCardView({ page, theme, action, flash }: { page: PageRow; theme: PageTheme; action: string; flash: string | undefined }) {
  return (
    <GuestShell page={page} theme={theme} heading={(m) => m.sign} flash={flash}>
      {(m) =>
        flash === "ok_note" ? (
          <div class="text-center">
            <LinkButton href={action} variant="secondary">
              {m.signAgain}
            </LinkButton>
          </div>
        ) : (
          <section class="flex flex-col gap-4">
            <PageHeading>{m.sign}</PageHeading>
            <p class="text-center opacity-80">{m.signLead}</p>
            <WishForm action={action} viewer={NOBODY} label={m.wish} submit={m.signSend} m={m} />
          </section>
        )
      }
    </GuestShell>
  );
}
