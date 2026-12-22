import type { ForwardedRef, ReactElement } from "react";
import { createElement, forwardRef } from "react";
import { TAKA_SYMBOL } from "../core/constants";
import { formatCoercedAmount } from "../core/format";
import { coerceFiniteAmount } from "../core/shared";
import type { TakaCurrencyDisplay, TakaFormatOptions } from "../types";
import type {
  TakaAmountProps,
  TakaSymbolProps,
  TakaTextProps
} from "../types/react";

export type {
  TakaAmountProps,
  TakaSymbolProps,
  TakaTextProps
} from "../types/react";

export const TakaSymbol = forwardRef<HTMLSpanElement, TakaSymbolProps>(
  function TakaSymbol(
    { "aria-label": ariaLabelProp, srLabel, role = "img", ...props },
    ref
  ): ReactElement {
    return createElement(
      "span",
      {
        ...props,
        ref,
        role,
        "aria-label": srLabel ?? ariaLabelProp ?? "Bangladeshi Taka"
      },
      TAKA_SYMBOL
    );
  }
);

TakaSymbol.displayName = "TakaSymbol";

export const TakaAmount = forwardRef<HTMLSpanElement, TakaAmountProps>(
  function TakaAmount(props, ref): ReactElement {
    return renderAmount(props, ref, "symbol");
  }
);

TakaAmount.displayName = "TakaAmount";

export const TakaText = forwardRef<HTMLSpanElement, TakaTextProps>(
  function TakaText(props, ref): ReactElement {
    return renderAmount(props, ref, "name");
  }
);

TakaText.displayName = "TakaText";

function renderAmount(
  {
    value,
    srLabel,
    variant,
    currency,
    locale,
    decimals,
    trailingZeros,
    useGrouping,
    currencyPosition,
    space,
    negativeStyle,
    zeroFormat,
    allowScientificNotation,
    allowLooseCommaGrouping,
    role = "img",
    "aria-label": ariaLabelProp,
    ...props
  }: TakaAmountProps | TakaTextProps,
  ref: ForwardedRef<HTMLSpanElement>,
  defaultVariant: TakaCurrencyDisplay
): ReactElement {
  const formatOptions = {
    locale,
    style: variant ?? currency ?? defaultVariant,
    decimals,
    trailingZeros,
    useGrouping,
    currencyPosition,
    space,
    negativeStyle,
    zeroFormat,
    allowScientificNotation,
    allowLooseCommaGrouping
  } as TakaFormatOptions;
  const amount = coerceFiniteAmount(value, formatOptions);
  const ariaLabel =
    srLabel ??
    ariaLabelProp ??
    formatCoercedAmount(amount, {
      ...formatOptions,
      style: "name",
      currencyPosition: "after",
      space: true,
      negativeStyle: "sign"
    });

  return createElement(
    "span",
    { ...props, ref, role, "aria-label": ariaLabel },
    formatCoercedAmount(amount, formatOptions)
  );
}
