import { asksForTakedown } from "@/lib/intent-detect"
import { takedownIds, TAKEDOWN_EXAMPLES } from "@/data/takedown-platforms"
import {
  SELF_HELP_CATALOG,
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
    const hit = item.id === "legal-directory" || letters.includes(item.id) || item.triggers.some((kw) =>
      lower.includes(kw.toLowerCase()),
    )
    if (hit && !seen.has(item.id)) {
      seen.add(item.id)
      out.push(catalogEntryToPanelItem(item))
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
  // Keep the directory first. When a platform is known, replace the generic picker.
  const examples = out.filter(item => TAKEDOWN_EXAMPLES.some(example => item.id === example.id))
  if (!examples.length) return out
  const other = out.filter(item => item.id !== "takedown-letter" && !examples.includes(item))
  const index = other[0]?.id === "legal-directory" ? 1 : 0
  other.splice(index, 0, ...examples)
  return other
}
