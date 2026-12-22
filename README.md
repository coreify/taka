<div align="center">

<img src="https://taka.js.org/android-chrome-192x192.png" alt="" width="96" height="96">

# Taka

Format, shorten and read Bangladeshi Taka (BDT) in JavaScript, TypeScript and React. Lakh and crore, Bangla digits and poisha included.

[Documentation](https://taka.js.org) · [Playground](https://taka.js.org/#playground) · [npm](https://www.npmjs.com/package/@coreify/taka) · [Report a bug](https://github.com/coreify/taka/issues)

</div>

```bash
npm install @coreify/taka
```

## Write it the way Bangladesh reads it

One amount, in English, in Bangla, short, or in words.

```ts
import { formatTaka, formatTakaCompact } from "@coreify/taka";

formatTaka(1250000);
// => "৳1,250,000"

formatTaka(1250000, { locale: "bn-BD" });
// => "৳১২,৫০,০০০"

formatTakaCompact(1250000);
// => "৳12.5L"

formatTakaCompact(1250000, { locale: "bn-BD", compactLabelStyle: "localized" });
// => "৳১২ লাখ ৫০ হাজার"
```

<img src="https://taka.js.org/images/hero-light.png" alt="The Taka website shows 1250000 on a cash memo as ৳১২,৫০,০০০, ৳1,250,000, ৳12.5L and ৳১২ লাখ ৫০ হাজার" width="800">

## Read what people type

`parseTaka` turns an amount in English or Bangla into a number. If it cannot be sure, you get `null` instead of a wrong amount.

```ts
import { parseTaka } from "@coreify/taka";

parseTaka("BDT 1,250.50");
// => 1250.5

parseTaka("১,২৫০ টাকা");
// => 1250

parseTaka("(৳1,250)");
// => -1250

parseTaka("BDT 100 BDT 200");
// => null
```

## Drop it into React

Three small components. Each renders one span with a label for screen readers.

```tsx
import { TakaAmount, TakaSymbol, TakaText } from "@coreify/taka/react";

<TakaAmount value={1250} locale="bn-BD" />
<TakaText value={1250} />
<TakaSymbol />
```

They show ৳১,২৫০, 1,250 Taka and ৳. The components need React 18 or newer and work in the Next.js App Router. Without them, you do not need React.

## And the rest

| Function | Details |
| --- | --- |
| **`toPoisha`, `fromPoisha`** | Convert to whole poisha and back, so sums stay exact |
| **`isTakaString`** | Tells you whether a text is a Taka amount |
| **`normalizeTakaInput`** | Gives the digits of an amount without currency or commas |
| **`toBanglaDigits`, `toEnglishDigits`** | Change the digits in any text |
| **`getTakaSymbol`, `getTakaCode`, `getTakaName`** | Give ৳, BDT, and Taka or টাকা |
| **`TAKA_SYMBOL`, `TAKA_CODE`, `TAKA_NAME_EN`, `TAKA_NAME_BN`** | The same labels as constants |
| **`TAKA_POISHA_PER_TAKA`** | 100 |
| **`formatCoercedAmount`** | `formatTaka` for a value that is already a number |

Works in Node.js 18 or newer and in modern browsers, as ES modules or CommonJS, with types. It has no runtime dependencies and sends nothing anywhere.

## Settings

Options for `formatTaka`, and props for `TakaAmount` and `TakaText`:

| Option | Default | Purpose |
| --- | --- | --- |
| `locale` | `"en-BD"` | `"bn-BD"` uses Bangla digits and groups by lakh and crore |
| `currency`, `style` | `"symbol"` | Show `"symbol"`, `"code"` or `"name"`. `style` wins. In React, use `variant` |
| `decimals` | up to 2 | Exact number of decimal places, 0 to 20 |
| `trailingZeros` | `true` | With `decimals`, set `false` to drop ending zeros |
| `useGrouping` | `true` | Add commas |
| `currencyPosition` | `"before"` | `"before"` or `"after"`. Names go after |
| `space` | off for ৳ | Space between label and amount |
| `negativeStyle` | `"sign"` | `"accounting"` uses parentheses |
| `zeroFormat` | not set | Text to show when the amount is exactly 0 |
| `allowScientificNotation` | `false` | Accept strings such as `"1e3"` |
| `allowLooseCommaGrouping` | `false` | Accept unusual commas such as `"1,23,45"` |

`formatTakaCompact` takes the same options without `useGrouping`, and two more:

| Option | Default | Purpose |
| --- | --- | --- |
| `compactStyle` | `"south-asian"` | K, L and Cr. `"international"` uses K, M and B |
| `compactLabelStyle` | `"short"` | `"localized"` uses full words |

`parseTaka` and `isTakaString` take `allowScientificNotation`, `allowLooseCommaGrouping`, and `allowParentheses`, which is on and reads `(৳1,250)` as negative. Scientific notation also needs a currency marker, such as `৳1e3`.

## Good to know

- **A single dot is a decimal point.** `"1.250"` is 1.25. Repeated dots are groups, so `"1.234.567"` is 1234567.
- **Unclear numbers are refused.** `"0,125"`, `"10 20"` and `"1,23,45.50"` give `null` from `parseTaka` and a `TypeError` from `formatTaka`.
- **Hex always throws.** `parseTaka("0x10")` throws a `TypeError`, so use a try block for text from users.
- **Amounts that are too large are refused.** Anything that cannot keep its exact value gives `null` from `parseTaka` and a `RangeError` from `formatTaka`.
- **Short amounts are cut, not rounded.** 999,999 shows as ৳9.99L.
- **Half a poisha rounds up.** `toPoisha(1.005)` is 101, and `toPoisha(-1.005)` is -100.

## Links

[Documentation](https://taka.js.org) · [Report a bug](https://github.com/coreify/taka/issues) · [Contribute](https://github.com/coreify/taka/blob/main/CONTRIBUTING.md) · [MIT license](https://github.com/coreify/taka/blob/main/LICENSE)
