/*
 * The account the verdict opened, on a verified application: when it opened, the balance, the card,
 * a restriction, the last transactions, and the bank's alerts on it with links. Shown only once there is an account;
 * the operator reads it, decisions on it are made on the alert's screen.
 */
import { balance, formatMoney, type Application } from "@neon/case"
import { Badge } from "@neon/ui/components/badge"
import { Card, CardContent, CardTitle } from "@neon/ui/components/card"
import { DetailList } from "@neon/ui/components/detail-list"
import { cardInWords, LastTransactions, OpenOrRestricted } from "../account.tsx"
import { alertLink, REVIEW_STATUS, ruleLabel } from "../alerts/alerts.ts"
import { useAccounts } from "../prototype.tsx"
import { TextLink } from "../shell.tsx"
import { formatMoment } from "./view.ts"

export function AccountPanel({ application }: { application: Application }) {
  const { accounts } = useAccounts()
  const account = application.status === "verified" ? accounts.find((a) => a.owner === application.email) : undefined
  if (!account) return null
  return (
    <Card as="section" aria-labelledby="account-title">
      <CardContent className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle as="h2" id="account-title">The account this opened</CardTitle>
        <OpenOrRestricted account={account} />
      </CardContent>
      <CardContent className="flex flex-col gap-3">
        <DetailList
          inline
          items={[
            ["Opened", account.openedAt ? formatMoment(account.openedAt) : "—"],
            ["Balance", formatMoney(balance(account))],
            ["Card", cardInWords(account)],
          ]}
        />
        {account.reviews.length > 0 && (
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-semibold">Alerts</h3>
            <ul className="flex flex-col gap-1 text-sm">
              {[...account.reviews].reverse().map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-2">
                  <TextLink href={alertLink(r)}>{ruleLabel(r)}</TextLink>
                  <Badge variant={REVIEW_STATUS[r.status].tone}>{REVIEW_STATUS[r.status].label}</Badge>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-semibold">Last transactions</h3>
          {account.ledger.length === 0 ? <p className="text-sm text-fg-secondary">None yet.</p> : <LastTransactions account={account} most={5} />}
        </div>
      </CardContent>
    </Card>
  )
}
