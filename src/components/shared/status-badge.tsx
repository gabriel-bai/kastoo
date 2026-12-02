import { Badge } from "@/components/ui/badge";

const TONES: Record<string, "neutral" | "accent" | "success" | "warning" | "danger"> = {
  draft: "neutral",
  submitted: "warning",
  under_review: "warning",
  changes_requested: "warning",
  approved: "success",
  rejected: "danger",
  suspended: "danger",
  archived: "neutral",
  unverified: "neutral",
  pending: "warning",
  verified: "success",
  restricted: "danger",
};

export function StatusBadge({ status, label }: { status: string; label: string }) {
  return <Badge tone={TONES[status] ?? "neutral"}>{label}</Badge>;
}
