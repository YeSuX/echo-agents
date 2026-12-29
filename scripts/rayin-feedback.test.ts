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
