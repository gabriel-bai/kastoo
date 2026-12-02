/**
 * Structured JSON logger with redaction (master spec §9.1, §9.5).
 * Keys matching secret/PII patterns are replaced with "[REDACTED]" at any depth.
 */

type Level = "debug" | "info" | "warn" | "error";

const REDACT_KEY =
  /pass(word)?|secret|token|api[-_]?key|authorization|cookie|session|iban|bic|card|cvc|ssn|siret|siren|email|phone|address|dob|birth|ip(_?address)?$/i;

const MAX_DEPTH = 6;

export function redact(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) return "[TRUNCATED]";
  if (value === null || typeof value !== "object") {
    return typeof value === "bigint" ? value.toString() : value;
  }
  if (value instanceof Error) {
    return { name: value.name, message: value.message };
  }
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [key, inner] of Object.entries(value)) {
    out[key] = REDACT_KEY.test(key) ? "[REDACTED]" : redact(inner, depth + 1);
  }
  return out;
}

export interface Logger {
  debug(message: string, context?: Record<string, unknown>): void;
  info(message: string, context?: Record<string, unknown>): void;
  warn(message: string, context?: Record<string, unknown>): void;
  error(message: string, context?: Record<string, unknown>): void;
  child(bindings: Record<string, unknown>): Logger;
}

type Sink = (line: string, level: Level) => void;

const defaultSink: Sink = (line, level) => {
  // stdout/stderr are collected by the platform (Vercel); Sentry added in Slice 6.
  if (level === "error" || level === "warn") process.stderr.write(line + "\n");
  else process.stdout.write(line + "\n");
};

export function createLogger(
  bindings: Record<string, unknown> = {},
  sink: Sink = defaultSink,
): Logger {
  const emit = (level: Level, message: string, context?: Record<string, unknown>) => {
    const entry = {
      level,
      time: new Date().toISOString(),
      message,
      ...(redact(bindings) as object),
      ...(context ? (redact(context) as object) : {}),
    };
    sink(JSON.stringify(entry), level);
  };
  return {
    debug: (m, c) => {
      if (process.env.APP_ENV === "development") emit("debug", m, c);
    },
    info: (m, c) => emit("info", m, c),
    warn: (m, c) => emit("warn", m, c),
    error: (m, c) => emit("error", m, c),
    child: (more) => createLogger({ ...bindings, ...more }, sink),
  };
}

export const logger = createLogger({ service: "kastoo" });
