import { describe, expect, it } from "vitest";
import { formatTaka, fromPoisha, parseTaka, toPoisha } from "../src";
import type { TakaLocale } from "../src";

function* sampleAmounts(): Generator<number> {
  let seed = 20_261_223;

  for (let index = 0; index < 4_000; index += 1) {
    seed = (seed * 48_271) % 2_147_483_647;
    const scale = 10 ** (index % 14);
    yield Number(((seed / 2_147_483_647) * scale).toFixed(index % 5));
  }

  yield* [0, 0.01, 0.1, 999, 1_000, 99_999, 100_000, 9_999_999, 10_000_000];
  yield* [1.005, 2.675, 0.000_000_1, 9_999_999_999_999.99];
  yield Number.MAX_SAFE_INTEGER;
}

describe("exact formatting", () => {
  it.each<TakaLocale>(["en-BD", "bn-BD"])(
    "matches Intl.NumberFormat in %s",
    (locale) => {
      for (const useGrouping of [true, false]) {
        for (const decimals of [0, 1, 2, 4]) {
          for (const trailingZeros of [true, false]) {
            const formatter = new Intl.NumberFormat(locale, {
              minimumFractionDigits: trailingZeros ? decimals : 0,
              maximumFractionDigits: decimals,
              useGrouping
            });

            for (const amount of sampleAmounts()) {
              const shown = formatTaka(amount, {
                locale,
                decimals,
                trailingZeros,
                useGrouping
              });

              if (shown !== `৳${formatter.format(amount)}`) {
                expect(shown).toBe(`৳${formatter.format(amount)}`);
              }
            }
          }
        }
      }
    }
  );

  it("reads back what it writes", () => {
    for (const amount of sampleAmounts()) {
      const rounded = Number(amount.toFixed(2));
      expect(parseTaka(formatTaka(rounded))).toBe(rounded);
      expect(parseTaka(formatTaka(rounded, { locale: "bn-BD" }))).toBe(rounded);
    }
  });

  it("converts every hundredth to poisha and back", () => {
    for (let poisha = -250_000; poisha <= 250_000; poisha += 7) {
      expect(toPoisha(fromPoisha(poisha))).toBe(poisha);
    }

    expect(Object.is(toPoisha(-0), 0)).toBe(true);
    expect(toPoisha(1.005)).toBe(101);
  });
});
