/**
 * Runs once per server instance before handling requests: fail fast on invalid env (§11.3).
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getServerEnv } = await import("./config/env");
    getServerEnv();
  }
}
