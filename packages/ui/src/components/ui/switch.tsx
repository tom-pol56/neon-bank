/*
 * Switch — Base UI Switch, as the mockups' `toggle`: a pill with a white thumb, 52 × 32 in L and
 * smaller in M and S (`switch-*`); the track is lime when on (olive in light) and the control edge colour when off.
 * Ours, not a shadcn file. Hover and pressed are washes; disabled is one grey, never opacity; the shared focus ring.
 */
import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import { cn } from "cn"

function Switch({ className, ...props }: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "relative inline-flex h-(--nb-switch-h) w-(--nb-switch-w) shrink-0 items-center rounded-full bg-(--nb-switch-track) p-0.5 outline-none transition-colors after:absolute after:-inset-1.5",
        "hover:wash-fill-hover active:wash-fill-pressed data-disabled:bg-none",
        "data-checked:bg-(--nb-switch-track-on) focus-visible:focus-ring",
        "data-disabled:cursor-not-allowed data-disabled:bg-(--nb-button-disabled-bg)",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="block size-(--nb-switch-knob) rounded-full bg-(--nb-switch-thumb) shadow-card transition-[translate]"
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
