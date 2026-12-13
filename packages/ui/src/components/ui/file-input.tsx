/*
 * FileInput — attach one file, as the mockups' «Utility bill» row: a field with the name on the
 * left and a plus at the end; once a file is attached the field shows its name with a lime edge and a cross removes
 * it. Ours, not a shadcn file. The real <input type="file"> stays in the page (visually hidden), so the keyboard and
 * screen readers reach it; the field is its label. Type and size are checked here, so the error is immediate.
 */
import { useId, useRef } from "react"
import { cn } from "cn"
import { CloseIcon, PlusIcon } from "./icons"

type FileInputProps = {
  id?: string
  label: string
  file: File | null
  onFileChange: (file: File | null) => void
  /** e.g. ".pdf,.jpg,.jpeg,.png" */
  accept: string
  /** Largest size in megabytes. */
  maxMb: number
  onError: (message: string) => void
  invalid?: boolean
  "aria-describedby"?: string
}

function FileInput({ id, label, file, onFileChange, accept, maxMb, onError, invalid, ...aria }: FileInputProps) {
  const generated = useId()
  const inputId = id ?? generated
  const ref = useRef<HTMLInputElement>(null)
  const kinds = accept.split(",").map((k) => k.trim().toLowerCase())

  function pick(f: File | undefined) {
    if (!f) return
    const ext = "." + (f.name.split(".").pop() ?? "").toLowerCase()
    if (!kinds.includes(ext)) return onError(`Attach a ${kinds.map((k) => k.slice(1).toUpperCase()).join(", ").replace(/, ([^,]*)$/, " or $1")} file`)
    if (f.size > maxMb * 1024 * 1024) return onError(`The file is larger than ${maxMb} MB`)
    onFileChange(f)
  }

  return (
    <div
      data-slot="input"
      data-valid={(file && !invalid) || undefined}
      className={cn(
        "relative flex h-(--nb-field-height) w-full min-w-0 items-center gap-2 px-(--nb-field-padding-x)",
        "rounded-(--nb-field-radius) border-(length:--nb-field-border-width) bg-(--nb-field-bg) transition-colors"
      )}
    >
      <input
        ref={ref}
        id={inputId}
        type="file"
        accept={accept}
        aria-invalid={invalid || undefined}
        aria-describedby={aria["aria-describedby"]}
        aria-label={file ? `${label}: ${file.name}` : label}
        className="peer sr-only"
        onChange={(e) => { pick(e.target.files?.[0]); e.target.value = "" }}
      />
      <label
        htmlFor={inputId}
        className={cn(
          "flex h-full min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 text-(length:--nb-field-text)",
          file ? "text-(color:--nb-field-fg)" : "text-(color:--nb-field-placeholder)"
        )}
      >
        <span className="truncate">{file ? file.name : label}</span>
        {!file && <PlusIcon aria-hidden className="size-6 shrink-0 text-fg-primary" />}
      </label>
      {file && (
        <button
          type="button"
          aria-label={`Remove ${file.name}`}
          onClick={() => { onFileChange(null); ref.current?.focus() }}
          className="flex size-6 shrink-0 items-center justify-center rounded-full text-fg-secondary outline-none hover:wash-hover active:wash-pressed focus-visible:focus-ring"
        >
          <CloseIcon className="size-6" />
        </button>
      )}
    </div>
  )
}

export { FileInput }
export type { FileInputProps }
