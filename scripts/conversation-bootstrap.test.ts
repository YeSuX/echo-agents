import { afterEach, expect, mock, spyOn, test } from "bun:test"
import feedback from "../data/beta-feedback.zh-CN.json"
import { loadConversationPreferences } from "../lib/conversation-preferences-loader"

const missingSession = () => Response.json({
  code: "SESSION_REQUIRED",
  error: "Conversation session is unavailable; reload the page",
}, { status: 401 })

afterEach(() => mock.restore())

test("a missing account session refreshes and rechecks account preferences once", async () => {
  const request = spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(missingSession())
    .mockResolvedValueOnce(Response.json({ historyEnabled: true }))
  const refresh = mock(async () => {
    expect(request).toHaveBeenCalledTimes(1)
    return "synthetic-token"
  })
  const preferences = await loadConversationPreferences("fixture", true, refresh)
  expect(refresh).toHaveBeenCalledTimes(1)
  expect(request.mock.calls.map(([url]) => url)).toEqual(Array(2).fill("/api/me/conversation-preferences"))
  expect(preferences.historyEnabled).toBe(true)
  expect(request).toHaveBeenCalledTimes(2)
})

for (const token of [null, "synthetic-token"]) {
  test(`a persistent missing session stays blocked with token available: ${Boolean(token)}`, async () => {
    const request = spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(missingSession())
      .mockResolvedValueOnce(missingSession())
    const refresh = mock(async () => token)
    await expect(loadConversationPreferences("fixture", true, refresh)).rejects.toThrow(feedback.sessionRequired)
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(request.mock.calls.map(([url]) => url)).toEqual(Array(token ? 2 : 1).fill("/api/me/conversation-preferences"))
  })
}

test("two WebKit network failures surface a localized error and stop retrying", async () => {
  const request = spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Load failed"))
  const refresh = mock(async () => null)
  await expect(loadConversationPreferences("fixture", true, refresh)).rejects.toThrow(feedback.networkFailure)
  expect(request).toHaveBeenCalledTimes(2)
  expect(refresh).not.toHaveBeenCalled()
})
