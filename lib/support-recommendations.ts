import { getSelfHelpEntryById } from "@/data/self-help-catalog"
import { takedownIds } from "@/data/takedown-platforms"
import { asksForTakedown } from "@/lib/intent-detect"

// Supply trusted catalog links only. Do not copy user text into the system prompt.
export function takedownGuidance(context: string) {
  if (!asksForTakedown(context)) return ""
  const ids = takedownIds(context)
  if (ids.includes("takedown-letter")) {
    return "如本轮需要下架且用户尚未说明平台，先问“内容出现在哪个平台？只说平台名就好。”若不便说明，可自行[选择平台](/self-help/takedown-template.html)。"
  }
  const examples = ids.map(getSelfHelpEntryById).flatMap(item => item ? [`[${item.title}](${item.href})`] : [])
  return `如果用户仍需要下架，按实际提到的平台提供对应的参考草稿链接，不要猜测其他网址或询问私密细节。可用链接：${examples.join("、")}`
}
