import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const styles = {
  info: { icon: Info, className: "border-info/30 bg-info/5" },
  success: { icon: CheckCircle2, className: "border-success/30 bg-success/5" },
  warning: { icon: TriangleAlert, className: "border-warning/40 bg-warning/5" },
  error: { icon: AlertCircle, className: "border-destructive/40 bg-destructive/5" },
} as const;

export function Alert({
  tone = "info",
  title,
  children,
  className,
  live = false,
}: {
  tone?: keyof typeof styles;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** Announce to screen readers when it appears (form feedback). */
  live?: boolean;
}) {
  const { icon: Icon, className: toneClass } = styles[tone];
  return (
    <div
      role={live ? (tone === "error" ? "alert" : "status") : undefined}
      className={cn("flex gap-3 rounded-md border p-4 text-sm", toneClass, className)}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="grid gap-1">
        {title ? <p className="font-medium">{title}</p> : null}
        {children ? <div className="text-muted-foreground">{children}</div> : null}
      </div>
    </div>
  );
}
