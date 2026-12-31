import { asksForTakedown } from "@/lib/intent-detect"
import { takedownIds } from "@/data/takedown-platforms"
import {
  SELF_HELP_CATALOG,
  SUPPORT_MAP,
  type SelfHelpCatalogEntry,
} from "@/data/self-help-catalog"

export type SelfHelpPanelItem = {
  id: string
  title: string
  description: string
  href: string
}

export function deriveSelfHelpFromConversation(
  fullText: string,
): SelfHelpPanelItem[] {
  const lower = fullText.toLowerCase()
  const letters = asksForTakedown(fullText) ? takedownIds(fullText) : []
  const seen = new Set<string>()
  const out: SelfHelpPanelItem[] = []
  for (const item of SELF_HELP_CATALOG) {
    const hit = letters.includes(item.id) || item.triggers.some((kw) =>
      lower.includes(kw.toLowerCase()),
    )
    if (hit && !seen.has(item.id)) {
      seen.add(item.id)
      out.push({
        id: item.id,
        title: item.title,
        description: item.description,
        href: item.href,
      })
    }
  }
  return out
}

export function catalogEntryToPanelItem(
  e: SelfHelpCatalogEntry,
): SelfHelpPanelItem {
  return {
    id: e.id,
    title: e.title,
    description: e.description,
    href: e.href,
  }
}

export function mergeSelfHelpDeduped(
  a: readonly SelfHelpPanelItem[],
  b: readonly SelfHelpPanelItem[],
): SelfHelpPanelItem[] {
  const seen = new Set<string>()
  const out: SelfHelpPanelItem[] = []
  for (const x of [...a, ...b]) {
    if (seen.has(x.id)) continue
    seen.add(x.id)
    out.push(x)
  }
  return out
}

/** Keep the directory pinned and move selected examples above general guides. */
export function orderedSelfHelp(items: readonly SelfHelpPanelItem[], defaults: readonly SelfHelpPanelItem[] = []) {
  const combined = mergeSelfHelpDeduped(items, defaults)
  const examples = combined.filter(item => item.id.startsWith("takedown-") && item.id !== "takedown-letter")
  const rest = combined.filter(item => !examples.length || !item.id.startsWith("takedown-"))
  return mergeSelfHelpDeduped([catalogEntryToPanelItem(SUPPORT_MAP), ...examples], rest)
}
