/*
 * The back-office: the queue, the application screen at `?case=NB-…`, the alerts
 * at `?alerts` and one at `?alert=RV-…`. No network, nothing stored but the choice of data and the queue's view for
 * the tab. What stands in for the server is in `prototype.tsx`.
 * `store`: the demo's one store, where the phone's applications arrive.
 */
import type { Store } from "@neon/case"
import { OPERATORS } from "@neon/case/examples"
import { ApplicationScreen } from "./application/application-screen.tsx"
import { CaseProvider } from "./application/case.tsx"
import { Opening } from "./application/opening.tsx"
import { useSearch } from "./navigation.ts"
import { PrototypeStrip, ServerProvider, useHeld, useTime } from "./prototype.tsx"
import { QueueScreen } from "./queue/queue-screen.tsx"
import { AlertScreen } from "./alerts/alert-screen.tsx"
import { AlertsScreen } from "./alerts/alerts-screen.tsx"

export function App({ store }: { store?: Store } = {}) {
  return (
    <ServerProvider store={store}>
      {/* Where the back-office begins: a new page opens there (navigation.ts). */}
      <div data-backoffice-top>
        <PrototypeStrip />
        <Page />
      </div>
    </ServerProvider>
  )
}

function Page() {
  const held = useHeld()
  const { now, clock } = useTime()
  const search = new URLSearchParams(useSearch())
  // Alerts: the second section, and one alert.
  const alert = search.get("alert")
  if (alert !== null) return <AlertScreen key={alert} id={alert} />
  if (search.has("alerts")) return <AlertsScreen />
  const id = search.get("case")
  if (id === null) return <QueueScreen key="queue" />
  const application = held.find((a) => a.id === id)
  if (!application) return <QueueScreen key={`missing-${id}`} missing={id} />
  return (
    <Opening key={id} id={application.id}>
      <CaseProvider application={application} now={now} clock={clock} operator={OPERATORS[0]!}>
        <ApplicationScreen />
      </CaseProvider>
    </Opening>
  )
}
