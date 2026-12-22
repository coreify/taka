import {
  assertSafeAmount,
  coerceFiniteAmount,
  composeAmount,
  formatNumber,
  resolveCurrencyDisplay,
  resolveFractionDigits,
  resolveLocale
} from "./shared";
import type { TakaFormatOptions, TakaNumericInput } from "../types";

/** Format an amount that has already been coerced with {@link coerceFiniteAmount}. */
export function formatCoercedAmount(
  amount: number,
  options: TakaFormatOptions = {}
): string {
  assertSafeAmount(amount);

  if (amount === 0 && options.zeroFormat !== undefined) {
    return options.zeroFormat;
  }

  const locale = resolveLocale(options.locale);
  const formattedNumber = formatNumber(
    Math.abs(amount),
    locale,
    resolveFractionDigits(amount, options.decimals, options.trailingZeros),
    options.useGrouping ?? true
  );

  return composeAmount(
    amount,
    formattedNumber,
    resolveCurrencyDisplay(options),
    locale,
    options
  );
}

export function formatTaka(
  value: TakaNumericInput,
  options: TakaFormatOptions = {}
): string {
  return formatCoercedAmount(coerceFiniteAmount(value, options), options);
}
