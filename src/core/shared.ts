import {
  TAKA_CODE,
  TAKA_NAME_BN,
  TAKA_NAME_EN,
  TAKA_SYMBOL
} from "./constants";
import { containsHexLiteral } from "./hex-literal";
import { toBanglaDigits } from "./locale";
import {
  isSafeCoercedFiniteNumber,
  isSimpleAmount,
  isStrictPlainNumericString,
  isStrictScientificNumericString,
  normalizePlainNumericString,
  toSafeNumber
} from "./numeric-string";
import type {
  CompactUnit,
  TakaCompactLabelStyle,
  FractionDigits,
  TakaCompactStyle,
  TakaCurrencyDisplay,
  TakaCurrencyPosition,
  TakaFormatOptions,
  TakaLocale,
  TakaNumericInput
} from "../types";

const SOUTH_ASIAN_UNITS: CompactUnit[] = [
  {
    threshold: 10_000_000,
    shortLabel: "Cr",
    localizedEn: "crore",
    localizedBn: "কোটি"
  },
  {
    threshold: 100_000,
    shortLabel: "L",
    localizedEn: "lakh",
    localizedBn: "লাখ"
  },
  {
    threshold: 1_000,
    shortLabel: "K",
    localizedEn: "thousand",
    localizedBn: "হাজার"
  }
];

const INTERNATIONAL_UNITS: CompactUnit[] = [
  {
    threshold: 1_000_000_000,
    shortLabel: "B",
    localizedEn: "billion",
    localizedBn: "বিলিয়ন"
  },
  {
    threshold: 1_000_000,
    shortLabel: "M",
    localizedEn: "million",
    localizedBn: "মিলিয়ন"
  },
  {
    threshold: 1_000,
    shortLabel: "K",
    localizedEn: "thousand",
    localizedBn: "হাজার"
  }
];

const MAX_CACHED_FORMATTERS = 64;
const formatterCache = new Map<string, Intl.NumberFormat>();

export function assertSafeAmount(amount: number): void {
  if (!Number.isFinite(amount)) {
    throw new TypeError("Expected a finite number or numeric string.");
  }

  if (!isSafeCoercedFiniteNumber(amount)) {
    throw new RangeError("Amount is outside the safe numeric range.");
  }
}

export function coerceFiniteAmount(
  value: TakaNumericInput,
  options: Pick<
    TakaFormatOptions,
    "allowScientificNotation" | "allowLooseCommaGrouping"
  > = {}
): number {
  if (typeof value === "bigint") {
    if (
      value > BigInt(Number.MAX_SAFE_INTEGER) ||
      value < BigInt(Number.MIN_SAFE_INTEGER)
    ) {
      throw new RangeError("Amount is outside the safe numeric range.");
    }

    return Number(value);
  }

  const normalizedValue =
    value instanceof Number
      ? value.valueOf()
      : typeof value === "string"
        ? value.trim()
        : value;

  if (typeof normalizedValue === "string") {
    if (isSimpleAmount(normalizedValue)) {
      return Number(normalizedValue);
    }

    if (!normalizedValue) {
      throw new TypeError("Expected a finite number or numeric string.");
    }

    if (containsHexLiteral(normalizedValue)) {
      throw new TypeError("Hex numeric strings are not accepted.");
    }

    const normalized = normalizePlainNumericString(normalizedValue, {
      allowLooseCommaGrouping: options.allowLooseCommaGrouping === true
    });

    const isAccepted =
      isStrictPlainNumericString(normalized) ||
      (options.allowScientificNotation === true &&
        isStrictScientificNumericString(normalized));

    if (!isAccepted) {
      throw new TypeError(
        "Expected a finite number or plain numeric string (e.g. 1250, 1,250, or 1.234,56). Hex strings are not accepted. Enable allowScientificNotation for values like 1e6."
      );
    }

    const parsed = toSafeNumber(normalized);

    if (parsed === null) {
      throw new RangeError("Amount is outside the safe numeric range.");
    }

    return parsed;
  }

  assertSafeAmount(normalizedValue);

  return normalizedValue;
}

export function resolveLocale(locale?: TakaLocale): TakaLocale {
  return locale ?? "en-BD";
}

export function resolveCurrencyDisplay(
  options?: Pick<TakaFormatOptions, "currency" | "style">
): TakaCurrencyDisplay {
  return options?.style ?? options?.currency ?? "symbol";
}

function resolveCurrencyPosition(
  display: TakaCurrencyDisplay,
  position?: TakaCurrencyPosition
): TakaCurrencyPosition {
  if (position) {
    return position;
  }

  return display === "name" ? "after" : "before";
}

function resolveCurrencySpacing(
  display: TakaCurrencyDisplay,
  space?: boolean
): boolean {
  if (typeof space === "boolean") {
    return space;
  }

  return display !== "symbol";
}

export function resolveFractionDigits(
  value: number,
  decimals: number | undefined,
  trailingZeros: boolean | undefined,
  fallbackMaximum = 2
): FractionDigits {
  if (decimals === undefined) {
    return {
      minimumFractionDigits: 0,
      maximumFractionDigits: Number.isInteger(value) ? 0 : fallbackMaximum
    };
  }

  const safeDecimals = normalizeDecimalPlaces(decimals);

  return {
    minimumFractionDigits: trailingZeros === false ? 0 : safeDecimals,
    maximumFractionDigits: safeDecimals
  };
}

export function formatNumber(
  value: number,
  locale: TakaLocale,
  fractionDigits: FractionDigits,
  useGrouping: boolean
): string {
  return (
    formatExactNumber(value, locale, fractionDigits, useGrouping) ??
    getNumberFormatter(locale, fractionDigits, useGrouping).format(value)
  );
}

function formatExactNumber(
  value: number,
  locale: TakaLocale,
  { minimumFractionDigits, maximumFractionDigits }: FractionDigits,
  useGrouping: boolean
): string | undefined {
  const isBangla = locale === "bn-BD";

  if (!isBangla && locale !== "en-BD") {
    return undefined;
  }

  const text = String(value);
  const dotIndex = text.indexOf(".");
  const integerEnd = dotIndex === -1 ? text.length : dotIndex;

  if (
    text.length - integerEnd - 1 > maximumFractionDigits ||
    text.includes("e")
  ) {
    return undefined;
  }

  const integerPart = text.slice(0, integerEnd);
  const fractionPart = text.slice(integerEnd + 1);
  const integerText = useGrouping
    ? groupDigits(integerPart, isBangla ? 2 : 3)
    : integerPart;
  const fractionText = fractionPart.padEnd(minimumFractionDigits, "0");
  const formatted = fractionText
    ? `${integerText}.${fractionText}`
    : integerText;

  return isBangla ? toBanglaDigits(formatted) : formatted;
}

function groupDigits(digits: string, higherGroupSize: number): string {
  let end = digits.length - 3;
  let grouped = digits.slice(Math.max(end, 0));

  while (end > 0) {
    const start = Math.max(end - higherGroupSize, 0);
    grouped = `${digits.slice(start, end)},${grouped}`;
    end = start;
  }

  return grouped;
}

function getNumberFormatter(
  locale: TakaLocale,
  { minimumFractionDigits, maximumFractionDigits }: FractionDigits,
  useGrouping: boolean
): Intl.NumberFormat {
  const key = `${locale}|${minimumFractionDigits}|${maximumFractionDigits}|${useGrouping}`;
  const cached = formatterCache.get(key);

  if (cached) {
    return cached;
  }

  const formatter = new Intl.NumberFormat(locale, {
    minimumFractionDigits,
    maximumFractionDigits,
    useGrouping
  });

  if (formatterCache.size >= MAX_CACHED_FORMATTERS) {
    formatterCache.clear();
  }

  formatterCache.set(key, formatter);

  return formatter;
}

function getCurrencyLabel(
  display: TakaCurrencyDisplay,
  locale: TakaLocale
): string {
  if (display === "code") {
    return TAKA_CODE;
  }

  if (display === "name") {
    return locale === "bn-BD" ? TAKA_NAME_BN : TAKA_NAME_EN;
  }

  return TAKA_SYMBOL;
}

function combineCurrencyAndValue(
  currencyLabel: string,
  valueText: string,
  position: TakaCurrencyPosition,
  spaced: boolean
): string {
  const separator = spaced ? " " : "";
  return position === "after"
    ? `${valueText}${separator}${currencyLabel}`
    : `${currencyLabel}${separator}${valueText}`;
}

export function composeAmount(
  amount: number,
  formattedNumber: string,
  display: TakaCurrencyDisplay,
  locale: TakaLocale,
  options: Pick<
    TakaFormatOptions,
    "currencyPosition" | "space" | "negativeStyle"
  >
): string {
  const valueText = combineCurrencyAndValue(
    getCurrencyLabel(display, locale),
    formattedNumber,
    resolveCurrencyPosition(display, options.currencyPosition),
    resolveCurrencySpacing(display, options.space)
  );

  if (amount >= 0 || !/[1-9১-৯]/.test(formattedNumber)) {
    return valueText;
  }

  return options.negativeStyle === "accounting"
    ? `(${valueText})`
    : `-${valueText}`;
}

export function getCompactUnits(style: TakaCompactStyle): CompactUnit[] {
  return style === "international" ? INTERNATIONAL_UNITS : SOUTH_ASIAN_UNITS;
}

export function getCompactUnitLabel(
  unit: CompactUnit,
  locale: TakaLocale,
  labelStyle: TakaCompactLabelStyle
): string {
  if (labelStyle === "localized") {
    return locale === "bn-BD" ? unit.localizedBn : unit.localizedEn;
  }

  return unit.shortLabel;
}

function normalizeDecimalPlaces(decimals: number): number {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 20) {
    throw new RangeError(
      "Expected decimals to be an integer between 0 and 20."
    );
  }

  return decimals;
}
