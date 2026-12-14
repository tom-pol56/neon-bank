# NEON BANK

[![check](https://github.com/tom-pol56/neon-bank/actions/workflows/check.yml/badge.svg)](https://github.com/tom-pol56/neon-bank/actions/workflows/check.yml)

A made-up digital bank, built code-first as a design portfolio case: the identity check (KYC) a customer goes through on the phone, the bank that opens once they are verified, and the back-office where an operator reviews applications and the bank's alerts. Both apps stand on one design system and share one model of the application and the account.

**Try it:** the demo at [neon-bank-demo.vercel.app](https://neon-bank-demo.vercel.app), best on a computer: the client's phone and the back-office side by side, with hints at the moments where the story crosses sides. Or start from the bank's page at [neon-bank-landing.vercel.app](https://neon-bank-landing.vercel.app) and throw a coin into the phone.

> **Everything here is synthetic.** NEON BANK is not a real bank. Every person, document, address, e-mail and number in the apps, fixtures and pictures is invented (`example.com` addresses, documents marked SPECIMEN). Nothing is sent anywhere: the apps keep their data in the page's memory.

![The demo: the client's phone beside the back-office; the operator has asked for the face check again and the phone says so](docs/images/demo.png)

![The bank's page: coins of six currencies around the phone, to be thrown into it](docs/images/landing.png)

## What is in it

| App | What it shows | Live | Run | Port |
|---|---|---|---|---|
| **Demo** (`apps/demo`) | The whole story in one page: the client sends an application on the phone, the operator asks for a part again, the client sends it again, the operator verifies and the bank opens; then a large payment from a contact trips the bank's monitoring, the operator asks where the money came from, the client answers, the operator decides. Hints at the moments where the story crosses sides. | [neon-bank-demo.vercel.app](https://neon-bank-demo.vercel.app) | `pnpm --filter @neon/demo dev` | 5176 |
| **Back-office** (`apps/backoffice`) | The operator's queue (filters, search, pages) and the application screen: every document in sight, three checks with reasons, history, the decision bar. Alerts from the bank's monitoring: one case per account and rule, beside what the bank knows from the verification; the operator asks for the source of funds, restricts the account or lifts the restriction. Twelve tricky example applications or 120 generated ones. | [neon-bank-backoffice.vercel.app](https://neon-bank-backoffice.vercel.app) | `pnpm --filter @neon/backoffice dev` | 5175 |
| **Client** (`apps/client`) | Registration and identity verification on the phone: document scan, face check, personal details, AML questions, address with proof, review, the bank's answer. Then the bank: Home, Add Money, Send, Request, the card (details, freeze, a limit), Spending, History, Profile; the bank's questions and a restriction, with Contact Support. | [neon-bank-client.vercel.app](https://neon-bank-client.vercel.app) | `pnpm --filter @neon/client dev` | 5174 |
| **Landing** (`apps/landing`) | The bank's page: coins of six currencies one can throw into the phone, an ID that turns in the hand, a card that freezes under real-time ice, a month of spending in stacks of coins, a loupe over the operator's desk. three.js and WebGL around the kit's own components. | [neon-bank-landing.vercel.app](https://neon-bank-landing.vercel.app) | `pnpm --filter @neon/landing dev` | 5177 |
| **Kit playground** (`packages/ui`) | Every component in both themes and three densities. | — | `pnpm --filter @neon/ui dev` | 5173 |

Nobody has to type: the demo and the client fill any screen with invented data (Fill This Screen, Auto-fill) and jump to its later parts. The client alone also switches the server's answers (Success, Error, No response), and the back-office alone how many applications it holds.

On the phone: identity verification, then the bank it opens.

<table>
  <tr>
    <td width="25%"><img src="docs/images/client-scan.png" alt="Identity verification on the phone: the scanner finds a specimen ID card and takes the photo itself"></td>
    <td width="25%"><img src="docs/images/bank-home.png" alt="The bank on the phone: Home with the card, the actions Add Money, Send and Request, requests and history"></td>
    <td width="25%"><img src="docs/images/bank-send.png" alt="Send Money: $200.00 to a contact, with the most one transfer can be and its fee"></td>
    <td width="25%"><img src="docs/images/bank-card.png" alt="The Card tab: an invented card number, the expiry and the CVV on the card, freeze and the monthly limit"></td>
  </tr>
</table>

The back-office: the queue, an application, and an alert from the bank's monitoring.

![The back-office queue: the applications in review, the newest first, what was found in each and how long each has waited](docs/images/queue.png)

![The application screen: every document in sight, findings marked in their rows, three checks each with Approve or Reject, the history and the decision bar](docs/images/application.png)

![Monitoring in the demo: a $2,000.00 payment from another customer opened an alert; the client has answered on the phone, and the operator sees what happened, the account and its history](docs/images/alert.png)

The pictures are made by `pnpm shots` (`tools/shots`) from the live sites, at device scale 2.

## How it is built

```mermaid
flowchart LR
  tokens["<b>@neon/tokens</b><br/>colour, shape, type<br/>as scripts with checks"]
  ui["<b>@neon/ui</b><br/>the kit: shadcn/ui on Base UI,<br/>styled only with tokens"]
  case["<b>@neon/case</b><br/>the application and the account:<br/>types, transitions, monitoring"]
  client["<b>apps/client</b><br/>KYC on the phone"]
  backoffice["<b>apps/backoffice</b><br/>the operator's console"]
  demo["<b>apps/demo</b><br/>both, over one store"]
  landing["<b>apps/landing</b><br/>the bank's page, in 3D"]
  tokens --> ui
  ui --> client
  ui --> backoffice
  case --> client
  case --> backoffice
  client --> demo
  backoffice --> demo
  client --> landing
```

- **Tokens** (`packages/tokens`): 53 colour roles in two themes (dark first, as the brand; light derived), densities S / M / L, ten type roles, glass surfaces. The value scripts write DTCG JSON and CSS variables and **fail the build on the first broken rule**: contrast on every surface a colour can sit on, hue difference for states contrast cannot tell apart, the 4 px grid, S < M < L in every size. 545 checks.
- **Kit** (`packages/ui`): shadcn/ui on Base UI, every library file restyled with tokens only and marked at the top with what changed. No hex, no px radius, no raw shadow in components or screens.
- **Case model** (`packages/case`): one application type, the four statuses and the only transitions allowed between them, reference data and twelve synthetic examples with edge cases (a very long name, an expired document, a date of birth that makes the client 18 today). The account: money in integer cents, the balance derived from the ledger, one pure `move` for every change, invented card and account numbers that fail Luhn and ABA, and the bank's monitoring rules with their reviews. Every rule has a self-test that breaks it on purpose.
- **Apps**: Vite, React 19, TypeScript, Tailwind v4, built only from the kit. pnpm workspaces and Turborepo hold them together.

More: [docs/architecture.md](docs/architecture.md) (the machinery), [docs/rules.md](docs/rules.md) (tokens, components, screens, forms).

## How it is checked

```sh
pnpm install
pnpm check            # token rules, types, self-tests of the model and the screens, lint, builds
pnpm check:browser    # headless Chrome: every case at six widths, every state, keyboard, real mouse and key events
```

- `pnpm check` runs the token scripts (545 rules), TypeScript, the self-tests of the case model, the queue, the application screen and the landing, and ESLint in every app and the kit. It runs in [GitHub Actions](.github/workflows/check.yml) on every push and pull request.
- `pnpm check:browser` drives the production builds in headless Chrome over the DevTools protocol, without a test framework: 2,078 checks of the application screen (nothing past an edge, nothing moves when a state changes, every outcome of the three checks), 69 of the queue, 46 of the demo's whole loop, 26 of its hints, and 411 of the client's flow and bank. Chrome comes from `CHROME_PATH` or its usual place; pictures land in `tools/check/out`. `pnpm check:browser backoffice` runs one app's checks. The landing is not covered by them yet: its sums, stacks and physics have a self-test, the page itself was checked by hand.

## Requirements

Node.js 24 (`.nvmrc`) and pnpm 12 through Corepack (`corepack enable`; the version comes from `packageManager` in `package.json`).
