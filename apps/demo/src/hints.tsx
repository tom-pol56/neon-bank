/*
 * The demo's hints: a hint at the right moment, not a tour of steps. Only where something happened and the next move
 * is not obvious, above all where the story crosses between the phone and the back-office. Each reads the page's one store and both documents (the back-office is in this page, the
 * phone in its frame) and shows while its moment holds, until «Got It» or until the person does the thing.
 */
import { appealWaiting, needsDecision, waitingAppeal, type Application, type Review, type Store } from "@neon/case"
import { Hints, type Hint, type Rect } from "@neon/ui/components/coachmark"

type State = {
  /** The phone's application: the one in the store that the scene did not start with. */
  phone?: Application
  search: string
  /** The review the bank's monitoring opened on the phone's account, the newest: one case per rule. */
  alert?: Review
}

const visible = (selector: string) => [...document.querySelectorAll(selector)].find((e) => e.getClientRects().length > 0) ?? null
const tab = (name: string) => [...document.querySelectorAll("nav[aria-label=Sections] a")].find((a) => a.textContent?.startsWith(name)) ?? null
const query = (s: State) => new URLSearchParams(s.search)

/** The phone's frame and its document, once loaded. */
function phonePage() {
  const frame = document.querySelector<HTMLIFrameElement>("iframe[title=\"The client's phone\"]")
  return frame?.contentDocument ? { frame, page: frame.contentDocument } : null
}
const buttonIn = (page: Document, label: string) => [...page.querySelectorAll("button")].find((b) => b.textContent?.trim() === label)

/** The phone's screen holds a button with this label (the screen after sending has «Go to Home»). */
function phoneHas(label: string) {
  const phone = phonePage()
  return phone !== null && buttonIn(phone.page, label) !== undefined
}

/** A button inside the phone, measured on this page: the frame's place plus the button's, at the frame's scale. The
 *  whole phone when the button is not on its screen. */
function inPhone(label: string) {
  return (): Rect | null => {
    const phone = phonePage()
    if (!phone) return null
    const outer = phone.frame.getBoundingClientRect()
    const inner = buttonIn(phone.page, label)?.getBoundingClientRect()
    if (!inner) return { x: outer.x, y: outer.y, width: outer.width, height: outer.height }
    const scale = outer.width / phone.frame.offsetWidth
    return { x: outer.x + inner.x * scale, y: outer.y + inner.y * scale, width: inner.width * scale, height: inner.height * scale }
  }
}

// A hint on the phone points at its next move on the screen the client is on: still on the
// screen after sending, at Go to Home with words of its own; on Home, at the move itself.
const HINTS: Hint<State>[] = [
  {
    // The hand-off phone → back-office: nothing on the phone says that the next move is in the other window.
    id: "sent", title: "A new application",
    why: "The client waits for this review. Open it and decide, to let them into the bank.",
    target: (s) => (s.phone ? visible(`[data-case="${s.phone.id}"]`)?.querySelector("a") ?? tab("Applications") : null),
    when: (s) => s.phone?.status === "in-review" && query(s).get("case") !== s.phone.id && !s.phone.history.some((e) => e.type === "resend"),
    instance: (s) => s.phone?.id ?? "",
  },
  {
    // Phone → back-office: the client asked to look again at a rejection.
    id: "application-appeal", title: "The client asks for a review",
    why: "They wrote why the rejection is wrong. Open the case: reopen it or keep the rejection.",
    target: (s) => (s.phone ? visible(`[data-case="${s.phone.id}"]`)?.querySelector("a") ?? tab("Applications") : null),
    when: (s) => Boolean(s.phone && appealWaiting(s.phone)) && query(s).get("case") !== s.phone?.id,
    instance: (s) => String(s.phone?.history.length ?? 0),
  },
  {
    // Back-office → phone: the operator's request is answered on the phone.
    id: "asked-home", title: "Now it is the client's turn",
    why: "The bank asks for a few things again. Go to Home on the phone to see what.",
    target: () => inPhone("Go to Home"), side: "right",
    when: (s) => s.phone?.status === "need-info" && phoneHas("Go to Home"),
    instance: (s) => String(s.phone?.history.length ?? 0),
  },
  {
    id: "asked", title: "Now it is the client's turn",
    why: "The phone shows what to send again. Carry on there.",
    target: () => inPhone("Send Again"), side: "right",
    when: (s) => s.phone?.status === "need-info" && !phoneHas("Go to Home"),
    instance: (s) => String(s.phone?.history.length ?? 0),
  },
  {
    // The second loop begins on the phone, at Request: a contact pays a request, and the bank's monitoring checks it.
    id: "verified-home", title: "Verified",
    why: "The client's bank account is open. Go to Home on the phone to use it.",
    target: () => inPhone("Go to Home"), side: "right",
    when: (s) => s.phone?.status === "verified" && !s.alert && phoneHas("Go to Home"),
  },
  {
    id: "verified", title: "The bank opened",
    why: "Ask a contact for $2,000 or more: when they pay, the bank checks large payments.",
    target: () => inPhone("Request"), side: "right",
    when: (s) => s.phone?.status === "verified" && !s.alert && !phoneHas("Go to Home"),
  },
  {
    // Phone → back-office again: the alert is in another section than the one on screen. One case per rule: a
    // payment that reopens it is a moment of its own, so the hint comes again; on the alert's own page it does not,
    // the page updates itself.
    id: "alert", title: "Monitoring flagged it",
    why: "A large payment from another customer opened an alert. Open it.",
    // Wherever the operator is: on the list at its row, else the tab.
    target: (s) => (query(s).has("alerts") && s.alert ? visible(`[data-alert="${s.alert.id}"]`)?.querySelector("a") ?? null : tab("Alerts")),
    when: (s) => s.alert?.status === "open" && query(s).get("alert") !== s.alert.id,
    instance: (s) => `${s.alert?.id ?? ""}-${s.alert?.transactions.length ?? 0}`,
  },
  {
    id: "source", title: "The client answers",
    why: "The phone asks where the money came from. Answer there.",
    target: () => inPhone("Answer"), side: "right",
    when: (s) => s.alert?.status === "asked",
    instance: (s) => s.alert?.id ?? "",
  },
  {
    id: "answered", title: "The answer is in",
    why: "The client's answer and document are here. Clear the alert or restrict the account.",
    target: (s) => (s.alert && query(s).get("alert") === s.alert.id ? visible("footer[aria-label=Decision]") : tab("Alerts")), side: "top",
    when: (s) => Boolean(s.alert && s.alert.status === "answered" && needsDecision(s.alert)),
    instance: (s) => s.alert?.id ?? "",
  },
  {
    // Phone → back-office: the client of a restricted account asked support to look again.
    id: "appeal", title: "The client asks for a review",
    why: "Their words are in the history. Keep the restriction or lift it.",
    target: (s) => (s.alert && query(s).get("alert") === s.alert.id ? visible("footer[aria-label=Decision]") : tab("Alerts")), side: "top",
    when: (s) => Boolean(s.alert && waitingAppeal(s.alert)),
    instance: (s) => `${s.alert?.id ?? ""}-${s.alert?.history.length ?? 0}`,
  },
]

/** `scene`: the applications the demo started with, so the phone's own is told from them. */
export function DemoHints({ store, scene }: { store: Store; scene: Set<string> }) {
  const read = (): State => {
    const phone = [...store.all()].reverse().find((a) => !scene.has(a.id))
    const reviews = phone ? (store.account(phone.email)?.reviews ?? []) : []
    return { phone, search: window.location.search, alert: [...reviews].sort((a, b) => a.last.localeCompare(b.last)).at(-1) }
  }
  return <Hints hints={HINTS} read={read} />
}
