/*
 * The three checks of an application, one card each: its pictures, then its data with the decision under it in one
 * column. From 768 the pictures stand at the left of the data. Every picture opens large in the Viewer and pages
 * within its card. A finding about a row is marked in that row; one about the whole part stands at the top.
 */
import { useState, type ReactNode } from "react"
import { countryName, docTitle, formatDay, FUNDS, optionLabel, PARTS, type Part } from "@neon/case"
import { Badge } from "@neon/ui/components/badge"
import { Card, CardContent, CardTitle } from "@neon/ui/components/card"
import { ComparisonList, type Comparison } from "@neon/ui/components/comparison-list"
import { Thumbnail } from "@neon/ui/components/thumbnail"
import { Viewer, type ViewerItem } from "@neon/ui/components/viewer"
import { useCase } from "./case.tsx"
import { addressRows, personalRows, receivedAt, type Finding } from "./checks.ts"
import { DocumentPhoto, facePictures, MOVE_SHORT, ProofPhoto } from "./evidence.tsx"
import { FindingList } from "./panel.tsx"
import { askedParts, type Answers } from "./review.ts"
import { formatMoment, verdict } from "./view.ts"

/** What every card gets: the answers so far, and the decision to show under its data while the case is open. */
type CardProps = { answers: Answers; decision: ReactNode }

/* The card's areas. One column: title, pictures, data, decision. From 768 the pictures take a fixed column at the left.
   Every width here is the screen's own (`@container/case`), not the window's: in the demo the back-office is a
   window about 1024 wide inside a 1440 page, and the page's breakpoints put two squeezed columns in it. */
const CARD = [
  "grid min-w-0 grid-cols-1 gap-x-5 gap-y-3 px-(--card-spacing) [grid-template-areas:'head'_'media'_'text'_'act']",
  "@min-[48rem]/case:grid-cols-[14.5rem_minmax(0,1fr)] @min-[48rem]/case:grid-rows-[auto_1fr_auto] @min-[48rem]/case:[grid-template-areas:'head_text'_'media_text'_'media_act']",
  "@min-[80rem]/case:grid-cols-[12.5rem_minmax(0,1fr)] @min-[87.5rem]/case:grid-cols-[14.5rem_minmax(0,1fr)]",
].join(" ")

function PartCard({ part, answers, media, children, decision }: CardProps & { part: Part; media: ReactNode; children: ReactNode }) {
  const { application, found } = useCase()
  const { label, blocks } = PARTS.find((p) => p.value === part)!
  const own = found.filter((f) => blocks.includes(f.block))
  const said = own.filter((f) => !f.field)
  const answer = answers[part]
  const asked = askedParts(application).includes(part)
  const again = blocks.some((b) => receivedAt(application, b) !== application.sentAt)
  const result = verdict(own)
  const open = application.status === "in-review"
  return (
    <Card as="section" aria-label={label} data-part-card={part} className={CARD}>
      <CardContent className="flex min-w-0 flex-wrap items-start justify-between gap-2 px-0 [grid-area:head]">
        {/* Takes the focus after a decision from this card closed the case: its badge says what happened. */}
        <CardTitle as="h2" tabIndex={-1} className="outline-none focus-visible:focus-ring">{label}</CardTitle>
        <span className="flex flex-wrap gap-2 empty:hidden">
          {!open && answer.confirmed && <Badge variant={answer.choice === "approve" ? "success" : "error"}>{answer.choice === "approve" ? "Approved" : "Not approved"}</Badge>}
          {answer.earlier && <Badge variant="success">Approved by {answer.earlier.by.name}</Badge>}
          {asked && <Badge variant="warning">Asked again</Badge>}
          {again && <Badge variant="info">Sent again</Badge>}
          {own.length > 0 && <Badge variant={result.tone}>{result.label}</Badge>}
        </span>
      </CardContent>
      <div className="min-w-0 [grid-area:media]">{media}</div>
      <CardContent className="flex min-w-0 flex-col gap-3 px-0 [grid-area:text]">
        {/* At the top, so it is not approved unseen; a finding about a row is marked in that row. */}
        {said.length > 0 && <FindingList list={said} />}
        {children}
      </CardContent>
      {open && <div className="min-w-0 [grid-area:act]">{decision}</div>}
    </Card>
  )
}

/** A card's pictures and its own viewer: `layout` places the thumbnails, each opening the viewer at its place. */
function Gallery({ items, layout }: { items: ViewerItem[]; layout: (thumb: (index: number, className?: string) => ReactNode) => ReactNode }) {
  const [shown, setShown] = useState<number | null>(null)
  const thumb = (index: number, className?: string) => (
    <Thumbnail key={items[index]!.label} label={items[index]!.label} onOpen={() => setShown(index)} className={className}>
      {items[index]!.picture}
    </Thumbnail>
  )
  return (
    <>
      {layout(thumb)}
      <Viewer items={items} index={shown} onIndexChange={setShown} />
    </>
  )
}

const plain = (label: string, value: string): Comparison => ({ label, value, reference: value, differs: false })

/** Each row gets the marks of the part's findings about it: red for a problem, amber for one to look into. */
function marked(part: Part, found: Finding[], items: Comparison[]): Comparison[] {
  const { blocks } = PARTS.find((p) => p.value === part)!
  return items.map((item) => {
    const marks = found
      .filter((f) => f.field === item.label && f.mark && blocks.includes(f.block))
      .map((f) => ({ text: f.mark!, tone: f.level === "problem" ? ("error" as const) : ("warning" as const) }))
    return marks.length ? { ...item, marks } : item
  })
}

/** The document, the person and the background: typed against what the document says. */
export function PersonalCard({ answers, decision }: CardProps) {
  const { application: a, found, now } = useCase()
  const sides = a.document.photos.map(({ side }) => ({
    label: `${side === "front" ? "Front" : "Back"} of the document`,
    picture: <DocumentPhoto application={a} side={side} />,
  }))
  return (
    <PartCard
      part="personal"
      answers={answers}
      decision={decision}
      media={
        <Gallery
          items={sides}
          layout={(thumb) => (
            <div className="flex gap-2 @min-[48rem]/case:flex-col">{sides.map((_, i) => thumb(i, "w-[calc(50%-var(--spacing))] @min-[48rem]/case:w-full"))}</div>
          )}
        />
      }
    >
      {/* One list, so every row has the same label column and a line under it. */}
      <ComparisonList
        collapseSame
        sources={["Typed", "Document"]}
        items={marked("personal", found, [
          plain("Document", `${docTitle(a.document.type)}, ${countryName(a.document.country)}`),
          plain("Number", a.document.number),
          plain("Expires", formatDay(a.document.expires)),
          ...personalRows(a, now.slice(0, 10)),
          plain("Residence", countryName(a.background.residence)),
          plain("Citizenship", countryName(a.background.citizenship)),
          plain("Source of funds", optionLabel(FUNDS, a.background.funds)),
          plain("Politically exposed", a.background.pep ? "Yes" : "No"),
        ])}
      />
    </PartCard>
  )
}

/** The face on the document against the face at the check, and the four moves that show a live person. */
export function FaceCard({ answers, decision }: CardProps) {
  const { application: a } = useCase()
  const faces = facePictures(a)
  return (
    <PartCard
      part="face"
      answers={answers}
      decision={decision}
      media={
        <Gallery
          items={faces}
          layout={(thumb) => (
            <div className="flex w-full max-w-60 flex-col gap-2">
              {/* The two to compare, large; the four moves under them, small: they show a live person, not who it is. */}
              <div className="grid grid-cols-2 gap-2">
                {[0, 1].map((i) => (
                  <figure key={i} className="flex min-w-0 flex-col gap-1">
                    {thumb(i)}
                    <figcaption className="text-xs text-fg-secondary">{i === 0 ? "On the document" : "At the face check"}</figcaption>
                  </figure>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-1">
                {faces.slice(2).map((frame, k) => (
                  <figure key={frame.label} className="flex min-w-0 flex-col gap-1">
                    {thumb(k + 2)}
                    <figcaption className="truncate text-xs text-fg-secondary">{frame.move ? MOVE_SHORT[frame.move] : ""}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          )}
        />
      }
    >
      <ComparisonList
        collapseSame
        sources={["", ""]}
        items={[plain("Biometric consent", formatMoment(a.face.consentAt)), plain("Face check done", formatMoment(a.face.checkedAt))]}
      />
    </PartCard>
  )
}

/** The address as typed against the proof: the name on it and when it was issued. */
export function AddressCard({ answers, decision }: CardProps) {
  const { application: a, found } = useCase()
  const bill = [{ label: "Proof of address", picture: <ProofPhoto application={a} /> }]
  return (
    <PartCard
      part="address"
      answers={answers}
      decision={decision}
      media={<Gallery items={bill} layout={(thumb) => thumb(0, "w-44 @min-[48rem]/case:w-full")} />}
    >
      <ComparisonList
        collapseSame
        sources={["Typed", "Proof"]}
        items={marked("address", found, [...addressRows(a.address), plain("Name on the proof", a.address.proof.read.holder), plain("Issued", formatDay(a.address.proof.read.issued))])}
      />
    </PartCard>
  )
}
