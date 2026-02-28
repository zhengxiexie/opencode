import { useDialog } from "@tui/ui/dialog"
import { DialogSelect } from "@tui/ui/dialog-select"
import { useRoute } from "@tui/context/route"
import { createMemo, createResource, onMount } from "solid-js"
import { Locale } from "@/util/locale"
import { useTheme } from "../context/theme"
import { useSDK } from "../context/sdk"
import { createDebouncedSignal } from "../util/signal"
import path from "path"
import type { GlobalSession } from "@opencode-ai/sdk/v2"

function project(s: GlobalSession) {
  return s.project?.name ?? (s.project ? path.basename(s.project.worktree) : "unknown")
}

export function DialogSessionListAll() {
  const dialog = useDialog()
  const route = useRoute()
  const { theme } = useTheme()
  const sdk = useSDK()

  const [search, setSearch] = createDebouncedSignal("", 150)

  const [sessions] = createResource(
    () => search() || "__initial__",
    async (query) => {
      const q = query === "__initial__" ? undefined : query
      const result = await sdk.client.session.listGlobal({ roots: true, search: q, limit: 50 })
      return result.data ?? []
    },
  )

  const currentSessionID = createMemo(() => (route.data.type === "session" ? route.data.sessionID : undefined))

  const options = createMemo(() => {
    const items = sessions() ?? []
    const today = new Date().toDateString()
    return items
      .toSorted((a, b) => b.time.updated - a.time.updated)
      .map((x) => {
        const date = new Date(x.time.updated)
        let category = date.toDateString()
        if (category === today) category = "Today"
        const name = project(x)
        return {
          title: x.title,
          description: name,
          value: x.id,
          category,
          footer: Locale.time(x.time.updated),
        }
      })
  })

  onMount(() => {
    dialog.setSize("large")
  })

  return (
    <DialogSelect
      title="All Sessions"
      options={options()}
      skipFilter={true}
      current={currentSessionID()}
      onFilter={setSearch}
      onSelect={(option) => {
        route.navigate({
          type: "session",
          sessionID: option.value,
        })
        dialog.clear()
      }}
    />
  )
}
