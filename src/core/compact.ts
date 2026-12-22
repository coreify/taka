import type {
  TakaCompactOptions,
  TakaLocale,
  TakaNumericInput
} from "../types";
import { formatBnLocalizedCompactAmount } from "./compact-bn-words";
import { formatCoercedAmount } from "./format";
import { toPlainDecimalString } from "./numeric-string";
import {
  coerceFiniteAmount,
  composeAmount,
  formatNumber,
  getCompactUnitLabel,
  getCompactUnits,
  resolveCurrencyDisplay,
  resolveFractionDigits,
  resolveLocale
} from "./shared";

export function formatTakaCompact(
  value: TakaNumericInput,
  options: TakaCompactOptions = {}
): string {
  const amount = coerceFiniteAmount(value, options);

  if (Math.abs(amount) < 1_000) {
    return formatCoercedAmount(amount, options);
  }

  const locale = resolveLocale(options.locale);

  return composeAmount(
    amount,
    formatCompactNumber(Math.abs(amount), locale, options),
    resolveCurrencyDisplay(options),
    locale,
    options
  );
}

function formatCompactNumber(
  absoluteValue: number,
  locale: TakaLocale,
  options: TakaCompactOptions
): string {
  const labelStyle = options.compactLabelStyle ?? "short";

  if (locale === "bn-BD" && labelStyle === "localized") {
    return formatBnLocalizedCompactAmount(absoluteValue);
  }

  const units = getCompactUnits(options.compactStyle ?? "south-asian");
  const unit = units.find(({ threshold }) => absoluteValue >= threshold);

  if (!unit) {
    throw new RangeError("Expected an amount of at least 1,000.");
  }

  const fractionDigits = resolveFractionDigits(
    absoluteValue / unit.threshold,
    options.decimals,
    options.trailingZeros
  );
  const scaledValue = scaleDownAndTruncate(
    absoluteValue,
    String(unit.threshold).length - 1,
    fractionDigits.maximumFractionDigits
  );
  const separator = labelStyle === "localized" ? " " : "";
  const label = getCompactUnitLabel(unit, locale, labelStyle);

  return `${formatNumber(scaledValue, locale, fractionDigits, false)}${separator}${label}`;
}

function scaleDownAndTruncate(
  value: number,
  powerOfTen: number,
  fractionDigits: number
): number {
  const [integerPart = "0", fractionPart = ""] =
    toPlainDecimalString(value).split(".");
  const splitIndex = integerPart.length - powerOfTen;
  const scaledFraction = `${integerPart.slice(splitIndex)}${fractionPart}`;

  return Number(
    `${integerPart.slice(0, splitIndex)}.${scaledFraction.slice(0, fractionDigits)}`
  );
}
