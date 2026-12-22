import { toPlainDecimalString } from "./numeric-string";

/** Bangladeshi poisha per one taka (ISO 4217 minor units for BDT). */
export const TAKA_POISHA_PER_TAKA = 100;
const MAX_SAFE_POISHA = BigInt(Number.MAX_SAFE_INTEGER);
const MAX_EXACT_POISHA = 1e15;
const POISHA_SCALE = 2;

export function toPoisha(majorUnits: number): number {
  if (!Number.isFinite(majorUnits)) {
    throw new TypeError("Expected a finite number.");
  }

  const nearestPoisha = Math.round(majorUnits * TAKA_POISHA_PER_TAKA);

  if (
    Math.abs(nearestPoisha) < MAX_EXACT_POISHA &&
    nearestPoisha / TAKA_POISHA_PER_TAKA === majorUnits
  ) {
    return nearestPoisha + 0;
  }

  const poisha = roundMajorUnitsToPoisha(majorUnits);

  if (poisha > MAX_SAFE_POISHA || poisha < -MAX_SAFE_POISHA) {
    throw new RangeError("Poisha amount is outside the safe integer range.");
  }

  return Number(poisha);
}

export function fromPoisha(minorUnits: number): number {
  if (!Number.isFinite(minorUnits)) {
    throw new TypeError("Expected a finite number.");
  }

  if (!Number.isInteger(minorUnits)) {
    throw new RangeError("Expected an integer poisha amount.");
  }

  if (!Number.isSafeInteger(minorUnits)) {
    throw new RangeError("Poisha amount is outside the safe integer range.");
  }

  return minorUnits / TAKA_POISHA_PER_TAKA;
}

function roundMajorUnitsToPoisha(majorUnits: number): bigint {
  const negative = majorUnits < 0 || Object.is(majorUnits, -0);
  const decimalString = toPlainDecimalString(Math.abs(majorUnits));
  const [integerPart = "0", fractionPart = ""] = decimalString.split(".");
  const leadingFractionDigits = fractionPart
    .padEnd(POISHA_SCALE, "0")
    .slice(0, POISHA_SCALE);
  const integerDigits =
    `${integerPart}${leadingFractionDigits}`.replace(/^0+(?=\d)/, "") || "0";
  const roundingDigit = fractionPart[POISHA_SCALE] ?? "0";
  const trailingDigits = fractionPart.slice(POISHA_SCALE + 1);
  let rounded = BigInt(integerDigits);

  if (shouldRoundMagnitudeUp(roundingDigit, trailingDigits, negative)) {
    rounded += 1n;
  }

  return negative ? -rounded : rounded;
}

function shouldRoundMagnitudeUp(
  roundingDigit: string,
  trailingDigits: string,
  negative: boolean
): boolean {
  if (roundingDigit > "5") {
    return true;
  }

  if (roundingDigit < "5") {
    return false;
  }

  if (/[1-9]/.test(trailingDigits)) {
    return true;
  }

  return !negative;
}
