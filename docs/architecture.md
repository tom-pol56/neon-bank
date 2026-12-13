# NEON BANK: architecture and mechanisms

How the project is built and what keeps it consistent. Rules live in [rules.md](rules.md); this file is the machinery behind them. Parts not built yet say so.

---

## 1. One source for every thing

Everything is edited in one place and generated everywhere else. Generated files are never edited by hand: a wrong value is fixed in its source.

| What | Source (edited by hand) | Generated from it |
|---|---|---|
| The application: type, reference data, transitions, examples | `packages/case/src` | — (both apps import the source) |
| Values: colour, shape, type | `packages/tokens/src/*.mjs` (palette, shape, type) | DTCG `tokens.json`, CSS variables for both themes, Tailwind theme, the Styles page, the contrast report |
| Components | `packages/ui/src/components/ui` (library files with our edits commented, and our own parts) | the package, the kit playground |
| Screens | `apps/client`, `apps/backoffice` | the live apps, the demo, screenshots |
| Rules for people building screens | `docs/rules.md` | — |

## 2. Repository layout

```
neon-bank/
├─ packages/
│  ├─ case/          the application both apps share: type, transitions, synthetic examples; checks inside
│  ├─ tokens/        value scripts → tokens.json (DTCG) + CSS; checks inside
│  └─ ui/            shadcn/ui on Base UI + our components; a playground of every component
├─ apps/
│  ├─ client/        KYC and the bank, a mobile web app (in a phone frame on desktop)
│  ├─ backoffice/    operator console: queue, application screen, decisions, alerts, history
│  ├─ demo/          both apps side by side, one shared state; the client in an iframe
│  └─ landing/       the bank's page: a folder for each block, `coins/` and `page/` for what they share
├─ tools/
│  ├─ check/         headless browser: the application screen, the queue, the client, the demo and its hints, contact sheets
│  └─ shots/         the README's pictures, on the checks' driver
```

pnpm workspaces + Turborepo, Vite, React, TypeScript, Tailwind v4. Not built yet: the code audit (`tools/audit`, section 4) and Storybook (section 6). Hosting: four Vercel projects from this repository, the demo, the back-office, the client and the landing, each configured by its `vercel.json`; live at the addresses in the README.

**The landing** is a page and not a screen of the product. Its phone, cards, ID, buttons and switch are the kit's and the client's own parts; round them it draws with three.js (the coins, the ring), plain WebGL (the ice) and CSS (the ID that turns, the loupe). Each scene has its own canvas, is loaded and made when its block is a screen away, is drawn only in sight, and stands still for a visitor who asked for less motion; without WebGL the words and the buttons stay. The light the metal reflects is blurred beforehand: `studio.html` on the dev server makes `src/coins/light.bin`.

## 3. Value scripts with built-in checks

Each value script writes its tokens and **exits with an error on the first broken rule**. A rule only described in words is forgotten; a rule the script checks stays.

**Colour (`palette.mjs`)**
- Colours defined in OKLCH; hover and pressed states derived by moving lightness only, same hue and chroma.
- **Pairs are data:** `[foreground, ground, minimum, what]`. A helper expands one line to every surface a colour can sit on (`on('text.muted', 4.5, 'secondary text', SURFACES)`), so a colour is checked on each layer, not only the one it was designed on.
- **Translucent roles are checked laid over each surface** (`hover@card`, nested `hover@pressed@card`): the overlay is composited first, then measured.
- Minimums: text 4.5:1; borders, focus rings, icons, the off switch 3:1; disabled controls 2.2:1 (WCAG exempts them, but they must stay visible) and ≥ 1.6:1 apart from secondary text, so «off» never reads as one more label.
- **Fills that must be told apart** (page vs card, card vs block inside it, hover vs default, pressed vs hover, skeleton vs card) need ≥ 1.06:1.
- **The text ramp runs in order** (value → secondary → placeholder → disabled, each ≥ 1.4:1 apart). Contrast is symmetric and would not notice two steps swapped, so order is checked separately.
- Every role has a value in both themes, or the script fails.
- Output: tokens, a contrast table (`ok` / `FAIL`, ratio, what) and a Styles page with the palette and its checks.

**Shape (`shape.mjs`)**
- Every size and radius on the 4 px grid; spacing steps whole and in order.
- Density modes S, M and L (`data-density` on a block): **S < M < L strictly** in every size (`<`, not `≤`, so a copied value fails).
- Control height ≥ 24 px in S (WCAG 2.5.8 target size) and ≥ 44 px in L (touch target); field text 16 px in L (iOS zooms into smaller inputs).
- A control radius is not a pill (≤ ⅓ of its height); a card is always rounder than the controls inside it; the gap between cards is never smaller than the padding inside them.

**Type (`type.mjs`)**
- Nothing below 12 px; line heights on the 4 px grid and not smaller than the size; sizes in order; every text role points to an existing step.

## 4. Code checks

**Built:** TypeScript in every package and app (`tsc` in each `check`), and **ESLint** in the kit and the four apps: the same config in each (`eslint.config.js`: JS and TypeScript recommended, the rules of hooks, Vite's fast refresh), `eslint . --max-warnings 0`, a `lint` task in Turborepo that `pnpm check` runs (`turbo run check lint`; alone: `pnpm lint`). A rule switched off for one file says why in the config; whoever next changes that file makes the rule hold and deletes the line.

**Planned, not built (`tools/audit`):** run in the build and in CI, each failing with file and line:

- colour literals, px radii, raw shadows in components and screens;
- `opacity-*` other than 0 and 100;
- text sizes outside the scale; gap / padding / margin off the grid;
- raw `<button>`, `<input>`, `<select>`, `<table>` where the kit has a component;
- CSS reading a variable no token defines;
- TypeScript errors in `src`, stories and apps.

Until it is built, these hold by review. Not caught even then: a look-alike component made of `div`s, text case, layout quality. That is the self-review.

## 5. Prototype states without copies

- **A screen's states are switches, not copies,** global and the same on every screen, so their number does not grow with screens:
  - **how a screen loads**: ready, loading, error;
  - **the server's answer**: success, error, no response (how the next action ends);
  - **data**: typical, many, none (in the back-office: twelve examples, 120 generated, an empty queue).
- **Not every switch is shown.** Someone who opens the demo for the first time looks at the product, and a row of states there is noise: the demo shows none of them. The back-office alone shows Data, the client alone the server's answer; the rest the browser checks set for the tab (`nb-backoffice-load`, `nb-backoffice-response` in sessionStorage).
- The flow inside a screen is clicked, as in the product; Fill This Screen, Auto-fill and Jump to skip what is not being looked at.
- The browser checks (5a) open these states and save pictures of them to look through before publishing.
- Iteration loop: build → a picture of the part you changed. The full run (minutes) only before a release, so it does not slow every change.

## 5a. Browser checks (`tools/check`)

`pnpm check:browser` builds, then runs each check in headless Chrome with an empty profile (Chrome from `CHROME_PATH` or its usual place), driven over the DevTools protocol with real mouse and key events; no test framework. Pictures, the profile and the Vite cache go to `tools/check/out` (ignored by git). `pnpm check:browser backoffice` (or `client`, `sheets`) runs only the named checks: after a change to one app, run its own; run them all before a commit that touches the kit or both apps. Never two runs at once: they share ports and a Chrome profile.

- `backoffice.mjs`: the production build of the back-office. Every example at 1920, 1680, 1440, 1280, 768 and 375: nothing past an edge, the cards in order; the place of every card, field and button before and after each state (nothing may move); every outcome of the three checks; a resend, under 18, a double press; the viewer (paging, zoom, a quarter turn, focus back); keyboard; nothing stored or sent.
- `client.mjs`: the client's flow from source through a harness page that exists only in the dev server, the application read through `onApplication`; every server answer; Back and cancel; then the production build alone. `node tools/check/client.mjs <words>` runs only the tests whose names have them.
- `queue.mjs`: the queue at 1440, 768 and 375 with each data set: the order, search, filters, pages, a case and back to the same view, the server's error, the keyboard.
- `demo.mjs`: the whole story in one page with real mouse and key events: the client sends, the operator asks for a part again, the client redoes only that part, one approval verifies, the bank opens; then the monitoring loop.
- `hints.mjs`: the demo's hints: each appears at its moment and nowhere else, takes no focus, closes, and stays off once hidden.
- `sheets.mjs`: contact sheets of every example at each width from the pictures above, to look at by eye before showing a change.

Ports are fixed (43xx, 93xx): run one at a time. A check is proved by breaking what it guards once: a green check that never failed proves nothing.

## 5b. Pictures (`tools/shots`)

`pnpm shots` takes the README's pictures with the same driver, at device scale 2, from the live sites by default or from the production builds with `--local`. `frames.mjs` is the one list: four walks and the eight pictures they reach, with their alt texts. Pictures go to `tools/shots/out` (ignored); `--readme` copies them into `docs/images`. Its ports (4390–4392, 9390) are its own, but it is a browser run all the same: not beside another one.

## 6. The kit playground, and Storybook later

**Built:** `pnpm --filter @neon/ui dev` opens a playground of every component in all six pairs of theme and density, built only from the kit; one pair opens alone and wide with `?board=dark-l`.

**Planned, not built: Storybook.**

- One card per component; rows are exported stories in order.
- **Every interactive component has an «Interaction» row:** default · hover · focus · disabled · error (buttons also pressed · loading), each in density M and S.
- **Hover and focus shown without a mouse:** a `PseudoState` wrapper copies the page's `:hover` / `:focus-visible` / `:active` rules into twins that match under `[data-pseudo=…]`, the way Storybook's pseudo-states addon does. The component's own CSS is shown, nothing is faked. Only for cards, never in screens.
- Dialogs open from their own button, not `defaultOpen`: an open overlay would dim the Interaction row.
- A state cell must actually differ from Default: check by eye.

## 7. How a screen is designed

**Before it is built, a decision is written down:** the question, what was studied, the decision, **what is mine** (invented, not from a source), **what was not taken and why**, the cost, what is still open. The records are working notes and stay out of this repository.

**The steps:** sources looked at with eyes (screenshots, not just text) → a table «from the brief / from the mockup / mine» → the 3–5 questions its user asks, in the order they ask them (= the order of blocks on the page; a block that answers none is extra) → data inventory with edge values → 2–3 variants with the same states side by side → the chosen one becomes the screen → the eight-question self-review.

## 8. CI (GitHub Actions)

`.github/workflows/check.yml`, on every push and pull request, on Ubuntu 24.04:

1. **check:** Node from `.nvmrc`, pnpm from `packageManager` through Corepack, the pnpm store cached by the lockfile, `pnpm install --frozen-lockfile`, then `pnpm check --concurrency=1`: the token scripts and their self-test, TypeScript, the self-tests of the case model, the queue and the application screen, lint, and the builds the checks depend on. One task at a time, as on Vercel. A failure fails the run.
2. **browser:** after check, `pnpm check:browser` in the runner's Chrome (`CHROME_PATH=/usr/bin/google-chrome`); `tools/check/out`'s pictures and logs are kept as the artifact «browser-check-pictures» for 14 days. A failure fails the run, as in the first job.

The README's badge shows the workflow's last result on `main`. Planned, not built: `tools/audit`, Storybook's build, axe, deploy previews from CI (Vercel builds on its own, each `vercel.json` running `turbo run check lint build` for its app).

## 9. Definition of done for a screen

A screen is done when:
- it is in the demo and clickable through its flow;
- every state of the switches (section 5) opens, and its browser checks pass;
- it is built only from kit components;
- it passes the eight-question self-review;
- `pnpm check` is green (the audit and axe join it once they are built).
