import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { RESOURCE_DIRECTORY, SUPPORT_RESOURCES, formatContact } from "../data/support-resources"
import { TAKEDOWN_EXAMPLES } from "../data/takedown-platforms"
import { deriveSelfHelpFromConversation, mergeSelfHelpDeduped } from "../lib/derive-self-help"
import { detectIntent, selfHelpIdsForIntents } from "../lib/intent-detect"
import { getChatSystemPrompt } from "../lib/companion-chat-prompt"
import { takedownGuidance } from "../lib/support-recommendations"
import { CRISIS_FIXED_RESPONSE } from "../lib/safety/constants"

test("public download, safety response and both AI modes use the updated directory", () => {
  assert.equal(SUPPORT_RESOURCES.length, 7)
  assert.equal(readFileSync("public/self-help/legal-directory.md", "utf8").trim(), RESOURCE_DIRECTORY)
  assert.match(CRISIS_FIXED_RESPONSE, /12356/)
  for (const mode of ["guest", "companion"] as const) {
    const prompt = getChatSystemPrompt({ mode, guestId: "1", routingContext: "我需要律师" })
    for (const contact of SUPPORT_RESOURCES) assert.ok(prompt.includes(formatContact(contact)))
    assert.doesNotMatch(prompt, /橙律师|chenglvshi365/)
    assert.ok(prompt.includes("rayinhelp") && prompt.includes("rayinsupport@proton.me"))
    assert.ok(prompt.includes("只询问平台名称"))
  }
})

for (const [platform, slug] of [
  ["小红书", "cn"], ["IG", "meta"], ["X", "x"], ["抖音国际版", "tiktok"],
  ["Telegram", "telegram"], ["域名注册商", "website"],
]) {
  test(`matches ${platform} in a follow-up and provides a downloadable draft`, () => {
    const text = "我想下架照片\n" + platform
    const expected = "takedown-" + slug
    const ids = selfHelpIdsForIntents(detectIntent(text), text)
    assert.deepEqual(ids.filter(id => id.startsWith("takedown-")), [expected])
    const items = mergeSelfHelpDeduped(deriveSelfHelpFromConversation("下架"), deriveSelfHelpFromConversation(text))
    assert.deepEqual(items.slice(0, 2).map(i => i.id), ["legal-directory", expected])
    assert.equal(items.filter(i => i.id === "legal-directory").length, 1)
    assert.ok(!items.some(i => i.id === "takedown-letter"))
    assert.ok(readFileSync("public" + items[1].href, "utf8").includes("未经法务审核"))
    assert.ok(takedownGuidance(text).includes(items[1].href))
  })
}

test("platform mentions alone and deletion of chat history are not takedown requests", () => {
  for (const text of ["Telegram 取证", "在 IG 上怎么删除聊天记录", "如何删除我的对话？"]) {
    assert.ok(!detectIntent(text).includes("takedown"))
    assert.ok(!deriveSelfHelpFromConversation(text).some(item => item.id.startsWith("takedown-")))
  }
  assert.deepEqual(selfHelpIdsForIntents(detectIntent("我要下架"), "我要下架"), ["takedown-letter"])
  assert.equal(TAKEDOWN_EXAMPLES.length, 6)
  assert.match(takedownGuidance("我要下架"), /内容出现在哪个平台/)
  assert.equal(takedownGuidance("如何删除我的对话"), "")
})
