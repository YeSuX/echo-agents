import { expect, test } from "@playwright/test"

const baseUrl = process.env.CHAT_TEST_BASE_URL ?? "http://localhost:3100"
test.use({ channel: process.env.CHAT_TEST_BROWSER_CHANNEL })

test.beforeEach(async ({ page }) => {
  await page.route("**/api/visitor-session", route => route.fulfill({
    json: { historyEnabled: false, consentVersion: null, consentedAt: null },
  }))
  await page.route("**/api/chat", route => route.fulfill({
    contentType: "text/event-stream", body: 'data: {"content":"测试回复"}\n\ndata: [DONE]\n\n',
  }))
})

for (const width of [390, 1440]) {
  test(`home hotline dialog preserves artwork at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(baseUrl)
    const hero = page.locator('section[aria-labelledby="welcome-heading"]')
    await expect(hero.locator('a[href^="tel:"]')).toHaveCount(0)
    await expect(page.getByRole("link", { name: "支持资源", exact: true })).toHaveAttribute("href", "/resources")
    const show = page.getByRole("button", { name: "联系性别暴力援助热线" })
    await show.scrollIntoViewIfNeeded()
    const height = await hero.evaluate(el => el.clientHeight)
    await show.click()
    const dialog = page.getByRole("dialog")
    await expect(dialog.getByRole("link", { name: "紧急离开" })).toBeInViewport()
    await expect(dialog.locator('a[href^="tel:"]')).toHaveCount(6)
    await expect(dialog.locator('a[href^="mailto:"]')).toHaveCount(2)
    await expect(dialog).toContainText("每日 7:00–23:00")
    expect(await hero.evaluate(el => el.clientHeight)).toBe(height)
    await page.keyboard.press("Escape")
    await page.getByRole("link", { name: "查看更多支持资源" }).click()
    await expect(page).toHaveURL(baseUrl + "/resources")
    await expect(page.getByRole("heading", { name: "综合支持资源地图" })).toBeVisible()
    await expect(page.getByRole("link", { name: "保存综合支持资源地图" })).toHaveAttribute("href", "/self-help/legal-directory.md")
    await expect(page.locator("main")).toContainText("rayinhelp")
    await page.getByRole("link", { name: "如荧专项支持服务" }).click()
    await expect(page.locator("#support")).toBeInViewport()
    await expect(page.locator("#support")).toContainText("rayinhelp")
    await expect(page.getByRole("link", { name: "紧急离开" })).toBeInViewport()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  })

  test(`companion pins the directory and updates selected templates at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(baseUrl + "/support")
    const input = page.getByRole("textbox")
    const openPanel = async () => {
      if (width < 1024) await page.getByRole("button", { name: "自助包", exact: true }).click()
      return width < 1024 ? page.getByRole("dialog") : page.getByRole("complementary")
    }
    const panel = await openPanel()
    if (width < 1024) await expect(panel.getByRole("link", { name: "紧急离开" })).toBeInViewport()
    await expect(panel.getByRole("listitem").first()).toContainText("综合支持资源地图")
    await expect(panel.getByRole("link", { name: "下载综合支持资源地图" })).toHaveAttribute("href", "/self-help/legal-directory.md")
    await panel.getByRole("button", { name: "紧急支持" }).click()
    await expect(page.getByRole("dialog", { name: "紧急支持" })).toContainText("knowdeafgzyx@163.com")
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog", { name: "紧急支持" })).toHaveCount(0)
    if (width < 1024) await panel.getByRole("button", { name: "关闭" }).click()
    await expect(input).toBeEnabled({ timeout: 20000 })
    await input.fill("想下架 Instagram 里的照片")
    await input.press("Enter")
    await expect(page.getByText("测试回复", { exact: true })).toBeVisible()
    const updated = await openPanel()
    await expect(updated.getByRole("listitem").first()).toContainText("综合支持资源地图")
    await expect(updated.getByRole("listitem").nth(1)).toContainText("Meta")
    await expect(updated.getByRole("link", { name: "下架函示例与平台选择" })).toHaveCount(0)
  })
}

for (const path of ["/", "/support", "/guests/1"]) {
  test(`emergency exit replaces ${path} even while offline`, async ({ page, context }) => {
    await page.goto(baseUrl + "/learn")
    await page.goto(baseUrl + path)
    await expect(page.getByText("结束对话", { exact: true })).toHaveCount(0)
    const exit = page.getByRole("link", { name: "紧急离开" })
    await expect(exit).toBeInViewport()
    await context.setOffline(true)
    await exit.click()
    await expect(page).toHaveURL("about:blank")
    await context.setOffline(false)
    await page.goBack()
    await expect(page).toHaveURL(baseUrl + "/learn")
    expect(await page.evaluate(() => sessionStorage.getItem("echo-agents.storyDraft.v1"))).toBeNull()
  })
}

test("learning and legacy end pages have the same contacts without a sharing prompt", async ({ page }) => {
  for (const route of ["/learn", "/support/end", "/guests/leave"]) {
    await page.goto(baseUrl + route)
    await expect(page.locator('a[href="tel:12356"]')).toBeVisible()
    await expect(page.locator('a[href="mailto:gongyilvshi@woman-legalaid.org.cn"]')).toBeVisible()
    await expect(page.getByText("匿名分享经历")).toHaveCount(0)
  }
})
