import { describe, expect, it } from "vitest";
import {
  add,
  applyRate,
  divideRounded,
  money,
  parseMajor,
  parseRate,
  subtract,
  toMajorString,
  toWire,
} from "@/lib/money";

describe("money", () => {
  it("reproduces the illustrative calculation of spec §5 exactly in minor units", () => {
    const eligibleSales = subtract(parseMajor("10000"), parseMajor("800")); // 9,200.00
    const commission = applyRate(eligibleSales, "5%"); // 460.00
    const gross = add(commission, parseMajor("400")); // 860.00
    const talentFee = applyRate(gross, "5%"); // 43.00
    const brandFee = applyRate(gross, "10%"); // 86.00

    expect(toMajorString(eligibleSales)).toBe("9200.00");
    expect(toMajorString(commission)).toBe("460.00");
    expect(toMajorString(gross)).toBe("860.00");
    expect(toMajorString(subtract(gross, talentFee))).toBe("817.00"); // talent net before taxes
    expect(toMajorString(add(gross, brandFee))).toBe("946.00"); // brand cost
    expect(toMajorString(add(talentFee, brandFee))).toBe("129.00"); // platform gross fees
  });

  it("parses rates exactly without floating point", () => {
    expect(parseRate("0.05")).toEqual({ numerator: 5n, denominator: 100n });
    expect(parseRate("12.5%")).toEqual({ numerator: 125n, denominator: 1000n });
    expect(() => parseRate("abc")).toThrow();
  });

  it("rounds explicitly", () => {
    expect(divideRounded(5n, 2n, "half_up")).toBe(3n);
    expect(divideRounded(-5n, 2n, "half_up")).toBe(-3n);
    expect(divideRounded(5n, 2n, "half_even")).toBe(2n);
    expect(divideRounded(7n, 2n, "half_even")).toBe(4n);
    expect(divideRounded(7n, 3n, "floor")).toBe(2n);
    expect(divideRounded(-7n, 3n, "floor")).toBe(-3n);
    expect(divideRounded(7n, 3n, "ceil")).toBe(3n);
    expect(() => divideRounded(1n, 0n, "half_up")).toThrow(RangeError);
  });

  it("applies a rate with half-up rounding on cents", () => {
    // €3.33 × 5% = €0.1665 → €0.17 half-up, €0.16 floor
    expect(applyRate(money(333n), "0.05", "half_up").amountMinor).toBe(17n);
    expect(applyRate(money(333n), "0.05", "floor").amountMinor).toBe(16n);
  });

  it("parses major amounts strictly", () => {
    expect(parseMajor("1 234,5").amountMinor).toBe(123450n);
    expect(parseMajor("-0.01").amountMinor).toBe(-1n);
    expect(() => parseMajor("1.234")).toThrow();
    expect(() => parseMajor("1e3")).toThrow();
  });

  it("refuses unsafe numbers and serializes amounts as strings", () => {
    expect(() => money(0.1)).toThrow(RangeError);
    expect(toWire(money(946_00n))).toEqual({ amountMinor: "94600", currency: "EUR" });
  });
});
