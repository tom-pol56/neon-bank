/*
 * Button — shadcn/ui (base-nova, Base UI) restyled with @neon/tokens component tokens.
 * Our changes to the library file:
 *   - variants: primary (lavender), secondary (edge; pressed turns into the inverse fill, as in the mockups),
 *     destructive, ghost, link — action, the mockups' lime text action without underline;
 *     tonal, the mockups' grey pill «View all» on Home — its own fill, a step off the tag's,
 *     and the action's lavender text, so it does not read as a tag;
 *   - size from the block's density (`data-density`), not fixed heights — the pill radius and
 *     the 2 px edge come from tokens;
 *   - hover and pressed are washes; disabled is one grey fill, never opacity; focus uses the shared ring;
 *   - `loading`: disabled while a request runs, spinner as the last child, label unchanged (docs/rules.md, section 6);
 *   - the fill runs under the transparent edge (bg-clip-border): clipped to the padding, a 48 px button looked 44;
 *   - text: semibold, 16 px in the touch density (L) and 14 px in S and M (`--nb-button-text`).
 */
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Spinner } from "./spinner"

const variants = cva(
  [
    "group/button inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap select-none",
    "rounded-(--nb-button-radius) border-(length:--nb-button-border-width) border-transparent bg-clip-border bg-origin-border",
    "text-(length:--nb-button-text) leading-(--nb-button-leading) font-semibold outline-none transition-[background-color,border-color,color]",
    "focus-visible:focus-ring",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    // Disabled: one grey, no opacity, no wash.
    "disabled:pointer-events-none disabled:border-transparent disabled:bg-(--nb-button-disabled-bg) disabled:bg-none disabled:text-(color:--nb-button-disabled-fg)",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-(--nb-button-primary-bg) text-(color:--nb-button-primary-fg) hover:wash-fill-hover active:wash-fill-pressed",
        secondary: [
          "border-(color:--nb-button-secondary-border) bg-(--nb-button-secondary-bg) text-(color:--nb-button-secondary-fg) hover:wash-hover",
          "active:border-(color:--nb-button-secondary-bg-pressed) active:bg-(--nb-button-secondary-bg-pressed) active:bg-none active:text-(color:--nb-button-secondary-fg-pressed)",
        ],
        destructive:
          "bg-(--nb-button-destructive-bg) text-(color:--nb-button-destructive-fg) hover:wash-fill-hover active:wash-fill-pressed",
        ghost: "bg-transparent text-fg-primary hover:wash-hover active:wash-pressed",
        tonal: "bg-(--nb-button-tonal-bg) text-(color:--nb-button-tonal-fg) hover:wash-hover active:wash-pressed",
        link: "h-auto! bg-transparent px-0! text-(color:--nb-link-fg) underline underline-offset-4 hover:no-underline active:text-fg-primary",
        action:
          "h-auto! bg-transparent px-0! text-(color:--nb-link-fg) underline-offset-4 hover:underline active:text-fg-primary",
      },
      size: {
        default: "h-(--nb-button-height) px-(--nb-button-padding-x)",
        icon: "size-(--nb-button-height) px-0",
      },
      block: {
        true: "w-full",
        false: "",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
      block: false,
    },
  }
)

/** The button's classes for a link. Merged: plain, the base's transparent border would win over the variant's own. */
const buttonVariants = (props?: Parameters<typeof variants>[0]) => cn(variants(props))

type ButtonProps = ButtonPrimitive.Props &
  VariantProps<typeof variants> & {
    /** A request is running: the button is disabled and shows a spinner after its label. */
    loading?: boolean
  }

function Button({
  className,
  variant,
  size,
  block,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <ButtonPrimitive
      data-slot="button"
      data-variant={variant ?? "primary"}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(variants({ variant, size, block }), className)}
      {...props}
    >
      {children}
      {loading && <Spinner className="text-current" />}
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }
export type { ButtonProps }
