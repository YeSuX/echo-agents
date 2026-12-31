// Only match platform names when the conversation also asks for content removal.
const PLATFORMS = [
  { slug: "cn", name: "中文通用平台", match: /中文平台|中文通用|国内平台|中国平台|微信|视频号|微博|小红书|抖音|快手|百度|哔哩哔哩|B站|豆瓣|知乎|\b(?:qq|bilibili|weibo|wechat|douyin|rednote)\b/i },
  { slug: "meta", name: "Meta（Facebook / Instagram）", match: /脸书|臉書|面子书|\b(?:meta|facebook|instagram|fb|ig|ins)\b/i },
  { slug: "x", name: "X（Twitter）", match: /推特|\b(?:x|twitter)\b/i },
  { slug: "tiktok", name: "TikTok", match: /\btik\s*tok\b/i },
  { slug: "telegram", name: "Telegram", match: /电报|纸飞机|\b(?:telegram|tg|t\.me)\b/i },
  { slug: "website", name: "其他网站（主机商或域名注册商）", match: /其他网站|其它网站|独立站|独立网站|境外网站|主机商|托管商|域名注册|自建网站|不知名网站|普通网站/ },
]

export const TAKEDOWN_EXAMPLES = PLATFORMS.map(({ slug, name }) => ({
  id: `takedown-${slug}`,
  title: `${name}下架函示例`,
  description: "可按实际情况改写的参考草稿，未经法务审核。无需附上私密影像。",
  href: `/self-help/takedown-${slug}.md`,
  triggers: [],
}))

export function takedownIds(text: string): string[] {
  const normalized = text.normalize("NFKC").replace(/海外版抖音|国际版抖音|抖音国际版/g, "TikTok")
  const ids = PLATFORMS.filter(platform => platform.match.test(normalized)).map(({ slug }) => `takedown-${slug}`)
  return ids.length ? ids : ["takedown-letter"]
}
