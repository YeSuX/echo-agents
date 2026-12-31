import { getSelfHelpEntryById } from "@/data/self-help-catalog"
import { takedownIds } from "@/data/takedown-platforms"
import { asksForTakedown } from "@/lib/intent-detect"
import { NET_FOR_HER } from "@/data/support-resources"
import { ORGANIZATION } from "@/data/organization"

// Prior turns may still contain a withdrawn referral. Never repeat it in a new reply.
export function mentionsRetiredReferral(text: string) {
  return /橙律师|chenglvshi365/i.test(text.normalize("NFKC").replace(/[\s*_`\u200b-\u200d]/g, ""))
}

export function currentLegalReferral() {
  return `如需个案支援，可先通过微信 ${ORGANIZATION.supportWeChat} 联系如荧。法律咨询可以直接联系${NET_FOR_HER.label}，电话 ${NET_FOR_HER.phone}（${NET_FOR_HER.hours}），邮箱 ${NET_FOR_HER.email}。`
}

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
