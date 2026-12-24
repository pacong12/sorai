export type RsvpLike = { attendance: "yes" | "no" | "maybe"; pax: number; recipientId: number | null };

export type RsvpSummary = {
  yes: number;
  no: number;
  maybe: number;
  unanswered: number;
  attendingPax: number;
};

/** AC-06.1: totals per answer, recipients without an answer, and headcount of those attending. */
export function summarizeRsvps(rsvps: readonly RsvpLike[], recipientCount: number): RsvpSummary {
  const summary: RsvpSummary = { yes: 0, no: 0, maybe: 0, unanswered: 0, attendingPax: 0 };
  let answeredRecipients = 0;
  for (const rsvp of rsvps) {
    summary[rsvp.attendance] += 1;
    if (rsvp.attendance === "yes") summary.attendingPax += rsvp.pax;
    if (rsvp.recipientId !== null) answeredRecipients += 1;
  }
  summary.unanswered = Math.max(0, recipientCount - answeredRecipients);
  return summary;
}
