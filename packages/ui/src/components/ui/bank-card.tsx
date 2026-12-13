/*
 * BankCard — ours, not a shadcn file: the mockups' white card on Home, 342 × 176 at 390,
 * 24 px inside, the radius of every block (the mockups draw 8). The issuer at the top left, the chip at the right, two pale shapes behind; the number,
 * «Balance», the balance and the expiry. The card network's logo of the mockups (VISA) is a real brand: the bank's
 * name stands there instead.
 * The number is masked to its last four; a card not yet issued shows four groups of dots and says so.
 * With `details` (the Card tab, as bank apps do, with no separate block of details): the full
 * number in a frame with a copy icon (a 44 px target; a check for two seconds), the expiry, and a CVV button that
 * shows the code until pressed again or the screen hides it. The eye hides amounts, never the number.
 * Frozen: the face turns grey with a snowflake and the word, never only a colour (rules 3).
 */
import { useEffect, useState, type ReactNode } from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cn } from "cn"
import { CheckIcon, CopyIcon, EyeClosedIcon, EyeIcon, SnowflakeIcon } from "./icons"
import { Spinner } from "./spinner"

const groups = (digits: string) => digits.replace(/(\d{4})(?=\d)/g, "$1 ")

function BankCard({ number, details, balance, expires, frozen = false, note, onOpen, balanceHidden = false, onToggleBalance, className }: {
  /** 16 digits, or null when the card is not issued yet. */
  number: string | null
  /** The Card tab: the number in full with Copy, the expiry and the CVV on the card. `cvv` is null while hidden. */
  details?: { cvv: string | null; onToggleCvv: () => void; cvvLoading?: boolean }
  /** The balance as the screen formats it. */
  balance: string
  expires?: string
  frozen?: boolean
  /** A line in place of the expiry, e.g. why there is no card yet. */
  note?: ReactNode
  /** The whole card opens the card's screen (Home): one button stretched over it, not a nested one. */
  onOpen?: () => void
  /** The balance as dots, with an eye beside «Balance» that shows or hides it (Revolut, N26). */
  balanceHidden?: boolean
  onToggleBalance?: () => void
  className?: string
}) {
  const masked = number ? `•••• •••• •••• ${number.slice(-4)}` : "•••• •••• •••• ••••"
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(t)
  }, [copied])
  const full = details && number
  return (
    <section
      data-slot="bank-card"
      data-frozen={frozen || undefined}
      aria-label={`NEON BANK card${number ? ` ending ${number.slice(-4)}` : ", not issued yet"}${frozen ? ", frozen" : ""}`}
      className={cn(
        "relative isolate flex flex-col gap-1 overflow-hidden rounded-block p-6 text-card-face-fg",
        frozen ? "bg-card-face-frozen" : "bg-card-face-bg",
        // With onOpen the card is one button: the text lets clicks through to it, the eye keeps its own.
        onOpen && "[&_*]:pointer-events-none",
        className
      )}
    >
      {/* The mockups' two pale shapes, decorative; the grey face of a frozen card hides them. */}
      <svg aria-hidden viewBox="0 0 342 176" preserveAspectRatio="xMaxYMin slice" className={cn("absolute inset-0 -z-10 size-full", frozen && "hidden")}>
        <path d="M168 -10h74v52a37 37 0 0 1-37 37h0a37 37 0 0 1-37-37Z" className="fill-card-face-shape-a" />
        <path d="M244 32a24 24 0 0 1 24-24h0a24 24 0 0 1 24 24v32h-48Z" className="fill-card-face-shape-b" />
      </svg>
      <div className="flex items-start justify-between">
        <span className="text-lg leading-7 font-semibold">NEON BANK</span>
        {frozen ? (
          <span className="flex items-center gap-1 text-sm font-semibold"><SnowflakeIcon className="size-5" />Frozen</span>
        ) : (
          <svg aria-hidden viewBox="0 0 36 28" className="h-7 w-9">
            <rect width="36" height="28" rx="6" className="fill-card-face-chip" />
            <path d="M0 10h10M0 18h10M26 10h10M26 18h10M10 4v20M26 4v20M10 14h16" strokeWidth="1.5" className="stroke-card-face-chip-line" fill="none" />
          </svg>
        )}
      </div>
      {full ? (
        // The number in its frame, the copy icon at its end; copy gives the bare digits.
        <div className="mt-3 -mx-3 flex items-center justify-between gap-2 rounded-control bg-card-face-chip pl-3">
          <p className="text-xl leading-7 font-semibold tracking-wide tabular-nums">{groups(number)}</p>
          <ButtonPrimitive
            aria-label={copied ? "Card number copied" : "Copy card number"}
            onClick={() => { void navigator.clipboard?.writeText(number).catch(() => {}); setCopied(true) }}
            className="flex size-11 shrink-0 items-center justify-center rounded-control outline-none hover:wash-hover active:wash-pressed focus-visible:focus-ring [&_svg]:size-5"
          >
            {copied ? <CheckIcon /> : <CopyIcon />}
          </ButtonPrimitive>
        </div>
      ) : (
        <p className="mt-3 text-xl leading-7 font-semibold tracking-wide tabular-nums">
          <span aria-label={number ? `Ending ${number.slice(-4)}` : "No card yet"}>{masked}</span>
        </p>
      )}
      {full && (
        // The card's data together under the number: the expiry, and CVV at the right; the balance under them.
        <div className="mt-1 mb-2 flex items-center justify-between gap-2">
          <p className="text-sm whitespace-nowrap text-card-face-muted tabular-nums">{expires && <><span aria-hidden>EX </span><span className="sr-only">Expires </span>{expires}</>}</p>
          {/* A 44 px target round a 32 px pill in the card's chip grey, as the eye. */}
          <ButtonPrimitive
            aria-label={details.cvv ? `CVV ${details.cvv}, Hide CVV` : "Show CVV"}
            aria-pressed={Boolean(details.cvv)}
            disabled={details.cvvLoading}
            onClick={details.onToggleCvv}
            className="group/cvv relative -mr-1 flex h-11 items-center rounded-full px-1 outline-none focus-visible:focus-ring"
          >
            <span className="flex h-8 min-w-20 items-center justify-center gap-1.5 rounded-full bg-card-face-chip px-3 text-sm font-semibold text-card-face-fg tabular-nums group-hover/cvv:wash-hover group-active/cvv:wash-pressed">
              CVV {details.cvvLoading ? <Spinner className="text-card-face-fg" /> : <span>{details.cvv ?? "•••"}</span>}
            </span>
          </ButtonPrimitive>
        </div>
      )}
      {onOpen && (
        <ButtonPrimitive aria-label="Open your card" onClick={onOpen} className="pointer-events-auto! absolute inset-0 z-0 rounded-block outline-none hover:wash-hover active:wash-pressed focus-visible:focus-ring" />
      )}
      <div className="mt-1 flex items-center gap-1">
        <p className="text-sm text-card-face-muted">Balance</p>
        {onToggleBalance && (
          // Above the card's own button, so the eye is its own target.
          // A 44 px target round a 32 px chip in the card's ink (the pale 20 px eye was missed, and it hides
          // every amount in the app, not only this one). The negative margins keep the row's height.
          <ButtonPrimitive
            aria-label={balanceHidden ? "Show amounts" : "Hide amounts"}
            aria-pressed={balanceHidden}
            onClick={onToggleBalance}
            className="group/eye pointer-events-auto! relative z-10 -my-3 -ml-1 flex size-11 items-center justify-center rounded-full outline-none focus-visible:focus-ring"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-card-face-chip text-card-face-fg group-hover/eye:wash-hover group-active/eye:wash-pressed [&_svg]:size-5">
              {balanceHidden ? <EyeClosedIcon /> : <EyeIcon />}
            </span>
          </ButtonPrimitive>
        )}
      </div>
      <div className="flex items-end justify-between gap-4">
        <p className="text-2xl leading-8 tabular-nums">{balanceHidden ? <span aria-label="Balance hidden">••••••</span> : balance}</p>
        {!full && (
          <p className="text-sm text-card-face-muted tabular-nums">{note ?? (expires ? `EX ${expires}` : "")}</p>
        )}
      </div>
    </section>
  )
}

export { BankCard }
