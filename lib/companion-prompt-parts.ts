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
  copy.special,
  RAYIN_SUPPORT,
  ...SUPPORT_RESOURCES.map(contact => `- ${formatContact(contact)} (${contact.href})`),
].join("\n")

export const PRIVACY_PRINCIPLES = renderPrivacyPrinciples()
