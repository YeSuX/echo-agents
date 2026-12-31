import copy from "@/data/support.zh-CN.json"
import { RAYIN_SUPPORT, formatContact, SUPPORT_RESOURCES } from "@/data/support-resources"
import { AGENT_PROMPTS, renderPrivacyPrinciples } from "@/lib/agent-prompt-config"

export { CRISIS_PROTOCOL } from "@/lib/safety/constants"

export const ROLE_IDENTITY = AGENT_PROMPTS.companion.identity
export const HARD_PROHIBITIONS = AGENT_PROMPTS.companion.prohibitions
export const MYTH_CORRECTIONS = AGENT_PROMPTS.companion.myths
export const TRAUMA_INFORMED = AGENT_PROMPTS.companion.traumaInformed
export const IBSV_TYPES = AGENT_PROMPTS.companion.violenceTypes
export const OUTPUT_FORMAT = AGENT_PROMPTS.companion.outputFormat
export const LEARN_GUIDE = AGENT_PROMPTS.companion.learnGuide

export const SUPPORT_RESOURCES_TEXT = [
  copy.policy,
  "用户想移除网上的内容时，若还不知道平台，只询问平台名称，不要求链接、账号或影像。已说明平台时直接引导至对应的自助包示例，不重复追问。示例未经法务审核，不是正式文书。删除聊天记录不属于影像下架需求。",
  copy.special,
  RAYIN_SUPPORT,
  ...SUPPORT_RESOURCES.map(contact => `- ${formatContact(contact)} (${contact.href})`),
].join("\n")

export const PRIVACY_PRINCIPLES = renderPrivacyPrinciples()
