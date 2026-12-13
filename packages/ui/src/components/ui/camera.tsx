/*
 * Camera — the parts of the mockups' camera screens: the full-bleed view with its bar and instruction,
 * the frame that turns lime when the document or face is in it, the shutter, the preview of a shot. Layout and
 * controls only: what the «camera» shows is the screen's child. A camera is dark in both themes, as its picture is:
 * the lime frame would not show on a light ground.
 */
import type { ComponentProps, ReactNode, Ref } from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cn } from "cn"
import { ChevronDownIcon } from "./icons"
import { RoundButton } from "./round-button"

function CameraView({ ref, title, onBack, instruction, children, scene, footer, align = "center" }: {
  ref?: Ref<HTMLDivElement>
  title: string
  onBack: () => void
  instruction: string
  children?: ReactNode
  /** A picture under everything: the view then fills its nearest positioned parent, bars and edges included. */
  scene?: ReactNode
  footer: ReactNode
  /** center: a frame in the middle over a dimmed bottom bar; start: a tall frame under the instruction, no bar. */
  align?: "center" | "start"
}) {
  return (
    <div
      ref={ref}
      data-camera
      data-theme="dark"
      className={cn("flex flex-1 flex-col bg-surface-panel", scene ? "absolute inset-0 overflow-hidden" : "relative")}
    >
      {scene}
      <div className={cn("relative shrink-0 bg-(--nb-overlay)", scene && "pt-(--nb-camera-top)")}>
        <div className="flex h-12.5 items-center gap-2 px-(--nb-page-px)">
          <RoundButton variant="plain" label="Back" onClick={onBack}>
            <ChevronDownIcon className="rotate-90" />
          </RoundButton>
          <h1 tabIndex={-1} className="flex-1 text-center text-base font-semibold outline-none">{title}</h1>
          <span className="size-6" />
        </div>
      </div>
      <p className="relative px-8 py-8 text-center text-sm font-semibold">{instruction}</p>
      <div className={cn("relative flex flex-1 flex-col items-center px-(--nb-page-px)", align === "center" ? "justify-center gap-4 pb-8" : "gap-8", scene && "pointer-events-none")}>
        {children}
      </div>
      <div className={cn("relative shrink-0", align === "center" && "bg-(--nb-overlay)", scene && "pb-(--nb-camera-bottom)")}>
        <div className={cn("flex flex-col gap-4 px-(--nb-page-px) pt-4 pb-6", align === "center" && "items-center")}>{footer}</div>
      </div>
    </div>
  )
}

function CameraFrame({ shape, found, children }: { shape: "document" | "face"; found: boolean; children: ReactNode }) {
  return (
    <div
      data-slot="camera-frame"
      data-found={found || undefined}
      className={cn(
        "ring-4 ring-line-input transition-colors data-found:ring-(--nb-step-done)",
        shape === "document" ? "w-full rounded-(--nb-radius-block) p-2" : "flex h-95 w-70 shrink-0 items-end justify-center overflow-hidden rounded-full"
      )}
    >
      {children}
    </div>
  )
}

function ShutterButton({ className, ...props }: Omit<ButtonPrimitive.Props, "className"> & { className?: string }) {
  return (
    <ButtonPrimitive
      data-slot="shutter-button"
      aria-label="Take photo"
      className={cn(
        "flex size-17.5 items-center justify-center rounded-full ring-4 ring-fg-primary outline-none hover:wash-hover active:wash-pressed focus-visible:focus-ring",
        "disabled:bg-none disabled:ring-fg-disabled",
        className
      )}
      {...props}
    />
  )
}

function PhotoPreview(props: ComponentProps<"div">) {
  return <div data-slot="photo-preview" className="rounded-(--nb-radius-block) bg-surface-panel p-2" {...props} />
}

export { CameraFrame, CameraView, PhotoPreview, ShutterButton }
