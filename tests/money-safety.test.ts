import { afterEach, describe, expect, it, vi } from "vitest";
import {
  formatCoercedAmount,
  formatTaka,
  formatTakaCompact,
  isTakaString,
  parseTaka,
  TAKA_SYMBOL
} from "../src";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("decimal and grouping separators", () => {
  it("reads a single dot as a decimal point", () => {
    expect(parseTaka(`${TAKA_SYMBOL}0.125`)).toBe(0.125);
    expect(parseTaka(`${TAKA_SYMBOL}0.500`)).toBe(0.5);
    expect(parseTaka(`${TAKA_SYMBOL}1.250`)).toBe(1.25);
    expect(formatTaka("0.500")).toBe(`${TAKA_SYMBOL}0.5`);
  });

  it("reads repeated dots as thousands grouping", () => {
    expect(parseTaka(`${TAKA_SYMBOL}1.234.567`)).toBe(1234567);
    expect(parseTaka(`${TAKA_SYMBOL}1.234.567,89`)).toBe(1234567.89);
  });

  it.each(["0,125", "1.5,250", "1,2.5", "1,23,45.50", "1,250.50,20"])(
    "rejects malformed grouping in %s",
    (value) => {
      expect(parseTaka(`${TAKA_SYMBOL}${value}`)).toBeNull();
      expect(() => formatTaka(value)).toThrow(TypeError);
    }
  );

  it("collapses malformed groups with decimals only when opted in", () => {
    expect(
      parseTaka(`${TAKA_SYMBOL}1,23,45.50`, { allowLooseCommaGrouping: true })
    ).toBe(12345.5);
  });

  it("accepts space grouping but never joins separate numbers", () => {
    expect(parseTaka(`${TAKA_SYMBOL}1 234 567`)).toBe(1234567);
    expect(parseTaka(`${TAKA_SYMBOL}12\u202f34\u202f567.5`)).toBe(1234567.5);
    expect(parseTaka(`${TAKA_SYMBOL}10 20`)).toBeNull();
    expect(parseTaka(`${TAKA_SYMBOL}100\n200`)).toBeNull();
    expect(() => formatTaka("10 20")).toThrow(TypeError);
  });
});

describe("currency tokens", () => {
  it.each(["BDT 100 BDT 200", "100 taka 50", `5${TAKA_SYMBOL}50`, "Takas 100"])(
    "rejects a token inside or repeated in %s",
    (value) => {
      expect(parseTaka(value)).toBeNull();
      expect(isTakaString(value)).toBe(false);
    }
  );

  it("accepts one token of each kind at either edge", () => {
    expect(parseTaka(`BDT ${TAKA_SYMBOL}100`)).toBe(100);
    expect(parseTaka(`${TAKA_SYMBOL}100 taka`)).toBe(100);
    expect(parseTaka(`- ${TAKA_SYMBOL} 100`)).toBe(-100);
    expect(parseTaka(`${TAKA_SYMBOL} -100`)).toBe(-100);
    expect(parseTaka("1e3BDT", { allowScientificNotation: true })).toBe(1000);
  });

  it("rejects more than one sign", () => {
    expect(parseTaka("+-5")).toBeNull();
    expect(parseTaka("-BDT -5")).toBeNull();
    expect(parseTaka("(-5)")).toBeNull();
  });
});

describe("untrusted input", () => {
  it("returns null for ordinary text that contains 0x", () => {
    expect(parseTaka("10x5")).toBeNull();
    expect(isTakaString("buy 10x5 packs")).toBe(false);
  });

  it.each([null, undefined, 5, {}])("returns null for non-string %s", (v) => {
    expect(parseTaka(v as never)).toBeNull();
    expect(isTakaString(v as never)).toBe(false);
  });

  it("rejects amounts that cannot keep their poisha", () => {
    expect(parseTaka("BDT 1000000000000000.55")).toBeNull();
    expect(() => formatTaka("1000000000000000.55")).toThrow(RangeError);
    expect(parseTaka("BDT 9999999999999.99")).toBe(9999999999999.99);
  });

  it("handles very large hostile strings quickly", () => {
    const startedAt = performance.now();
    parseTaka(`${TAKA_SYMBOL}1e${"9".repeat(1_000_000)}`, {
      allowScientificNotation: true
    });
    parseTaka(`${TAKA_SYMBOL}1${" ".repeat(500_000)}x`);
    parseTaka(`${"-".repeat(500_000)}1`);
    parseTaka(`${TAKA_SYMBOL}${"1,".repeat(300_000)}`);
    expect(performance.now() - startedAt).toBeLessThan(1_000);
  });
});

describe("formatting safety", () => {
  it("never shows a sign on an amount that rounds to zero", () => {
    expect(formatTaka(-0.001)).toBe(`${TAKA_SYMBOL}0`);
    expect(formatTaka(-0.4, { decimals: 0, negativeStyle: "accounting" })).toBe(
      `${TAKA_SYMBOL}0`
    );
    expect(formatTaka(-0.4, { decimals: 0, locale: "bn-BD" })).toBe(
      `${TAKA_SYMBOL}০`
    );
  });

  it("refuses unparsed or unsafe amounts", () => {
    expect(() => formatCoercedAmount(parseTaka("oops") as number)).toThrow(
      TypeError
    );
    expect(() => formatCoercedAmount(Number.NaN)).toThrow(TypeError);
    expect(() => formatTaka(2 ** 53)).toThrow(RangeError);
  });

  it("honours an empty zeroFormat", () => {
    expect(formatTaka(0, { zeroFormat: "" })).toBe("");
  });

  it("reuses number formatters", () => {
    const NativeNumberFormat = Intl.NumberFormat;
    let created = 0;

    class CountingNumberFormat extends NativeNumberFormat {
      constructor(...args: ConstructorParameters<typeof Intl.NumberFormat>) {
        super(...args);
        created += 1;
      }
    }

    vi.stubGlobal("Intl", { ...Intl, NumberFormat: CountingNumberFormat });

    for (let index = 0; index < 50; index += 1) {
      formatTaka(index + 0.123456789, { decimals: 7 });
    }

    expect(created).toBe(1);
  });
});

describe("compact precision", () => {
  it("does not lose a hundredth to floating point", () => {
    expect(formatTakaCompact(115_000)).toBe(`${TAKA_SYMBOL}1.15L`);
    expect(formatTakaCompact(1_150)).toBe(`${TAKA_SYMBOL}1.15K`);
    expect(formatTakaCompact(23_000_000)).toBe(`${TAKA_SYMBOL}2.3Cr`);
    expect(
      formatTakaCompact(4_350_000, { compactStyle: "international" })
    ).toBe(`${TAKA_SYMBOL}4.35M`);
  });

  it("matches exact integer arithmetic across the range", () => {
    for (let amount = 1_000; amount < 100_000_000; amount += 7_310) {
      const threshold =
        amount >= 10_000_000 ? 10_000_000 : amount >= 100_000 ? 100_000 : 1_000;
      const expected = Math.floor((amount * 100) / threshold);
      const shown = Number.parseFloat(formatTakaCompact(amount).slice(1));
      expect(Math.round(shown * 100)).toBe(expected);
    }
  });
});
