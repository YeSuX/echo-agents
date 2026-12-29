import { expect, test, type Page } from "@playwright/test"
import copy from "../data/support.zh-CN.json"

const baseUrl = process.env.CHAT_TEST_BASE_URL ?? "http://localhost:3100"
test.use({ channel: process.env.CHAT_TEST_BROWSER_CHANNEL })
test.beforeEach(async ({ page }) => {
  await page.route("**/npm/@clerk/clerk-js*/**", route => route.abort())
  await page.route("**/api/visitor-session", route => route.fulfill({ json: { historyEnabled: false } }))
  await page.route("**/api/chat", route => route.abort())
})

async function exitPage(page: Page) {
  const exit = page.getByRole("link", { name: copy.exit, exact: true })
  await expect(exit).toBeInViewport()
  await exit.click()
  await expect(page).toHaveURL("about:blank")
}

for (const width of [375, 1280]) {
  test(`hotlines do not resize the homepage image at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 780 })
    await page.goto(baseUrl)
    const image = page.locator("main section").first().locator("img").first()
    const hotline = page.getByRole("button", { name: copy.hotlines })
    await hotline.scrollIntoViewIfNeeded()
    await expect(page.locator('a[href^="tel:"]')).toHaveCount(0)
    const size = () => image.evaluate(el => [el.clientWidth, el.clientHeight])
    const before = await size()
    await hotline.click()
    const dialog = page.getByRole("dialog")
    await expect(dialog.locator('a[href^="tel:"]')).toHaveCount(6)
    await expect(dialog.locator('a[href^="mailto:"]')).toHaveCount(2)
    expect(await size()).toEqual(before)
    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
    await expect(page.getByRole("link", { name: copy.resources, exact: true })).toHaveAttribute("href", "/resources")
    await page.getByRole("link", { name: copy.more }).click()
    await expect(page.getByRole("heading", { name: copy.map })).toBeVisible()
    for (const contact of copy.contacts) await expect(page.getByText(contact.label, { exact: true })).toBeVisible()
    await page.getByRole("link", { name: copy.special }).click()
    await expect(page.locator("#support")).toBeInViewport()
    await expect(page.locator("#support")).toContainText("rayinhelp")
    await page.goto(baseUrl)
    await exitPage(page)
  })

  for (const path of ["/support", "/guests/1"]) {
    test(`${path} has tools before typing and an immediate exit at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 })
      await page.goto(baseUrl + path)
      await expect(page.locator('[href="/support/end"]')).toHaveCount(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      if (path === "/support" && width < 1024) await page.locator('button[aria-haspopup="dialog"]').filter({ has: page.locator(".lucide-book-open") }).click()
      await expect(page.getByRole("link", { name: copy.map, exact: true })).toBeVisible()
      if (path === "/support" && width < 1024) {
        await expect(page.getByRole("dialog").getByRole("link", { name: copy.exit })).toBeVisible()
        await page.keyboard.press("Escape")
        await expect(page.getByRole("dialog")).toBeHidden()
      }
      await exitPage(page)
    })
  }
}

for (const path of ["/learn", "/support/end", "/guests/leave"]) {
  test(`${path} exposes the same contact options`, async ({ page }) => {
    await page.goto(baseUrl + path, { waitUntil: "domcontentloaded" })
    for (const contact of copy.contacts) {
      if (contact.phone) await expect(page.locator(`a[href="tel:${contact.phone}"]`)).toBeVisible()
      if (contact.email) await expect(page.locator(`a[href="mailto:${contact.email}"]`)).toBeVisible()
    }
  })
}
