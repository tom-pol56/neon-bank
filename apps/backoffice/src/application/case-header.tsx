/* The top of a case: whose it is and where it stands, and a notice when it is not simply waiting for the operator. */
import { countryName, docTitle, openRequest, type Application } from "@neon/case"
import { Badge } from "@neon/ui/components/badge"
import { Card, CardContent, CardTitle } from "@neon/ui/components/card"
import { DetailList, type Detail } from "@neon/ui/components/detail-list"
import { InfoIcon } from "@neon/ui/components/icons"
import { AppBar, BackLink, SectionTabs } from "../shell.tsx"
import { useCase } from "./case.tsx"
import { fullName, waitingSince } from "./checks.ts"
import { blockList, duration, formatMoment, reasonRows, statusOf, verdict } from "./view.ts"

function whenOf(a: Application, now: string) {
  const last = a.history.at(-1)!
  if (a.status === "in-review") return `Waiting ${duration(waitingSince(a), now)}`
  if (a.status === "need-info") return `Waiting for the client ${duration(last.at, now)}`
  return `${statusOf(a).label} ${formatMoment(last.at)}`
}

export function CaseHeader() {
  const { application: a, now, found } = useCase()
  const status = statusOf(a)
  const result = verdict(found)
  return (
    <>
      <AppBar />
      {/* The facts stand at the right of the tabs, as the queue's counts do, and the header is the name's one row:
          together they cost the page no height, so every document and Confirm stays on the first screen. */}
      <SectionTabs
        section="applications"
        className="px-(--nb-page-px) pt-2"
        aside={
          <p className="flex min-w-0 flex-wrap gap-x-4 gap-y-1">
            <span>{a.id}</span>
            <span>{whenOf(a, now)}</span>
            <span>{`${docTitle(a.document.type)}, ${countryName(a.document.country)}`}</span>
            <span className="min-w-0 wrap-anywhere">{a.email}</span>
          </p>
        }
      />
      <header className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line-subtle bg-surface-card px-(--nb-page-px) py-2">
        <BackLink to="applications" />
        <h1 className="min-w-0 text-xl font-semibold wrap-anywhere">{fullName(a.personal)}</h1>
        <Badge variant={status.tone}>{status.label}</Badge>
        {/* Nothing found is said in the list, not as a second green badge beside Verified. */}
        {found.length > 0 && <Badge variant={result.tone}>{result.label}</Badge>}
      </header>
    </>
  )
}

/** What the case waits for, or how it ended: a title and its rows; nothing when it is simply in review. */
function noticeOf(a: Application): { title: string; rows: Detail[] } | null {
  const request = openRequest(a)
  if (request?.type === "request-info") {
    const asked: Detail[] = [["Asked to send again", blockList(request.blocks)]]
    return { title: "Waiting for the Client", rows: [...asked, ...reasonRows(request), ["Asked by", `${request.by.name} (${request.by.id})`]] }
  }
  const last = a.history.at(-1)!
  if (last.type === "resend") return { title: "The Client Sent Again", rows: [["Sent again", blockList(last.blocks)], ["Received", formatMoment(last.at)]] }
  if (last.type === "reject") return { title: "Rejected", rows: [...reasonRows(last), ["Rejected by", `${last.by.name} (${last.by.id})`]] }
  return null
}

export function CaseNotice() {
  const notice = noticeOf(useCase().application)
  if (!notice) return null
  return (
    <Card as="section" variant="outlined" aria-label={notice.title}>
      <CardContent className="flex items-center gap-2">
        <InfoIcon aria-hidden className="size-5 shrink-0 text-info-text" />
        <CardTitle as="h2">{notice.title}</CardTitle>
      </CardContent>
      <CardContent>
        <DetailList items={notice.rows} className="grid gap-x-4 gap-y-2 wrap-anywhere @min-[40rem]/case:grid-cols-2 @min-[80rem]/case:grid-cols-4" />
      </CardContent>
    </Card>
  )
}
