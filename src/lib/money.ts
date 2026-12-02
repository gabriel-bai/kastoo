/**
 * Money primitives (master spec §5, §9.2).
 * - Amounts are integer minor units (`bigint`), never floats.
 * - Rates are decimal strings (e.g. "0.05", "12.5%") parsed into exact rationals.
 * - Rounding is explicit at every step.
 */

export const SUPPORTED_CURRENCIES = ["EUR"] as const;
export type Currency = (typeof SUPPORTED_CURRENCIES)[number];

export interface Money {
  readonly amountMinor: bigint;
  readonly currency: Currency;
}

export type RoundingMode = "half_up" | "half_even" | "floor" | "ceil";

const MINOR_DIGITS: Record<Currency, number> = { EUR: 2 };

export function money(amountMinor: bigint | number, currency: Currency = "EUR"): Money {
  if (typeof amountMinor === "number" && !Number.isSafeInteger(amountMinor)) {
    throw new RangeError("Minor-unit amounts must be safe integers");
  }
  return { amountMinor: BigInt(amountMinor), currency };
}

function assertSameCurrency(a: Money, b: Money): void {
  if (a.currency !== b.currency) {
    throw new Error(`Currency mismatch: ${a.currency} vs ${b.currency}`);
  }
}

export const add = (a: Money, b: Money): Money => {
  assertSameCurrency(a, b);
  return money(a.amountMinor + b.amountMinor, a.currency);
};

export const subtract = (a: Money, b: Money): Money => {
  assertSameCurrency(a, b);
  return money(a.amountMinor - b.amountMinor, a.currency);
};

export const sum = (items: readonly Money[], currency: Currency = "EUR"): Money =>
  items.reduce((acc, m) => add(acc, m), money(0n, currency));

/** Exact rational representation of a decimal rate. */
export interface Rate {
  readonly numerator: bigint;
  readonly denominator: bigint;
}

/** Parse "0.05", "5%", "12.345%" exactly. Rejects floats-as-numbers to avoid binary error. */
export function parseRate(input: string): Rate {
  const trimmed = input.trim();
  const isPercent = trimmed.endsWith("%");
  const raw = isPercent ? trimmed.slice(0, -1).trim() : trimmed;
  if (!/^-?\d+(\.\d+)?$/.test(raw)) throw new Error(`Invalid rate: ${input}`);
  const negative = raw.startsWith("-");
  const [intPart = "0", fracPart = ""] = raw.replace("-", "").split(".");
  let numerator = BigInt(intPart + fracPart);
  let denominator = 10n ** BigInt(fracPart.length);
  if (isPercent) denominator *= 100n;
  if (negative) numerator = -numerator;
  return { numerator, denominator };
}

/** Divide with explicit rounding. */
export function divideRounded(numerator: bigint, denominator: bigint, mode: RoundingMode): bigint {
  if (denominator === 0n) throw new RangeError("Division by zero");
  if (denominator < 0n) {
    numerator = -numerator;
    denominator = -denominator;
  }
  const quotient = numerator / denominator; // truncates toward zero
  const remainder = numerator % denominator;
  if (remainder === 0n) return quotient;
  const negative = numerator < 0n;
  const twiceRemainder = (remainder < 0n ? -remainder : remainder) * 2n;
  const awayFromZero = negative ? quotient - 1n : quotient + 1n;
  switch (mode) {
    case "floor":
      return negative ? quotient - 1n : quotient;
    case "ceil":
      return negative ? quotient : quotient + 1n;
    case "half_up":
      return twiceRemainder >= denominator ? awayFromZero : quotient;
    case "half_even":
      if (twiceRemainder > denominator) return awayFromZero;
      if (twiceRemainder < denominator) return quotient;
      return quotient % 2n === 0n ? quotient : awayFromZero;
  }
}

/** amount × rate, rounded to minor units. Default rounding: half-up per line (PAYMENTS.md). */
export function applyRate(
  amount: Money,
  rate: Rate | string,
  mode: RoundingMode = "half_up",
): Money {
  const r = typeof rate === "string" ? parseRate(rate) : rate;
  return money(
    divideRounded(amount.amountMinor * r.numerator, r.denominator, mode),
    amount.currency,
  );
}

/** Parse a user-entered major-unit decimal string ("1234.5") into minor units without floats. */
export function parseMajor(input: string, currency: Currency = "EUR"): Money {
  const digits = MINOR_DIGITS[currency];
  const normalized = input.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) throw new Error(`Invalid amount: ${input}`);
  const negative = normalized.startsWith("-");
  const [intPart = "0", fracPart = ""] = normalized.replace("-", "").split(".");
  if (fracPart.length > digits) throw new Error(`Too many decimals for ${currency}: ${input}`);
  const minor =
    BigInt(intPart) * 10n ** BigInt(digits) + BigInt(fracPart.padEnd(digits, "0") || "0");
  return money(negative ? -minor : minor, currency);
}

/** Exact decimal string in major units, e.g. 94600n → "946.00". */
export function toMajorString(m: Money): string {
  const digits = MINOR_DIGITS[m.currency];
  const negative = m.amountMinor < 0n;
  const abs = negative ? -m.amountMinor : m.amountMinor;
  const base = 10n ** BigInt(digits);
  const int = abs / base;
  const frac = (abs % base).toString().padStart(digits, "0");
  return `${negative ? "-" : ""}${int}.${frac}`;
}

/** Locale-aware display formatting. Display only — never parse this back. */
export function formatMoney(m: Money, locale: string): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency: m.currency }).format(
    // Intl formats decimal strings exactly (no float conversion).
    toMajorString(m) as Intl.StringNumericLiteral,
  );
}

/** JSON-safe wire format (string amount to avoid JS number precision loss). */
export const toWire = (m: Money) => ({
  amountMinor: m.amountMinor.toString(),
  currency: m.currency,
});
