import { ORGANIZATION } from "@/data/organization"
import { formatContact, LEGAL_CONTACT, RAYIN_REFERRAL, RAYIN_REMOVAL } from "@/data/support-resources"
import copy from "@/data/support.zh-CN.json"

const legal = formatContact(LEGAL_CONTACT)
const directReferral = [RAYIN_REFERRAL, legal].join("\n\n")

export function hasRetiredReferral(text: string) {
  return /\u6a59\u5f8b\u5e08|chenglvshi365/i.test(text.normalize("NFKC").replace(/[\s*_\u200b-\u200d]/g, ""))
}

// Old turns can bring retired recommendations back into the model context.
// Apply this only to new output, after the existing safety checks.
export function withVerifiedReferral(answer: string, lastUser: string) {
  const request = lastUser.toLowerCase()
  const matches = (terms: string[]) => terms.some(term => request.includes(term.toLowerCase()))
  if (hasRetiredReferral(answer)) return directReferral
  if (matches(copy.declines)) return answer

  const wantsLegal = matches(copy.legalRequests)
  const prefix = []
  if ((wantsLegal || matches(copy.referralRequests)) && !answer.includes(ORGANIZATION.supportWechat)) {
    prefix.push(RAYIN_REFERRAL)
  }
  if (matches(copy.removalRequests) && !answer.includes(ORGANIZATION.supportEmail)) {
    prefix.push(RAYIN_REMOVAL)
  }
  if (wantsLegal && !(answer.includes(LEGAL_CONTACT.phone) && LEGAL_CONTACT.email && answer.includes(LEGAL_CONTACT.email))) {
    prefix.push(legal)
  }
  return [...prefix, answer].join("\n\n")
}
