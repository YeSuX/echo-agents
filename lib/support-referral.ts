import { ORGANIZATION } from "@/data/organization"
import { formatContact, LEGAL_CONTACT, RAYIN_REFERRAL, RAYIN_REMOVAL } from "@/data/support-resources"
import copy from "@/data/support.zh-CN.json"

const legal = formatContact(LEGAL_CONTACT)
const directReferral = [RAYIN_REFERRAL, legal].join("\n\n")

// Match the whole request so a second question or disclosure is never discarded.
function contactOnlyReply(request: string) {
  const text = request.replace(/\s+/g, "").replace(/[.?!\u3002\uff1f\uff01]+$/, "")
  for (const suffix of copy.contactSuffixes) {
    if (!text.endsWith(suffix)) continue
    const subject = text.slice(0, -suffix.length)
    const asksFor = (terms: string[]) => terms.some(term =>
      copy.contactPrefixes.some(prefix => subject === prefix + term.toLowerCase()),
    )
    if (asksFor(copy.legalRequests)) return directReferral
    if (asksFor(copy.referralRequests)) return RAYIN_REFERRAL
    if (asksFor(copy.removalRequests)) return RAYIN_REMOVAL
  }
}

export function hasRetiredReferral(text: string) {
  return /\u6a59\u5f8b\u5e08|chenglvshi365/i.test(text.normalize("NFKC").replace(/[\s*_\u200b-\u200d]/g, ""))
}

// Old turns can bring retired recommendations back into the model context.
// Apply this only to new output, after the existing safety checks.
export function withVerifiedReferral(answer: string, lastUser: string) {
  const request = lastUser.toLowerCase()
  const lookup = contactOnlyReply(request)
  if (lookup) return lookup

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
