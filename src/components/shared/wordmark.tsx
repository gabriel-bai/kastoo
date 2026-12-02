import { cn } from "@/lib/cn";

/**
 * Lowercase wordmark "kastoo." — provisional (OD-01).
 * The period is drawn as an Electric Lime dot with an ink outline so it stays visible on light
 * backgrounds (lime alone fails non-text contrast on white).
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="kastoo."
      className={cn("inline-flex items-baseline font-semibold tracking-tight lowercase", className)}
    >
      <span aria-hidden>kastoo</span>
      <span
        aria-hidden
        className="ml-[0.06em] inline-block size-[0.3em] rounded-full bg-accent ring-1 ring-foreground"
      />
    </span>
  );
}
