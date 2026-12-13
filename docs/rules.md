# NEON BANK: project rules

Rules for whoever builds this project. The machinery behind the rules (value scripts, checks, prototype states, CI, definition of done) is in [architecture.md](architecture.md).

---

## 1. Source of truth

- **Code is the truth.** Tokens in `packages/tokens`, components in `packages/ui`, screens in `apps/*`.
- **Figma is a reference for look, flow and behaviour, never for values.** What a screen contains, which states it has and how it behaves can come from the mockups. Colours, sizes, radii and type come only from the token sources.
- **Code wins silently, the canon wins explicitly.** Code is the truth about what exists; a decision is the truth about what should exist. Moving away from the code needs a written decision with its cost: how many places disagree, whether a new component is needed, whether we migrate or live with the gap.

## 2. Tokens

- Three tiers: **primitives** (`lime-400`) → **semantic roles** (`color.action.primary`, `color.text.muted`) → **component tokens** (`button.primary.bg`). Components read roles and component tokens, never primitives.
- Format: **W3C Design Tokens (DTCG)** JSON, importable into Figma via Tokens Studio.
- Colours in **OKLCH**. Two themes (dark is the brand default, light second), same role names in both.
- **Values are generated.** The token sources are edited by hand; the CSS they produce is never edited. A wrong value is fixed in the source.
- **Every new text × background pair or new fill goes into the contrast checks in the same change.** A failing check is never relaxed silently: fix the value, or record in a decision why the pair was removed.
- Roles, not shades: pick the role that says what the thing is (`text.secondary`, `surface.card`), and both themes follow.
- **In Tailwind only roles exist.** The default palette, radii, shadows and text sizes are removed. Utilities: `text.*` → `fg-*`, `border.*` → `line-*`, other roles as named (`text-fg-secondary`, `border-line-input`, `bg-surface-card`, `bg-action-primary`).
- **Hover and pressed are washes** laid over whatever fill is there (`state.hover`, `state.fill-hover`), not new colours per component.

## 3. Components

- **Library first.** If shadcn/ui (Base UI) has it, add it and adjust. If not, compose ours from library parts, not from scratch.
- **An edit to a library file carries a comment in the code:** what changed and why (decision or reason). Without it, the next update erases it.
- **Screens are built only from components.** No raw `<button>`, `<input>`, `<select>`, `<table>` where the kit has a component. A missing component is a gap in the kit: add it, never draw a look-alike from `div`s.
- **Variables, not values:** no hex, no `rgb()`, no px radius, no shadow without a token. The landing (`apps/landing`) keeps this for its controls, text and colour roles; what it draws as things (metal, ice, plastic, the display titles) has values of its own, beside the drawing.
- **Disabled is one grey from the palette**, never the control at half opacity (a faded accent still reads as an accent). No `opacity-*` except 0 and 100.
- **Spacing on a 4 px grid**, radii too. Inside a block the gaps are smaller than the gap to its neighbours; a card is always rounder than its controls.
- **Type scale only, nothing below 12 px.** Digits of one width (`tabular-nums`) wherever amounts and IDs line up.
- **Icons: the mockups' set** (`components/ui/icons.tsx`), Lucide for what it lacks; sizes 12 · 16 · 20 · 24, larger only where the mockups draw the icon larger (an option card, a camera bar, Face ID); an icon takes the colour of the text beside it (`currentColor`). A bigger touch target grows the button, not the icon.
- **Status always comes with a word or an icon**, never colour alone.
- **Every interactive component has its states:** default · hover · focus · disabled · error (buttons also pressed · loading), seen in the kit playground in every theme and density. A state must actually look different from Default: check it by eye.

## 4. What the build checks

The build fails on the first broken rule. A rule we only describe in words is forgotten; a rule the build checks stays.

**Checked now** (`pnpm check`, and in CI on every push):

| Check | Fails on |
|---|---|
| Contrast | any text pair below WCAG AA 4.5:1, borders, focus rings and icons below 3:1, in both themes; neighbouring layers and states that cannot be told apart |
| Token values | a size or radius off the 4 px grid, densities out of order, a type step below 12 px, a role missing in a theme |
| Types | TypeScript errors in the kit and the apps |
| Lint | ESLint warnings or errors in the kit and the apps |
| Application rules | a status change, request or reason the application model does not allow; a broken synthetic example |

**Planned, not built** (`tools/audit`, [architecture](architecture.md), section 4); until then these hold by review:

| Check | Fails on |
|---|---|
| Variables, not values | colour literals, px radii, raw shadows in components and screens |
| No faded disabled | `opacity-*` other than 0 and 100 |
| Type scale and grid in use | a text size outside the scale; gap / padding / margin off the grid |
| Components, not raw tags | raw controls where the kit has a replacement |
| Tokens exist | CSS reading a variable no token defines |
| Accessibility | axe violations |

**Not caught by any build:** a look-alike component made of `div`s, text case, layout quality. That is the review (section 7).

## 5. Screens

- **Every screen ships its states:** loading (skeleton), empty, error with retry, long content, not allowed. Not only the happy path.
- **States are switches, not copies.** A screen's state (ready, loading, error), the server's next answer (success, error, no response) and, where a list can be long or empty, its data (typical, many, none) are set from outside the screen, instead of duplicated frames. The demo shows no such switch: they are for whoever builds and checks.
- **Data is synthetic and pushes the edges:** very long names, empty fields shown as «—», large amounts (`1,234,567.89`), many rows. Never real e-mails, phones, card numbers or ID numbers; a masked card shows invented digits (`•••• 4821`).
- **Responsive:** checked at 1920 · 1680 · 1440 · 1280 · 768 · 375 (back-office) and 375 · 430 (client app), both themes. No horizontal page scroll at any width.
- **Density is set by the block, not the screen.** Three densities, each designed whole: **M** is the back-office default; a dense block (filter bar, table toolbar, a narrow side panel full of fields, controls inside table rows) switches itself to **S** with `data-density="s"`; the client app is **L** (touch). Never mix sizes inside one block. Fields are taller than buttons in M and L, because a floating label needs two lines (field 48 / 56, button 40 / 48); a field in one row with a button has no floating label and shares the button's size (`inRow` on Input and Select).
- **Variants before the screen:** for anything disputable, 2–3 variants side by side with the same states (normal · problem · in progress · phone). The chosen one becomes the screen; the rest are recorded in its decision under «Not taken and why».
- **English only** in the interface. **Title Case** for titles, tabs, buttons and menu items («Verify Identity»); **sentence case** for labels, hints and messages («Date of birth»). Type the case in the text itself, no CSS transforms.

## 6. Forms and feedback

**Fields**
- **Required is the default and carries no mark;** the exception says so: «Middle name (optional)». No asterisks.
- A hint sits under its field and only says what the label cannot (a format, a range, what happens next).
- A field that depends on another is **disabled, not hidden**.

**Errors**
- **A wrong value shows while typing** (an invalid IBAN, an amount above the balance): red border, the error text replaces the hint, the action stays disabled.
- **An empty required field is not an error.** The action stays disabled until the form is complete; nothing turns red before the user has typed.
- **The server said no:** a toast or inline alert with the reason and what to do next; the fields keep what was typed.
- **Error texts are real sentences,** never placeholders like «Helper text».

**Actions**
- One primary button per block. Disabled until the form is complete and valid.
- While a request runs, the button is disabled with a spinner as its last child; its label does not change. The result comes as a toast.
- **Confirm only what cannot be undone or touches many records.** Title: a question with a verb and its object («Reject this application?»). Text: what exactly happens. Buttons: the verb and Cancel. Never «Are you sure?», never «OK». A decision made in place (a choice, then its own Confirm that says what happens) needs no dialog.

**Notifications**
- Success and info toasts leave after 5 s; **error and warning toasts stay until closed** — the reason has to be read.
- Persistent messages in the flow are inline alerts; they stay until the situation changes.

**Mobile**
- Below 640 px every dialog becomes a bottom sheet: rounded top, dimmed page, closed by Cancel, a tap outside or a swipe down. The focused field stays above the on-screen keyboard.

## 7. Self-review before «done»

Click through the whole flow (not only static frames); open the views not opened yet (dark, narrow, Edge data). Then eight questions:

1. **Action × page state.** With no access, an error, loading or read-only: which buttons are visible and what do they do?
2. **The explanation is the whole reason.** Every status or «why» the screen derives from data: check it on the neighbouring cases.
3. **Keyboard.** Enter submits, Esc closes, focus returns where it was.
4. **Scale.** With Edge data, can one record be found among hundreds? No search or filter = a gap.
5. **Pointless input.** A duplicate, a change that changes nothing, a conflict: the screen says so before saving.
6. **Next step.** Every ID and entity: where does the user go next? (an application ID opens the application)
7. **Noise.** A column with the same value in every row, a colour that tells nothing apart.
8. **What cannot be decided without the product.** Don't invent it: write it under «Open» in the screen's decision.

Report findings in three groups: **errors** (fixed straight away), **UX improvements** (listed with a recommendation), **product questions** (into the decision's «Open»).

## 8. Decisions and knowledge

- **Every significant decision is written down** before it is built: context, options, decision, cost, open questions. A decision that changes a rule updates every document the rule lives in, in the same change. The records are working notes, kept out of this repository.
- **Code comments say why,** in English, on their own: a remark that led to a change is kept as its reason, not as a quote of who made it.
- **Complexity budget:** a new document, pattern or script appears after the second repetition, not before. Tooling that outlived its use is removed.

## 9. Habits for checks and code

- **A check must fail when it should.** Break it on purpose once; select test targets by meaning (`text === '2'`), not by position; keep «not found» and «failed» apart.
- **Compare two finished states**, don't measure in the middle of a transition.
- **No silent fallbacks:** `var(--x, fallback)` stops working unnoticed when `--x` is declared higher up. Set values explicitly. A skipped item in a generator is an error, not a skip.
- **Verify a change by the change itself:** the line before and after, what was added, not just «the build passed».
- **A name for the machine and a text for the human are separate fields,** from one source but never one string.
