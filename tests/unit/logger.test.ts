import { describe, expect, it } from "vitest";
import { createLogger, redact } from "@/lib/logger";

describe("logger", () => {
  it("redacts secrets and personal data at any depth", () => {
    const out = redact({
      userId: "u1",
      email: "a@b.c",
      nested: { apiKey: "k", list: [{ password: "p", amountMinor: 10n }] },
    });
    expect(out).toEqual({
      userId: "u1",
      email: "[REDACTED]",
      nested: { apiKey: "[REDACTED]", list: [{ password: "[REDACTED]", amountMinor: "10" }] },
    });
  });

  it("emits structured JSON lines with bindings", () => {
    const lines: string[] = [];
    const log = createLogger({ requestId: "r1" }, (line) => lines.push(line)).child({
      module: "test",
    });
    log.info("hello", { token: "secret" });
    const entry = JSON.parse(lines[0] ?? "{}");
    expect(entry).toMatchObject({
      level: "info",
      message: "hello",
      requestId: "r1",
      module: "test",
      token: "[REDACTED]",
    });
  });
});
