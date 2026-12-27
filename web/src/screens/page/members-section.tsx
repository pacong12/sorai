import { UserPlusIcon } from "lucide-react"
import { useNavigate } from "react-router"
import { z } from "zod"
import { useConfirm } from "@/components/confirm"
import { FormDialog } from "@/components/form-dialog"
import { formValues, TextField } from "@/components/form-fields"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { m } from "@/lib/i18n"
import { useApi, useChange } from "@/lib/use-api"
import { Row, Rows, Section, TabState, usePage } from "./page-kit"

const membersSchema = z.object({
  members: z.array(z.object({ userId: z.string(), name: z.string(), email: z.string(), role: z.enum(["owner", "collaborator", "receptionist"]), isMe: z.boolean() })),
  invites: z.array(z.object({ id: z.number(), email: z.string() })),
})
type Member = z.infer<typeof membersSchema>["members"][number]

function InviteDialog({ base, reload }: { base: string; reload: () => Promise<void> }) {
  const { send } = useChange(reload)
  const trigger = (
    <Button variant="outline">
      <UserPlusIcon data-icon="inline-start" />
      {m.inviteMember}
    </Button>
  )
  return (
    <FormDialog title={m.inviteMember} description={m.inviteMemberIntro} submitLabel={m.sendInvite} trigger={trigger} onSave={(form) => send(`${base}/members/invites`, { method: "POST", body: { email: formValues(form).email ?? "" }, done: "ok_invited" })}>
      <TextField label={m.email} name="email" type="email" required maxLength={254} autoComplete="off" />
    </FormDialog>
  )
}

/** T-114: who fills in this page together. */
export function MembersSection() {
  const { data: page, base } = usePage()
  const { data, error, reload } = useApi(`${base}/members`, membersSchema)
  const { busy, send } = useChange(reload)
  const confirm = useConfirm()
  const navigate = useNavigate()
  const { isOwner } = page

  const remove = ({ userId, name, isMe }: Member) =>
    confirm({
      title: isMe ? m.leavePageTitle : m.removeMemberTitle(name),
      action: isMe ? m.leavePage : m.removeMember,
      onConfirm: async () => {
        const done = await send(`${base}/members/${userId}`, { method: "DELETE", done: "ok_saved" })
        // The page is no longer theirs to see.
        if (done && isMe) navigate("/", { replace: true })
        return done
      },
    })

  if (!data) return <TabState error={error} onRetry={reload} />
  return (
    <Section title={m.membersTitle} description={m.membersIntro}>
      <Rows>
        {data.members.map((member) => (
          <Row
            key={member.userId}
            title={member.name}
            detail={member.email}
            badges={
              <>
                {member.role === "owner" && <Badge variant="secondary">{m.memberOwner}</Badge>}
                {member.isMe && <Badge variant="outline">{m.memberYou}</Badge>}
              </>
            }
            actions={
              member.role === "collaborator" &&
              (isOwner || member.isMe) && (
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => remove(member)}>
                  {member.isMe ? m.leavePage : m.removeMember}
                </Button>
              )
            }
          />
        ))}
        {data.invites.map((invite) => (
          <Row
            key={invite.id}
            title={invite.email}
            badges={<Badge variant="outline">{m.invitePending}</Badge>}
            actions={
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => void send(`${base}/members/invites/${invite.id}`, { method: "DELETE", done: "ok_saved" })}>
                {m.cancelInvite}
              </Button>
            }
          />
        ))}
      </Rows>
      {isOwner && (
        <div>
          <InviteDialog base={base} reload={reload} />
        </div>
      )}
    </Section>
  )
}
