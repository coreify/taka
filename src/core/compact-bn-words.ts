import { toBanglaDigits } from "./locale";

const BANGLA_UNITS = [
  { size: 10_000_000, name: "কোটি" },
  { size: 100_000, name: "লাখ" },
  { size: 1_000, name: "হাজার" }
] as const;

/**
 * Bengali compact phrasing using কোটি / লাখ / হাজার (not decimal "১.২৫ লাখ" for million-scale amounts).
 * Example: 1,250,000 → "১২ লাখ ৫০ হাজার".
 */
export function formatBnLocalizedCompactAmount(absoluteValue: number): string {
  const parts: string[] = [];
  let rest = Math.trunc(absoluteValue);

  for (const { size, name } of BANGLA_UNITS) {
    const count = Math.floor(rest / size);
    rest %= size;

    if (count > 0) {
      parts.push(`${count} ${name}`);
    }
  }

  if (rest > 0 || parts.length === 0) {
    parts.push(String(rest));
  }

  return toBanglaDigits(parts.join(" "));
}
