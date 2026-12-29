import { afterEach, expect, mock, spyOn, test } from "bun:test"
import { createConversationFetch } from "../lib/conversation-session"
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

const verificationFailure = (withBody = true) => new Response(
  withBody ? JSON.stringify({ code: "SESSION_REQUIRED" }) : null,
  { status: 401, headers: { "x-clerk-auth-reason": "jwk-kid-mismatch" } },
)

test("account reads refresh once even when Clerk rejects before the JSON handler", async () => {
  const request = spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(verificationFailure(false))
    .mockResolvedValueOnce(Response.json({ historyEnabled: true }))
  const preferences = await loadConversationPreferences("account", true, async () => "fresh-token")
  expect(preferences.historyEnabled).toBe(true)
  expect(request).toHaveBeenCalledTimes(2)
  const headers = new Headers(request.mock.calls[1][1]?.headers)
  expect(headers.get("authorization")).toBe("Bearer fresh-token")
  expect(headers.get("x-conversation-owner")).toBe("account")
})

test("persistent mismatches stay isolated from visitor storage and can be retried manually", async () => {
  const request = spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(verificationFailure())
    .mockResolvedValueOnce(verificationFailure())
    .mockResolvedValueOnce(Response.json({ historyEnabled: true }))
  const refresh = mock(async () => "fresh-token")
  await expect(loadConversationPreferences("account", true, refresh)).rejects.toThrow(feedback.accountVerificationUnavailable)
  expect(request).toHaveBeenCalledTimes(2)
  expect(refresh).toHaveBeenCalledTimes(1)
  expect((await loadConversationPreferences("account", true, refresh)).historyEnabled).toBe(true)
  expect(request.mock.calls.map(([url]) => url)).toEqual(Array(3).fill("/api/me/conversation-preferences"))
})

test("an unstructured 401 never replays a mutation or changes visitor identity", async () => {
  const request = spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(verificationFailure(false))
    .mockResolvedValueOnce(verificationFailure(false))
  const refresh = mock(async () => "fresh-token")
  const account = createConversationFetch("account", refresh)
  const visitor = createConversationFetch("visitor", refresh)
  expect((await account("/api/chat", { method: "POST", body: "{}" })).status).toBe(401)
  expect((await visitor("/api/conversations")).status).toBe(401)
  expect(request).toHaveBeenCalledTimes(2)
  expect(refresh).not.toHaveBeenCalled()
})
