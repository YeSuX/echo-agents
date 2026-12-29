import copy from "./support.zh-CN.json"
import { ORGANIZATION } from "./organization"

export const SUPPORT_RESOURCES = copy.contacts.map(contact => ({
  ...contact,
  href: contact.phone ? `tel:${contact.phone}` : `mailto:${contact.email}`,
}))

function requiredPhone(id: string) {
  const contact = SUPPORT_RESOURCES.find(item => item.id === id)
  if (!contact?.phone) throw new Error(`Missing phone for ${id}`)
  return { ...contact, phone: contact.phone }
}

const national = requiredPhone("national")
export const CRISIS_HOTLINE = national.phone
export const CRISIS_HOTLINE_LABEL = national.label
export const LEGAL_CONTACT = requiredPhone("legal")
export const RAYIN_REFERRAL = `${copy.referral} · ${copy.wechat} ${ORGANIZATION.supportWechat}`
export const RAYIN_REMOVAL = `${copy.removal} · ${ORGANIZATION.supportEmail}`
export const RAYIN_SUPPORT = [RAYIN_REFERRAL, RAYIN_REMOVAL].join("\n\n")

export function formatContact(contact: (typeof SUPPORT_RESOURCES)[number]) {
  return [contact.label, contact.phone, contact.hours, contact.email].filter(Boolean).join(" · ")
}

export const RESOURCE_DIRECTORY = [
  `## ${copy.special}`, RAYIN_SUPPORT, `## ${copy.map}`,
  SUPPORT_RESOURCES.map(contact => `- ${formatContact(contact)}`).join("\n"),
].join("\n\n")
