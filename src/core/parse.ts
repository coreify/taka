import {
  TAKA_CODE,
  TAKA_NAME_BN,
  TAKA_NAME_EN,
  TAKA_SYMBOL
} from "./constants";
import { containsHexLiteral } from "./hex-literal";
import {
  isStrictPlainNumericString,
  isStrictScientificNumericString,
  normalizeAmountText,
  toSafeNumber
} from "./numeric-string";
import type { NormalizedAmountText } from "./numeric-string";
import type { ParseTakaOptions } from "../types";

const CURRENCY_TOKENS = [
  TAKA_SYMBOL,
  TAKA_CODE,
  TAKA_NAME_EN,
  TAKA_NAME_BN
] as const;

export function normalizeTakaInput(
  input: string,
  options: ParseTakaOptions = {}
): string {
  return normalizeTakaText(input, options).text;
}

export function parseTaka(
  input: string,
  options: ParseTakaOptions = {}
): number | null {
  if (typeof input !== "string") {
    return null;
  }

  if (containsHexLiteral(input)) {
    throw new TypeError("Hex numeric strings are not accepted.");
  }

  return parseTakaText(input, options, false);
}

export function isTakaString(
  input: string,
  options: ParseTakaOptions = {}
): boolean {
  return (
    typeof input === "string" &&
    !containsHexLiteral(input) &&
    parseTakaText(input, options, true) !== null
  );
}

function parseTakaText(
  input: string,
  options: ParseTakaOptions,
  requiresCurrencyToken: boolean
): number | null {
  if (input.indexOf(TAKA_SYMBOL) !== input.lastIndexOf(TAKA_SYMBOL)) {
    return null;
  }

  const { text, hasCurrencyToken } = normalizeTakaText(input, options);

  if (requiresCurrencyToken && !hasCurrencyToken) {
    return null;
  }

  const isAccepted =
    isStrictPlainNumericString(text) ||
    (options.allowScientificNotation === true &&
      hasCurrencyToken &&
      isStrictScientificNumericString(text));

  return isAccepted ? toSafeNumber(text) : null;
}

function normalizeTakaText(
  input: string,
  options: ParseTakaOptions
): NormalizedAmountText {
  return normalizeAmountText(input, CURRENCY_TOKENS, options);
}
