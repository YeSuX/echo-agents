import { expect, test } from "@playwright/test"
import feedback from "../data/beta-feedback.zh-CN.json"

const baseUrl = process.env.CHAT_TEST_BASE_URL ?? "http://localhost:3100"
test.use({ channel: process.env.CHAT_TEST_BROWSER_CHANNEL })

for (const path of ["/support", "/guests/1"]) {
  test(`${path} recovers from a missing saved conversation without replaying messages`, async ({ page, context }) => {
    const conversations: string[] = []
    const sends: { conversationId: string; content: string }[] = []
    await context.route("**/api/visitor-session", route => route.fulfill({ json: { historyEnabled: true } }))
    await context.route("**/api/conversations", route => {
      const id = `synthetic-${conversations.length}`
      conversations.push(id)
      return route.fulfill({ status: 201, json: { conversation: { id } } })
    })
    await context.route("**/api/chat", route => {
      sends.push(route.request().postDataJSON())
      return sends.length === 2
        ? route.fulfill({ status: 404, json: { code: "CONVERSATION_NOT_FOUND", error: "Conversation not found" } })
        : route.fulfill({ contentType: "text/event-stream", body: 'data: {"content":"Synthetic reply"}\n\ndata: [DONE]\n\n' })
    })
    await page.goto(baseUrl + path)
    const input = page.getByRole("textbox")
    await input.fill("Earlier turn")
    await input.press("Enter")
    await expect(page.getByText("Synthetic reply", { exact: true })).toBeVisible()
    await input.fill("Rejected turn")
    await input.press("Enter")
    const fresh = page.getByRole("link", { name: feedback.newConversation })
    await expect(fresh).toBeVisible()
    await expect(input).toBeDisabled()
    await expect(page.getByText("Rejected turn", { exact: true })).toBeVisible()
    const opened = context.waitForEvent("page")
    await fresh.click()
    const next = await opened
    const composer = next.getByRole("textbox")
    await expect(composer).toBeEnabled()
    await expect(next.getByText("Earlier turn", { exact: true })).toHaveCount(0)
    expect(sends).toHaveLength(2)
    await composer.fill("Fresh turn")
    await composer.press("Enter")
    await expect(next.getByText("Synthetic reply", { exact: true })).toBeVisible()
    expect(sends.map(({ conversationId, content }) => [conversationId, content])).toEqual([
      ["synthetic-0", "Earlier turn"], ["synthetic-0", "Rejected turn"], ["synthetic-1", "Fresh turn"],
    ])
  })
}

test("temporary network loss during preference loading recovers without manual reload", async ({ page }) => {
  let attempts = 0
  await page.route("**/api/visitor-session", route => ++attempts === 1
    ? route.abort("failed") : route.fulfill({ json: { historyEnabled: true } }))
  await page.goto(baseUrl + "/support")
  await expect(page.getByRole("textbox")).toBeEnabled()
  expect(attempts).toBe(2)
})

test("the login form explains how to recover after an unknown identifier", async ({ page }) => {
  await page.route("**/v1/client/sign_ins**", route => route.fulfill({
    status: 422,
    json: { errors: [{ code: "form_identifier_not_found", message: "Synthetic provider error", meta: { param_name: "identifier" } }] },
  }))
  await page.goto(baseUrl + "/sign-in")
  const identifier = page.locator('input[name="identifier"]')
  await expect(identifier).toHaveAttribute("placeholder", feedback.identifierPlaceholder)
  await identifier.fill("tester@example.invalid")
  const password = page.locator('input[name="password"]')
  if (await password.isVisible()) await password.fill("Synthetic fixture 735!")
  await page.locator("button.cl-formButtonPrimary").click()
  await expect(page.locator("#error-identifier")).toHaveText(feedback.identifierNotFound)
})

test("registration explains username syntax at the point of entry", async ({ page }) => {
  await page.goto(baseUrl + "/sign-up")
  await expect(page.getByText(feedback.signupHint, { exact: true })).toBeVisible()
  await expect(page.locator('input[name="username"]')).toHaveAttribute("placeholder", feedback.usernamePlaceholder)
})

test("a blocked SDK keeps short-screen guidance visible and unlocks chat after retry", async ({ page }) => {
  let blocked = true
  let requests = 0
  await page.clock.install()
  await page.route("**/npm/@clerk/clerk-js*/**", route => blocked ? route.abort() : route.continue())
  await page.route("**/api/visitor-session", route => {
    requests++
    return route.fulfill({ json: { historyEnabled: true } })
  })
  await page.setViewportSize({ width: 390, height: 665 })
  await page.goto(baseUrl + "/support")
  await expect(page.getByText(feedback.unknownPreferences)).toBeVisible()
  await page.clock.fastForward(16_000)
  await expect(page.getByText(feedback.authUnavailable)).toBeVisible()
  const invitationFits = await page.locator('section[aria-labelledby="welcome-heading"] p').evaluate(element => {
    const viewport = element.closest("main")!.parentElement!.getBoundingClientRect()
    const invitation = element.getBoundingClientRect()
    return invitation.top >= viewport.top && invitation.bottom <= viewport.bottom
  })
  expect(invitationFits).toBe(true)
  expect(requests).toBe(0)
  blocked = false
  await page.getByRole("button", { name: feedback.retryPreferences, exact: true }).click()
  await expect(page.getByRole("textbox")).toBeEnabled({ timeout: 15000 })
  expect(requests).toBe(1)
})

test("persistent network failure preserves the unknown state until manual retry succeeds", async ({ page }) => {
  let attempts = 0
  let chats = 0
  await page.route("**/api/visitor-session", route => ++attempts <= 2
    ? route.abort("failed") : route.fulfill({ json: { historyEnabled: false } }))
  page.on("request", request => { if (new URL(request.url()).pathname === "/api/chat") chats++ })
  await page.goto(baseUrl + "/support")
  await expect(page.getByText(feedback.networkFailure)).toBeVisible()
  await expect(page.getByText(feedback.unknownPreferences)).toBeVisible()
  await expect(page.getByRole("textbox")).toBeDisabled()
  expect(attempts).toBe(2)
  await page.getByRole("button", { name: feedback.retryPreferences, exact: true }).click()
  await expect(page.getByRole("textbox")).toBeEnabled()
  await expect(page.getByText(feedback.unknownPreferences)).toHaveCount(0)
  expect(chats).toBe(0)
})
