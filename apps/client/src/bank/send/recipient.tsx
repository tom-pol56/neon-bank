/*
 * Choose Recipient: search by name, phone or the card's last 4; Favorites with stars, Recents with the last amount, and
 * Contacts once the phone is linked. Signs that are no name or number say so; nobody found says so. The first time it
 * opens without a linked phone, a sheet offers to link one, once.
 */
import { useState, type ReactNode } from "react"
import { findPeople, formatMoney, partyName, PEOPLE, recentPeople, searchProblem, type Account, type Person } from "@neon/case"
import { Avatar } from "@neon/ui/components/avatar"
import { Button } from "@neon/ui/components/button"
import { Card, CardContent } from "@neon/ui/components/card"
import { EmptyState } from "@neon/ui/components/empty-state"
import { Field, FieldError, FieldLabel } from "@neon/ui/components/field"
import { SearchIcon, StarIcon } from "@neon/ui/components/icons"
import { Input } from "@neon/ui/components/input"
import { List, ListRow } from "@neon/ui/components/list-row"
import { RoundButton } from "@neon/ui/components/round-button"
import { Sheet } from "@neon/ui/components/sheet"
import { dayLabel, markOf } from "@/bank/words"
import { usePhoneScreen } from "@/phone"
import { Screen } from "@/screen"

/** The starred people, by id, and the press on a star. */
export type Favourites = { favourites: string[]; onFavourite: (id: string) => void }

export function Star({ person, favourites, onFavourite }: Favourites & { person: Person }) {
  const on = favourites.includes(person.id)
  return (
    <RoundButton variant="icon" label={`${on ? "Remove" : "Add"} ${partyName(person)} ${on ? "from" : "to"} favourites`} aria-pressed={on} onClick={() => onFavourite(person.id)} className="text-brand-strong">
      <StarIcon outline={!on} />
    </RoundButton>
  )
}

/**
 * What a recent person's row says: what was last sent and when, never money received, since a green «+$12,345.67» there
 * reads as «you got this». Someone who only paid the client shows how to reach them.
 */
function lastSent(account: Account, p: Person) {
  const sent = account.ledger.findLast((t) => t.kind === "sent" && t.status === "completed" && t.party.kind === "person" && t.party.id === p.id)
  if (sent) return `Last sent ${formatMoney(sent.amount)} · ${dayLabel(sent.at)}`
  return p.name ? p.phone : `Card ending ${p.cardEnd}`
}

export function ChooseRecipient({ title, verb, account, phone, offered, onOffered, onBack, onChoose, onLink, ...stars }: Favourites & {
  title: string
  /** What choosing does, for a screen reader: «Send to», «Request from». */
  verb: string
  account: Account
  /** The linked phone: with it the contacts show. */
  phone: string | null
  /** Whether linking was already offered. */
  offered: boolean
  onOffered: () => void
  onBack: () => void
  onChoose: (p: Person) => void
  onLink: () => void
}) {
  const container = usePhoneScreen()
  const [query, setQuery] = useState("")
  const [offering, setOffering] = useState(!offered && !phone)
  const problem = searchProblem(query)

  const recent = recentPeople(account).map((t) => t.party as Person)
  const starred = (p: Person) => stars.favourites.includes(p.id)
  const known = new Set(recent.map((p) => p.id))
  const match = (people: Person[]) => (problem ? [] : findPeople(query, people))
  const lists: { title: string; people: Person[]; detail: (p: Person) => ReactNode }[] = [
    { title: "Favorites", people: match(PEOPLE.filter(starred)), detail: (p) => p.phone },
    { title: "Recents", people: match(recent.filter((p) => !starred(p))), detail: (p) => lastSent(account, p) },
    { title: "Contacts on NEON BANK", people: phone ? match(PEOPLE.filter((p) => !starred(p) && !known.has(p.id))) : [], detail: (p) => p.phone },
  ]
  const nobody = query.trim() !== "" && !problem && lists.every((l) => l.people.length === 0)
  const close = () => {
    setOffering(false)
    onOffered()
  }

  return (
    <Screen onBack={onBack} barTitle={title}>
      <Field data-invalid={problem ? true : undefined}>
        <FieldLabel htmlFor="recipient" className="sr-only">Name, phone or card&apos;s last 4</FieldLabel>
        <Input
          id="recipient"
          type="search"
          icon={<SearchIcon />}
          placeholder="Name, phone or card's last 4"
          value={query}
          autoComplete="off"
          aria-invalid={problem ? true : undefined}
          onChange={(e) => setQuery(e.target.value)}
          onClear={() => setQuery("")}
        />
        {problem && <FieldError>{problem}</FieldError>}
      </Field>
      {lists.filter((l) => l.people.length > 0).map((list) => (
        <Card key={list.title} variant="glass" as="section" aria-label={list.title} className="gap-1">
          <CardContent className="flex flex-col gap-1">
            <h2 className="text-sm text-fg-secondary">{list.title}</h2>
            <List>
              {list.people.map((p) => (
                <ListRow
                  key={p.id}
                  lead={<Avatar {...markOf(p)} />}
                  title={partyName(p)}
                  titleLines={2}
                  detail={list.detail(p)}
                  onClick={() => onChoose(p)}
                  label={`${verb} ${partyName(p)}`}
                  action={<Star person={p} {...stars} />}
                />
              ))}
            </List>
          </CardContent>
        </Card>
      ))}
      {nobody && (
        <EmptyState tone="search" title="Nobody found">
          No NEON BANK customer has this name, phone number or card ending.{!phone && " Link your phone to see your contacts."}
        </EmptyState>
      )}
      {!phone && !query && <Button variant="action" onClick={onLink} className="self-start">Find Contacts on NEON BANK</Button>}
      <Sheet
        open={offering}
        onOpenChange={(open) => { if (!open) close() }}
        container={container}
        title="Find Friends Faster"
        description="Link your phone number to see which of your contacts already use NEON BANK."
        actions={
          <>
            <Button block onClick={() => { close(); onLink() }}>Link My Phone Number</Button>
            <Button block variant="secondary" onClick={close}>Skip for Now</Button>
          </>
        }
      />
    </Screen>
  )
}
