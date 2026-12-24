import type { PageStatus } from "../../domain/page-rules";
import { Badge, type BadgeTone } from "../ui";

const LABELS: Record<PageStatus, readonly [string, BadgeTone]> = {
  draft: ["Draf", "neutral"],
  published: ["Terbit", "success"],
  archived: ["Diarsipkan", "warning"],
  suspended: ["Ditangguhkan", "danger"],
};

export function StatusBadge({ status }: { status: PageStatus }) {
  const [text, tone] = LABELS[status];
  return <Badge tone={tone}>{text}</Badge>;
}
