/*
 * Profile, a tab: who the client is, the state of the verification, the account's details for a bank transfer, the
 * linked phone, the limits, and Log Out. Shown before verification too, so a client who waits can still log out.
 * The picture: initials until the client chooses one of a few generated faces in a sheet; Change Photo and Remove Photo
 * after. The way in is the picture itself with a camera badge, as in most apps: a button would cover the name and e-mail.
 */
import { useState } from "react"
import { formatMoney, sentOn, type Account, type Application } from "@neon/case"
import { Avatar, AvatarButton } from "@neon/ui/components/avatar"
import { Badge } from "@neon/ui/components/badge"
import { Button } from "@neon/ui/components/button"
import { Card, CardContent, CardTitle } from "@neon/ui/components/card"
import { DetailList } from "@neon/ui/components/detail-list"
import { Sheet } from "@neon/ui/components/sheet"
import { AccountDetails } from "@/bank/account-details"
import { StatusCard } from "@/bank/home"
import { dayInSentence } from "@/bank/words"
import { usePhoneScreen } from "@/phone"
import { Screen } from "@/screen"

/** The faces to choose from: six, the same for the same client. */
const facesFor = (email: string) => Array.from({ length: 6 }, (_, i) => `${email || "client"}#${i + 1}`)

export function Profile({ name, email, phone, account, application, photo, onPhoto, onContinue, onSendAgain, onAppeal, onLinkPhone, onLogOut }: {
  name: string
  email: string
  phone: string | null
  account: Account
  application: Application | null
  onContinue: () => void
  onSendAgain: () => void
  /** A rejected application: ask the bank to look again. */
  onAppeal?: () => void
  onLinkPhone: () => void
  onLogOut: () => void
  /** The chosen picture's seed, or none. */
  photo: string | null
  onPhoto: (seed: string | null) => void
}) {
  const [choosing, setChoosing] = useState(false)
  const container = usePhoneScreen()
  const open = account.status === "open"
  const verifiedAt = application?.history.findLast((e) => e.type === "verify")?.at
  const now = new Date().toISOString()
  return (
    <Screen tight lead={<h1 tabIndex={-1} className="text-2xl font-normal outline-none">Profile</h1>}>
      <Card variant="glass" as="section" aria-label="You">
        <CardContent className="flex items-center gap-3">
          <AvatarButton size="lg" label={photo ? "Change Photo" : "Add Photo"} onClick={() => setChoosing(true)} seed={photo ?? undefined} initials={name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "•"} />
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-base font-semibold">{name || "Your name comes with verification"}</span>
            <span className="truncate text-sm text-fg-secondary">{email || "—"}</span>
          </div>
        </CardContent>
      </Card>

      {open ? (
        <Card variant="glass" as="section" aria-labelledby="verification-title">
          <CardContent className="flex items-center justify-between gap-2">
            <CardTitle as="h2" id="verification-title">Identity</CardTitle>
            <Badge variant="success">Verified</Badge>
          </CardContent>
          {verifiedAt && <CardContent className="text-sm text-fg-secondary">Verified {dayInSentence(verifiedAt)}.</CardContent>}
        </Card>
      ) : (
        <StatusCard application={application} onContinue={onContinue} onSendAgain={onSendAgain} onAppeal={onAppeal} />
      )}

      <Card variant="glass" as="section" aria-labelledby="details-title">
        <CardContent><CardTitle as="h2" id="details-title">Account details</CardTitle></CardContent>
        <CardContent>
          {open ? <AccountDetails accountId={account.id} holder={name} /> : <p className="text-sm text-fg-secondary">Your account number comes with verification.</p>}
        </CardContent>
      </Card>

      <Card variant="glass" as="section" aria-labelledby="phone-title">
        <CardContent className="flex items-center justify-between gap-2">
          <CardTitle as="h2" id="phone-title">Phone</CardTitle>
        </CardContent>
        {/* The number as a value, as the account's numbers above; the sentence under it says what it is for. */}
        <CardContent className="flex flex-col gap-1">
          {phone && <span className="text-base tabular-nums">{phone}</span>}
          <span className="text-sm text-fg-secondary">{phone ? "Your contacts on NEON BANK show when you send or request money." : "Not linked. Link it to see which of your contacts use NEON BANK."}</span>
        </CardContent>
        {/* Primary while nothing is linked, secondary once it is; both the same three screens as inside Send. */}
        {open && (
          <CardContent>
            {phone ? <Button block variant="secondary" onClick={onLinkPhone}>Change Phone</Button> : <Button block onClick={onLinkPhone}>Link Phone</Button>}
          </CardContent>
        )}
      </Card>

      {open && (
        <Card variant="glass" as="section" aria-labelledby="limits-title">
          <CardContent><CardTitle as="h2" id="limits-title">Limits</CardTitle></CardContent>
          <CardContent>
            <DetailList
              items={[
                // One figure a row: «Each day $10,000.00, $7,083.12 left today» read as one muddle.
                ["Per transfer", formatMoney(account.limits.perTransfer)],
                ["Per day", formatMoney(account.limits.perDay)],
                ["Left to send today", formatMoney(Math.max(0, account.limits.perDay - sentOn(account, now)))],
                ["Card, per month", account.card ? formatMoney(account.card.monthlyLimit) : "—"],
              ]}
            />
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col gap-2 pt-2">
        <Button block variant="secondary" onClick={onLogOut}>Log Out</Button>
        <p className="text-center text-sm text-fg-secondary">This prototype keeps nothing: logging out starts it again.</p>
      </div>
      <Sheet
        open={choosing}
        onOpenChange={setChoosing}
        container={container}
        title="Choose a Photo"
        description="A picture for your profile. Your contacts see it when you send or request money."
        actions={
          <>
            {photo && <Button block variant="secondary" onClick={() => { onPhoto(null); setChoosing(false) }}>Remove Photo</Button>}
            <Button block variant="secondary" onClick={() => setChoosing(false)}>Cancel</Button>
          </>
        }
      >
        <div role="group" aria-label="Faces" className="grid grid-cols-3 justify-items-center gap-4 py-2">
          {facesFor(email).map((seed, i) => (
            <Button
              key={seed}
              variant="ghost"
              size="icon"
              aria-label={`Face ${i + 1}`}
              aria-pressed={photo === seed}
              className="size-16 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-brand-strong"
              onClick={() => { onPhoto(seed); setChoosing(false) }}
            >
              <Avatar size="lg" seed={seed} />
            </Button>
          ))}
        </div>
      </Sheet>
    </Screen>
  )
}
