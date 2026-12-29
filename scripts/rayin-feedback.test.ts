import { readFileSync } from "node:fs"
import { withVerifiedReferral } from "../lib/support-referral"
import { RESOURCE_DIRECTORY, SUPPORT_RESOURCES } from "../data/support-resources"
import copy from "../data/support.zh-CN.json"
import { expect, test } from "bun:test"
import { deriveSelfHelpFromConversation } from "../lib/derive-self-help"
import { SUPPORT_RESOURCES_TEXT } from "../lib/companion-prompt-parts"

test("the resource map is first even before the first message", () => {
  expect(deriveSelfHelpFromConversation("")[0]?.id).toBe("legal-directory")
})

test("the seven contacts include the national hotline and direct legal referral", () => {
  expect(SUPPORT_RESOURCES).toHaveLength(7)
  expect(SUPPORT_RESOURCES[0].href).toBe("tel:12356")
  expect(SUPPORT_RESOURCES_TEXT).toContain("gongyilvshi@woman-legalaid.org.cn")
  expect(SUPPORT_RESOURCES_TEXT).toContain("rayinhelp")
})

test("downloadable resources stay in sync with the live directory", () => {
  expect(readFileSync("public/self-help/legal-directory.md", "utf8").trim()).toBe(RESOURCE_DIRECTORY)
  expect(deriveSelfHelpFromConversation(copy.legalRequests[0])[0].href).toBe("/resources")
})

test("requests receive the relevant service while an explicit decline is respected", () => {
  const answer = "I'm here."
  const legal = withVerifiedReferral(answer, copy.legalRequests[1])
  expect(legal).toContain("rayinhelp")
  expect(legal.indexOf("rayinhelp")).toBeLessThan(legal.indexOf("NetForHer"))
  expect(legal).toContain("010-84833276")
  expect(legal).toContain("gongyilvshi@woman-legalaid.org.cn")
  expect(withVerifiedReferral(legal, copy.legalRequests[1])).toBe(legal)
  expect(withVerifiedReferral(answer, copy.declines[0] + copy.legalRequests[0])).toBe(answer)
  expect(withVerifiedReferral(answer, copy.referralRequests[0])).toContain("rayinhelp")
  expect(withVerifiedReferral(answer, copy.removalRequests[0])).toContain("rayinsupport@proton.me")
})

test("contact-only requests always put Rayin before a complete legal referral", () => {
  const request = "\u8bf7\u7b80\u77ed\u544a\u8bc9\u6211" + copy.legalRequests[1] + "\u7684\u8054\u7cfb\u65b9\u5f0f\u3002"
  const reversed = "NetForHer 010-84833276 gongyilvshi@woman-legalaid.org.cn, rayinhelp"
  const answer = withVerifiedReferral(reversed, request)
  expect(answer.indexOf("rayinhelp")).toBeLessThan(answer.indexOf("NetForHer"))
  expect(answer.match(/rayinhelp/g)).toHaveLength(1)
  expect(answer).toContain("010-84833276")
  expect(answer).toContain("gongyilvshi@woman-legalaid.org.cn")
  expect(withVerifiedReferral(answer, request)).toBe(answer)
})

test("contact lookups use the requested service even when the model suggests a retired channel", () => {
  const suffix = "\u7684\u8054\u7cfb\u65b9\u5f0f"
  const removal = withVerifiedReferral("chenglvshi365", copy.removalRequests[5] + suffix)
  expect(removal).toContain("rayinsupport@proton.me")
  expect(removal).not.toContain("NetForHer")
  expect(removal).not.toContain("chenglvshi365")
  const referral = copy.referralRequests[0] + suffix
  expect(withVerifiedReferral("Unverified", referral)).not.toContain("Unverified")
  expect(withVerifiedReferral("Unverified", referral)).toContain("rayinhelp")
  expect(withVerifiedReferral("Keep the other steps", referral + " and next steps")).toContain("Keep the other steps")
  expect(withVerifiedReferral("Understood", copy.declines[0] + referral)).toBe("Understood")
})
