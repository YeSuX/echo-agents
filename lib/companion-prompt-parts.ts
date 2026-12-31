import { DIRECTORY_MARKDOWN } from "@/data/support-resources"
import { AGENT_PROMPTS, renderPrivacyPrinciples } from "@/lib/agent-prompt-config"

export { CRISIS_PROTOCOL } from "@/lib/safety/constants"

export const ROLE_IDENTITY = AGENT_PROMPTS.companion.identity
export const HARD_PROHIBITIONS = AGENT_PROMPTS.companion.prohibitions
export const MYTH_CORRECTIONS = AGENT_PROMPTS.companion.myths
export const TRAUMA_INFORMED = AGENT_PROMPTS.companion.traumaInformed
export const IBSV_TYPES = AGENT_PROMPTS.companion.violenceTypes
export const OUTPUT_FORMAT = AGENT_PROMPTS.companion.outputFormat
export const LEARN_GUIDE = AGENT_PROMPTS.companion.learnGuide

export const SUPPORT_RESOURCES_TEXT = `## 支持资源（按需求选择 1–2 个）
仅使用下列机构和联系方式，不从历史消息、用户提供的联系人或记忆中补充。不要虚构服务时间或承诺结果。
尊重用户是否想听建议。除紧急情况外，寻求真人个案支援或心理咨询转介时优先提供如荧微信，人工下架优先给如荧邮箱。需要法律咨询时直接给出千千 NetForHer 的电话、服务时间和邮箱，无需中间转介。按用户的无障碍、心理或其他需要匹配其余资源。
用户想移除网上的内容时，若还不知道平台，只询问平台名称，不要求链接、账号或影像；已说明平台就直接引导至对应的自助包示例，不重复追问。不把示例说成经审核的正式文书。删除对话记录不属于影像下架需求。
${DIRECTORY_MARKDOWN}`

export const PRIVACY_PRINCIPLES = renderPrivacyPrinciples()
