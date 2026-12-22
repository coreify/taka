import type { ComponentPropsWithoutRef } from "react";
import type {
  TakaCurrencyDisplay,
  TakaFormatOptions,
  TakaNumericInput
} from "./index";

export type TakaVariantOptions = Omit<TakaFormatOptions, "style"> & {
  variant?: TakaCurrencyDisplay;
};

export type TakaReactSpanProps = Omit<
  ComponentPropsWithoutRef<"span">,
  "children" | "dangerouslySetInnerHTML"
>;

export interface TakaSymbolProps extends TakaReactSpanProps {
  srLabel?: string;
}

export interface TakaAmountProps
  extends TakaReactSpanProps, TakaVariantOptions {
  value: TakaNumericInput;
  srLabel?: string;
}

export interface TakaTextProps extends TakaReactSpanProps, TakaVariantOptions {
  value: TakaNumericInput;
  srLabel?: string;
}
