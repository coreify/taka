import { toEnglishDigits } from "./locale";

const MAX_SAFE_INTEGER_STRING = String(Number.MAX_SAFE_INTEGER);
const MAX_SAFE_INTEGER_LENGTH = MAX_SAFE_INTEGER_STRING.length;
const SIMPLE_AMOUNT_PATTERN = /^-?\d{1,13}(?:\.\d{1,2})?$/;
const PLAIN_NUMBER_PATTERN = /^-?(?:\d+\.?\d*|\.\d+)$/;
const SCIENTIFIC_NOTATION_PATTERN = /^-?(?:\d+(?:\.\d+)?|\.\d+)[eE][+-]?\d+$/;
const THOUSANDS_SPACE_GROUPING_PATTERN =
  /^[1-9]\d{0,2}(?: \d{3})+(?:[.,]\d+)?$/;
const INDIAN_SPACE_GROUPING_PATTERN = /^[1-9]\d?(?: \d{2})+ \d{3}(?:[.,]\d+)?$/;

export interface NormalizePlainNumericOptions {
  allowParentheses?: boolean;
  allowLooseCommaGrouping?: boolean;
}

export interface NormalizedAmountText {
  text: string;
  hasCurrencyToken: boolean;
}

export function normalizePlainNumericString(
  raw: string,
  options: NormalizePlainNumericOptions = {}
): string {
  return normalizeAmountText(raw, [], options).text;
}

export function normalizeAmountText(
  raw: string,
  currencyTokens: readonly string[],
  options: NormalizePlainNumericOptions = {}
): NormalizedAmountText {
  let body = toEnglishDigits(raw)
    .replace(/[\u00a0\u2009\u202f]/g, " ")
    .replace(/[−–—]/g, "-")
    .trim();
  let signs = "";

  if (
    (options.allowParentheses ?? true) &&
    body.startsWith("(") &&
    body.endsWith(")")
  ) {
    signs = "-";
    body = body.slice(1, -1).trim();
  }

  const unusedTokens = new Set(currencyTokens);

  while (signs.length < 2 && !isDigitAt(body, 0)) {
    if (body.startsWith("-") || body.startsWith("+")) {
      signs += body.charAt(0);
      body = body.slice(1).trimStart();
      continue;
    }

    const token = findToken(unusedTokens, (candidate) =>
      equalsIgnoringCase(body.slice(0, candidate.length), candidate)
    );

    if (token === undefined) {
      break;
    }

    unusedTokens.delete(token);
    body = body.slice(token.length).trimStart();
  }

  while (!isDigitAt(body, body.length - 1)) {
    const token = findToken(unusedTokens, (candidate) =>
      equalsIgnoringCase(body.slice(-candidate.length), candidate)
    );

    if (token === undefined) {
      break;
    }

    unusedTokens.delete(token);
    body = body.slice(0, -token.length).trimEnd();
  }

  const sign = signs === "+" ? "" : signs;
  const digits = normalizeNumericSeparators(stripSpaceGrouping(body), options);

  return {
    text: `${sign}${digits}`,
    hasCurrencyToken: unusedTokens.size < currencyTokens.length
  };
}

function isDigitAt(value: string, index: number): boolean {
  const code = value.charCodeAt(index);
  return code >= 48 && code <= 57;
}

function findToken(
  tokens: ReadonlySet<string>,
  matches: (token: string) => boolean
): string | undefined {
  for (const token of tokens) {
    if (matches(token)) {
      return token;
    }
  }

  return undefined;
}

function equalsIgnoringCase(left: string, right: string): boolean {
  return left.toLowerCase() === right.toLowerCase();
}

function stripSpaceGrouping(value: string): string {
  return THOUSANDS_SPACE_GROUPING_PATTERN.test(value) ||
    INDIAN_SPACE_GROUPING_PATTERN.test(value)
    ? value.replace(/ /g, "")
    : value;
}

function normalizeNumericSeparators(
  value: string,
  options: Pick<NormalizePlainNumericOptions, "allowLooseCommaGrouping">
): string {
  const hasDot = value.includes(".");
  const hasComma = value.includes(",");

  if (hasDot && hasComma) {
    return normalizeMixedSeparators(value, options);
  }

  if (hasComma) {
    return normalizeCommaOnlySeparators(value, options);
  }

  if (hasDot && hasRepeatedDotGrouping(value)) {
    return value.replace(/\./g, "");
  }

  return value;
}

function normalizeMixedSeparators(
  value: string,
  options: Pick<NormalizePlainNumericOptions, "allowLooseCommaGrouping">
): string {
  const lastDotIndex = value.lastIndexOf(".");
  const lastCommaIndex = value.lastIndexOf(",");
  const decimalIndex = Math.max(lastDotIndex, lastCommaIndex);
  const integerPart = value.slice(0, decimalIndex);
  const fractionPart = value.slice(decimalIndex + 1);

  if (lastCommaIndex > lastDotIndex) {
    return hasThousandsDotGrouping(integerPart)
      ? `${integerPart.replace(/\./g, "")}.${fractionPart}`
      : value;
  }

  const isGrouped =
    hasThousandsCommaGrouping(integerPart) ||
    hasIndianCommaGrouping(integerPart) ||
    (options.allowLooseCommaGrouping === true && /^[\d,]+$/.test(integerPart));

  return isGrouped ? `${integerPart.replace(/,/g, "")}.${fractionPart}` : value;
}

function normalizeCommaOnlySeparators(
  value: string,
  options: Pick<NormalizePlainNumericOptions, "allowLooseCommaGrouping">
): string {
  if (hasThousandsCommaGrouping(value) || hasIndianCommaGrouping(value)) {
    return value.replace(/,/g, "");
  }

  if (countOccurrences(value, ",") > 1) {
    return options.allowLooseCommaGrouping ? value.replace(/,/g, "") : value;
  }

  return /^\d+,\d{1,2}$/.test(value) ? value.replace(",", ".") : value;
}

function hasIndianCommaGrouping(value: string): boolean {
  return /^[1-9]\d{0,2}(?:,\d{2})*,\d{3}$/.test(value);
}

function hasThousandsCommaGrouping(value: string): boolean {
  return /^[1-9]\d{0,2}(?:,\d{3})+$/.test(value);
}

function hasThousandsDotGrouping(value: string): boolean {
  return /^[1-9]\d{0,2}(?:\.\d{3})+$/.test(value);
}

function hasRepeatedDotGrouping(value: string): boolean {
  return /^[1-9]\d{0,2}(?:\.\d{3}){2,}$/.test(value);
}

function countOccurrences(value: string, needle: string): number {
  return value.split(needle).length - 1;
}

export function isSimpleAmount(value: string): boolean {
  return SIMPLE_AMOUNT_PATTERN.test(value);
}

export function isStrictPlainNumericString(normalized: string): boolean {
  return normalized.length > 0 && PLAIN_NUMBER_PATTERN.test(normalized);
}

export function isStrictScientificNumericString(normalized: string): boolean {
  return normalized.length > 0 && SCIENTIFIC_NOTATION_PATTERN.test(normalized);
}

export function isSafeCoercedFiniteNumber(n: number): boolean {
  if (!Number.isFinite(n)) {
    return false;
  }

  if (Object.is(n, -0) || n === 0) {
    return true;
  }

  if (Number.isInteger(n)) {
    return Number.isSafeInteger(n);
  }

  return Math.abs(n) <= Number.MAX_SAFE_INTEGER;
}

export function toSafeNumber(value: string): number | null {
  if (isSimpleAmount(value)) {
    return Number(value);
  }

  const isScientific = isStrictScientificNumericString(value);
  const analysis = isScientific
    ? analyzeScientificNumericString(value)
    : analyzePlainNumericString(value);

  if (!isDecimalWithinSafeRange(analysis)) {
    return null;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || (parsed === 0 && !analysis.isZero)) {
    return null;
  }

  return isScientific || keepsPoisha(value, parsed) ? parsed : null;
}

export function toPlainDecimalString(value: number): string {
  const text = String(value);

  if (!/e/i.test(text)) {
    return text;
  }

  const [coefficient = "0", exponentText = "0"] = text.split(/e/i, 2);
  const [integerPart = "0", fractionPart = ""] = coefficient.split(".");
  const digits = `${integerPart}${fractionPart}`;
  const decimalIndex = integerPart.length + Number(exponentText);

  if (decimalIndex <= 0) {
    return `0.${"0".repeat(-decimalIndex)}${digits}`;
  }

  if (decimalIndex >= digits.length) {
    return digits.padEnd(decimalIndex, "0");
  }

  return `${digits.slice(0, decimalIndex)}.${digits.slice(decimalIndex)}`;
}

function keepsPoisha(value: string, parsed: number): boolean {
  const unsignedValue = value.startsWith("-") ? value.slice(1) : value;
  const [integerPart = "", fractionPart = ""] = unsignedValue.split(".");

  if (fractionPart.length > 2) {
    return true;
  }

  const integerDigits = integerPart.replace(/^0+/, "") || "0";
  return (
    Math.abs(parsed).toFixed(2) ===
    `${integerDigits}.${fractionPart.padEnd(2, "0")}`
  );
}

interface DecimalMagnitudeAnalysis {
  decimalIndex: number;
  isZero: boolean;
  significantDigits: string;
}

function analyzePlainNumericString(value: string): DecimalMagnitudeAnalysis {
  const unsignedValue = value.startsWith("-") ? value.slice(1) : value;
  const [integerPart = "0", fractionPart = ""] = unsignedValue.split(".");

  return analyzeNormalizedDecimalParts(integerPart, fractionPart, 0);
}

function analyzeScientificNumericString(
  value: string
): DecimalMagnitudeAnalysis {
  const unsignedValue = value.startsWith("-") ? value.slice(1) : value;
  const [coefficient = "0", exponentPart = "0"] = unsignedValue.split(
    /[eE]/,
    2
  );
  const [integerPart = "0", fractionPart = ""] = coefficient.split(".");

  return analyzeNormalizedDecimalParts(
    integerPart,
    fractionPart,
    Number(exponentPart)
  );
}

function analyzeNormalizedDecimalParts(
  integerPart: string,
  fractionPart: string,
  exponent: number
): DecimalMagnitudeAnalysis {
  const combinedDigits = `${integerPart}${fractionPart}`;

  if (!combinedDigits || !/[1-9]/.test(combinedDigits)) {
    return {
      decimalIndex: 1,
      isZero: true,
      significantDigits: "0"
    };
  }

  const leadingZerosMatch = combinedDigits.match(/^0+/);
  const leadingZeroCount = leadingZerosMatch?.[0].length ?? 0;

  return {
    decimalIndex: integerPart.length + exponent - leadingZeroCount,
    isZero: false,
    significantDigits: combinedDigits.slice(leadingZeroCount)
  };
}

function isDecimalWithinSafeRange(analysis: DecimalMagnitudeAnalysis): boolean {
  if (analysis.isZero || analysis.decimalIndex <= 0) {
    return true;
  }

  if (analysis.decimalIndex < MAX_SAFE_INTEGER_LENGTH) {
    return true;
  }

  if (analysis.decimalIndex > MAX_SAFE_INTEGER_LENGTH) {
    return false;
  }

  const integerDigits = takeIntegerDigits(analysis, MAX_SAFE_INTEGER_LENGTH);

  if (integerDigits < MAX_SAFE_INTEGER_STRING) {
    return true;
  }

  if (integerDigits > MAX_SAFE_INTEGER_STRING) {
    return false;
  }

  return !/[1-9]/.test(
    analysis.significantDigits.slice(MAX_SAFE_INTEGER_LENGTH)
  );
}

function takeIntegerDigits(
  analysis: DecimalMagnitudeAnalysis,
  count: number
): string {
  if (analysis.significantDigits.length >= count) {
    return analysis.significantDigits.slice(0, count);
  }

  return analysis.significantDigits.padEnd(count, "0");
}
