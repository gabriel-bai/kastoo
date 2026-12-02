/** Only same-origin relative paths are allowed as post-auth destinations (open-redirect guard). */
export function safeNextPath(value: string | null | undefined, fallback = "/onboarding"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\"))
    return fallback;
  if (value.startsWith("/api/")) return fallback;
  return value;
}
