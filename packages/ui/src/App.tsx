/*
 * Playground: every component in all six pairs of theme and density, built only from the kit.
 * A working bench until Storybook arrives (stage 3). Names and data are synthetic.
 */
import { useState } from "react"
import { SearchIcon } from "lucide-react"

import { Alert } from "@/components/ui/alert"
import { Avatar } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CameraFrame, CameraView, ShutterButton } from "@/components/ui/camera"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { ChoiceCard, ChoiceGroup } from "@/components/ui/choice"
import { CodeInput } from "@/components/ui/code-input"
import { DetailList } from "@/components/ui/detail-list"
import { Dialog } from "@/components/ui/dialog"
import { EmptyState } from "@/components/ui/empty-state"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { FileInput } from "@/components/ui/file-input"
import { FolderTabs } from "@/components/ui/folder-tabs"
import { ArrowBackIcon, IdCardIcon, KeyIcon, MailIcon, PersonIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { RoundButton } from "@/components/ui/round-button"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusMark } from "@/components/ui/status-mark"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowLink, TableSort } from "@/components/ui/table"
import { TaskCard } from "@/components/ui/task-card"
import { Timeline, TimelineItem } from "@/components/ui/timeline"

const COUNTRIES = ["Estonia", "Portugal", "Spain", "Ukraine"].map((c) => ({ value: c, label: c }))

const REASONS = [
  { value: "blurred", label: "Document unreadable", group: "Client sends again" },
  { value: "differs", label: "Details differ", group: "Client sends again" },
  { value: "forged", label: "Forged or altered", group: "Closes the application" },
  { value: "other", label: "Other" },
]

const isEmail =(v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)

function EmailField({ id }: { id: string }) {
  const [value, setValue] = useState("")
  const [touched, setTouched] = useState(false)
  const wrong = touched && value !== "" && !isEmail(value)
  return (
    <Field data-invalid={wrong || undefined}>
      <FieldLabel htmlFor={id}>Email</FieldLabel>
      <Input
        id={id}
        type="email"
        icon={<MailIcon />}
        placeholder="Enter your email"
        value={value}
        valid={isEmail(value)}
        aria-invalid={wrong || undefined}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => setTouched(true)}
      />
      {wrong ? <FieldError>Enter an email like name@example.com</FieldError> : <FieldDescription>We send the code here</FieldDescription>}
    </Field>
  )
}

// Personal information, as in the client: floating labels, a hint under an optional field, an error.
function NameFields({ p }: { p: string }) {
  const [first, setFirst] = useState("")
  const [middle, setMiddle] = useState("")
  const [last, setLast] = useState("111")
  const lastWrong = /[^\p{L}\s'-]/u.test(last)
  return (
    <>
      <Field>
        <Input id={`${p}-first`} label="Name" autoComplete="given-name" value={first} onChange={(e) => setFirst(e.target.value)} onClear={() => setFirst("")} />
      </Field>
      <Field>
        <Input id={`${p}-middle`} label="Middle name" value={middle} onChange={(e) => setMiddle(e.target.value)} onClear={() => setMiddle("")} />
        <FieldDescription>Required if applicable</FieldDescription>
      </Field>
      <Field data-invalid={lastWrong || undefined}>
        <Input id={`${p}-last`} label="Last name" autoComplete="family-name" value={last} aria-invalid={lastWrong || undefined} valid={!lastWrong && last !== ""} onChange={(e) => setLast(e.target.value)} onClear={() => setLast("")} />
        {lastWrong && <FieldError>Use letters only, as on your ID</FieldError>}
      </Field>
    </>
  )
}

/** `board`: one theme and density alone, wide, in three columns and without its header (?board=dark-l). */
function Panel({ theme, density, board = false }: { theme: "light" | "dark"; density: "s" | "m" | "l"; board?: boolean }) {
  const [agreed, setAgreed] = useState(false)
  const [country, setCountry] = useState<string | null>(null)
  const [doc, setDoc] = useState("id-card")
  const [camera, setCamera] = useState(true)
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState("")
  const [dialog, setDialog] = useState(false)
  const [loading, setLoading] = useState(false)
  const [reasons, setReasons] = useState<string[]>(["blurred", "differs"])
  const [sort, setSort] = useState<"ascending" | "descending">("descending")
  const p = `${theme}-${density}`
  return (
    <section
      data-theme={theme}
      data-density={density}
      data-board={board || undefined}
      className={board
        ? "columns-3 gap-x-12 bg-surface-page p-12 text-fg-primary *:mb-(--nb-section-gap) *:break-inside-avoid"
        : "flex min-w-0 flex-col gap-(--nb-section-gap) rounded-(--nb-radius-block) bg-surface-page p-(--nb-block-p) shadow-card"}
    >
      <header className={board ? "hidden" : "flex items-baseline justify-between gap-2"}>
        <h2 className="text-base font-semibold">{theme === "light" ? "Light" : "Dark"} · density {density.toUpperCase()}</h2>
        <span className="text-xs text-fg-secondary">{theme === "dark" && density === "l" ? "client app" : theme === "light" && density === "m" ? "back-office" : ""}</span>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <Button loading={loading} onClick={() => { setLoading(true); setTimeout(() => setLoading(false), 1500) }}>Verify Identity</Button>
        <Button variant="secondary">Already Have an Account</Button>
        <Button variant="destructive">Reject</Button>
        <Button disabled>Continue</Button>
        <Button variant="ghost">Skip</Button>
        <Button variant="link">Forgot password?</Button>
        <Button variant="action">Resend Code</Button>
        <RoundButton label="Back"><ArrowBackIcon /></RoundButton>
        <Button variant="secondary" size="icon" aria-label="Search"><SearchIcon /></Button>
      </div>

      <div data-row className="flex items-center gap-2">
        <Input inRow icon={<SearchIcon />} label="Search applications" />
        <Button>Search</Button>
      </div>
      <div data-row className="flex items-center gap-2">
        <Input inRow label="Client name" />
        <Select inRow label="Country" items={COUNTRIES} value="Spain" onValueChange={() => {}} />
        <Button variant="secondary">Apply</Button>
      </div>

      <FieldGroup>
        {density !== "s" && <NameFields p={p} />}
        <EmailField id={`${p}-email`} />
        <Field>
          <FieldLabel htmlFor={`${p}-pass`}>Password</FieldLabel>
          <Input id={`${p}-pass`} type="password" icon={<KeyIcon />} placeholder="Create password" />
          <Progress value={66} aria-label="Password strength" />
        </Field>
        <Field data-disabled="true">
          <FieldLabel htmlFor={`${p}-country`}>Country of residence</FieldLabel>
          <Input id={`${p}-country`} defaultValue="Spain" disabled />
          <FieldDescription>Taken from your ID</FieldDescription>
        </Field>
        <Field orientation="horizontal">
          <Checkbox id={`${p}-terms`} checked={agreed} onCheckedChange={(v) => setAgreed(Boolean(v))} />
          <FieldLabel htmlFor={`${p}-terms`}>I agree to the Terms of Use and have read the Privacy Policy</FieldLabel>
        </Field>
        <Field>
          <Select id={`${p}-select`} label="Country of residence" items={COUNTRIES} value={country} valid={Boolean(country)} onValueChange={setCountry} />
        </Field>
        <Field data-disabled="true">
          <Select id={`${p}-select-off`} label="Issuing country" items={COUNTRIES} value="Spain" disabled onValueChange={() => {}} />
        </Field>
        <Field data-disabled="true">
          <CodeInput aria-label="Code, disabled" value="123" disabled onValueChange={() => {}} />
        </Field>
        <Field data-invalid>
          <Select id={`${p}-select-error`} label="Citizenship" items={COUNTRIES} value={null} invalid onValueChange={() => {}} />
          <FieldError>Choose one</FieldError>
        </Field>
        <Field data-invalid={Boolean(fileError) || undefined}>
          <FileInput id={`${p}-file`} label="Proof of address" file={file} accept=".pdf,.jpg,.png" maxMb={10} invalid={Boolean(fileError)} onError={setFileError} onFileChange={(f) => { setFileError(""); setFile(f) }} />
          {fileError ? <FieldError>{fileError}</FieldError> : <FieldDescription>PDF, JPG or PNG, up to 10 MB</FieldDescription>}
        </Field>
        <Field orientation="horizontal">
          <Switch id={`${p}-camera`} checked={camera} onCheckedChange={setCamera} />
          <FieldLabel htmlFor={`${p}-camera`}>Camera</FieldLabel>
        </Field>
      </FieldGroup>

      <ChoiceGroup aria-label="Document type" value={doc} onValueChange={(v) => setDoc(v as string)}>
        <ChoiceCard value="passport" title="Passport" description="The page with your photo" />
        <ChoiceCard value="id-card" icon={<IdCardIcon />} title="National ID Card" description="Front and back" />
      </ChoiceGroup>

      <TaskCard icon={<PersonIcon />} title="Personal Information" description="Name, date of birth, tax residence" done action={<Button block variant="secondary">Edit</Button>} />

      <ul className="flex flex-wrap gap-3 text-sm">
        {(["done", "failed", "working", "pending"] as const).map((s) => (
          <li key={s} className="flex items-center gap-2"><StatusMark status={s} />{s}</li>
        ))}
      </ul>

      <Card as="section" variant="outlined">
        <CardContent><DetailList items={[["Document", "National ID Card, Estonia"], ["Number", "XK4093271"], ["Middle name", ""]]} /></CardContent>
      </Card>

      <div className="flex h-96 flex-col overflow-hidden rounded-(--nb-radius-block)">
        <CameraView title="Scan Front Side" onBack={() => {}} instruction="Hold still and take the photo" footer={<ShutterButton />}>
          <CameraFrame shape="document" found><div className="h-8" /></CameraFrame>
        </CameraView>
      </div>

      <div>
        <Button variant="secondary" onClick={() => setDialog(true)}>Open Dialog</Button>
        <Dialog
          open={dialog}
          onOpenChange={setDialog}
          title="How to Allow the Camera"
          description="Open the settings, allow the camera for this app, then come back."
          actions={<><Button variant="secondary" onClick={() => setDialog(false)}>Cancel</Button><Button onClick={() => setDialog(false)}>I Allowed It</Button></>}
        />
      </div>

      <Select multiple inRow label="Choose reasons" items={REASONS} value={reasons} onValueChange={setReasons} />

      <div className="flex flex-col gap-2">
        <Alert tone="error" title="The decision was not sent" action={<Button variant="secondary">Try Again</Button>}>
          We could not reach NEON BANK. Check your connection and try again.
        </Alert>
        <Alert tone="warning">Expires in 12 days</Alert>
        <Alert tone="info" title="The client sent again">Face Match</Alert>
        <Alert tone="success">Verified on 22/11/2026</Alert>
      </div>

      <Card as="section" aria-label="Applications" className="gap-0 py-0">
        <Table aria-label="Applications">
          <TableHeader>
            <TableRow>
              <TableSort direction={sort} onSort={() => setSort(sort === "descending" ? "ascending" : "descending")}>Waiting</TableSort>
              <TableHead>Applicant</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {[["3 days", "Jon Berg", "info", "In review"], ["1 day", "Lea Muster", "warning", "Need more info"]].map(([wait, name, tone, status]) => (
              <TableRow key={name}>
                <TableCell>{wait}</TableCell>
                <TableCell><TableRowLink href="#">{name}</TableRowLink></TableCell>
                <TableCell><Badge variant={tone as "info" | "warning"}>{status}</Badge></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Folder tabs on the card they switch, faces from a seed, a glass block. */}
      <div className="flex flex-col">
        <FolderTabs label={`Sections, ${theme} ${density}`} onNavigate={(e) => e.preventDefault()} items={[{ href: "#a", label: "Applications", current: true }, { href: "#b", label: "Alerts", current: false, count: 2, countLabel: "2 need a decision" }]} />
        <Card className="gap-2">
          <CardContent className="flex flex-wrap gap-2">
            {["P-001", "P-002", "P-003", "P-004", "P-005", "P-007"].map((seed) => <Avatar key={seed} seed={seed} />)}
            <Avatar initials="NC" />
            <Avatar initials="•" />
          </CardContent>
        </Card>
      </div>
      <Card variant="glass">
        <CardContent className="text-fg-secondary">A glass block: the card fill at 80 % over a blur.</CardContent>
      </Card>

      <Card as="section" aria-label="Empty states" className="gap-0 py-0">
        <EmptyState tone="search" title="No application matches «zzz»" actions={<Button variant="secondary">Clear Search</Button>}>Check the spelling, or search by the number.</EmptyState>
        <EmptyState tone="error" title="The application did not open" actions={<Button>Try Again</Button>}>NEON BANK answered with an error.</EmptyState>
      </Card>

      <Timeline aria-label="History">
        <TimelineItem title="Application received" meta="19/11/2026, 12:00 UTC" />
        <TimelineItem tone="warning" title="More info requested" meta="21/11/2026, 16:00 UTC · Sam Sample (OP-002)">
          <DetailList inline items={[["Asked again", "Face Match"], ["The client reads", "We could not see your face clearly."]]} />
        </TimelineItem>
        <TimelineItem tone="info" title="Sent again by the client" meta="22/11/2026, 11:45 UTC" />
        <TimelineItem tone="success" title="Verified" meta="22/11/2026, 12:03 UTC · Kai Example (OP-001)" />
      </Timeline>

      <div className="flex flex-col gap-2" aria-label="Loading">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>

      <div className="flex flex-wrap gap-2">
        <Badge variant="info">In review</Badge>
        <Badge variant="success">Verified</Badge>
        <Badge variant="warning">Need more info</Badge>
        <Badge variant="error">Rejected</Badge>
        <Badge>Tag</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>KYC-20320 · Amara Okafor</CardTitle>
          <CardDescription>Submitted 21 Nov 2026, 14:32</CardDescription>
        </CardHeader>
        <CardContent className="text-fg-secondary">Document matches the selfie. Address proof is older than 3 months.</CardContent>
        <CardFooter className="gap-3">
          <Button>Approve</Button>
          <Button variant="secondary">Request Documents</Button>
        </CardFooter>
      </Card>
    </section>
  )
}

/** The same controls in S, M and L side by side, to compare the densities (?board=densities-light). */
function Densities({ theme }: { theme: "light" | "dark" }) {
  return (
    <section data-theme={theme} data-board className="flex gap-12 bg-surface-page p-12 text-fg-primary">
      {(["s", "m", "l"] as const).map((density) => (
        <div key={density} data-density={density} className="flex min-w-0 flex-1 flex-col gap-(--nb-section-gap)">
          <p className="text-sm font-semibold text-fg-secondary">Density {density.toUpperCase()}</p>
          {/* An icon, not a floating label: a floating label has no room in S (the panels leave it out of S too). */}
          <Input id={`density-${theme}-${density}-email`} icon={<MailIcon />} aria-label="Email" defaultValue="alex.morgan@example.com" valid />
          <Select inRow id={`density-${theme}-${density}-country`} label="Country of residence" items={COUNTRIES} value="Portugal" onValueChange={() => {}} />
          <div className="flex flex-wrap gap-3">
            <Button>Approve</Button>
            <Button variant="secondary">Request Again</Button>
          </div>
          <Field orientation="horizontal">
            <Checkbox id={`density-${theme}-${density}-terms`} checked onCheckedChange={() => {}} />
            <FieldLabel htmlFor={`density-${theme}-${density}-terms`}>The details match the document</FieldLabel>
          </Field>
        </div>
      ))}
    </section>
  )
}

// ?board=dark-l: one panel alone, wide; ?board=densities-light: the densities side by side. Without it, all six panels.
const BOARD = new URLSearchParams(window.location.search).get("board")

export default function App() {
  if (BOARD?.startsWith("densities-")) return <Densities theme={BOARD.endsWith("dark") ? "dark" : "light"} />
  if (BOARD) {
    const [theme, density] = BOARD.split("-") as ["light" | "dark", "s" | "m" | "l"]
    return <main className="w-[1400px]"><Panel theme={theme} density={density} board /></main>
  }
  return (
    <main className="mx-auto flex max-w-[1400px] flex-col gap-6 p-6">
      <h1 className="text-xl font-semibold">NEON BANK components</h1>
      <div className="grid gap-6 md:grid-cols-2">
        <Panel theme="light" density="m" />
        <Panel theme="dark" density="l" />
        <Panel theme="light" density="s" />
        <Panel theme="dark" density="m" />
        <Panel theme="light" density="l" />
        <Panel theme="dark" density="s" />
      </div>
    </main>
  )
}
