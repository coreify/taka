const BANGLA_ZERO = "০".charCodeAt(0);
const ENGLISH_ZERO = "0".charCodeAt(0);
const BANGLA_DIGITS = Array.from("০১২৩৪৫৬৭৮৯");

export function toBanglaDigits(input: number | string): string {
  const text = String(input);
  let converted = "";

  for (let index = 0; index < text.length; index += 1) {
    converted +=
      BANGLA_DIGITS[text.charCodeAt(index) - ENGLISH_ZERO] ??
      text.charAt(index);
  }

  return converted;
}

export function toEnglishDigits(input: number | string): string {
  return String(input).replace(/[০-৯]/g, (digit) =>
    String(digit.charCodeAt(0) - BANGLA_ZERO)
  );
}
