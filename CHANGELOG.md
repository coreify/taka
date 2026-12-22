# Changelog

## 1.1.0

### Amounts that change

Version 1.0.0 could read some amounts wrongly. Check these if you store or compare results.

- A single dot is now always a decimal point. `"৳0.500"` gives 0.5 instead of 500, and `"৳1.250"` gives 1.25 instead of 1250. Repeated dots are still groups.
- `parseTaka` returns `null` for unclear text it used to join into one number, such as `"৳10 20"`, `"BDT 100 BDT 200"`, `"৳0,125"` and `"৳1,23,45.50"`. `formatTaka` throws a `TypeError` for the same numbers.
- Amounts too large to keep their poisha are refused instead of rounded.
- `formatTakaCompact` no longer loses a hundredth. 115,000 shows as ৳1.15L instead of ৳1.14L.
- An amount that rounds to zero no longer shows a minus sign.
- An empty `zeroFormat` is respected.
- `parseTaka` returns `null` instead of throwing for values that are not text, and for text such as `"10x5"`.
- `formatCoercedAmount` throws for `NaN` and unsafe amounts.

### Faster

- Common amounts skip `Intl.NumberFormat`. The output is the same, and a test compares the two.
- `formatTaka` is about 4 times faster for numbers and 9 times faster for plain numeric text. `parseTaka` is about 2 times faster and `toPoisha` about 12 times. Amounts that need rounding run at about the same speed as before.

### React and types

- Components have `role="img"`, so screen readers use their label. Pass `role` to change it.
- Negative amounts in the accounting style are read out with a minus sign.
- `children` and `dangerouslySetInnerHTML` are no longer accepted by the component types.
- CommonJS projects get their own type files.

## 1.0.0

First release.
