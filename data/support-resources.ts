import { ORGANIZATION } from "./organization"

export const CRISIS_HOTLINE = "12356"
export const CRISIS_HOTLINE_LABEL = "全国统一心理援助热线"

export const NET_FOR_HER = {
  label: "NetForHer 数字暴力法律支持专线（北京市千千律师事务所）",
  phone: "010-84833276",
  hours: "工作日 9:00–12:00、13:00–17:00",
  email: "gongyilvshi@woman-legalaid.org.cn",
}

type SupportResource = { label: string } & (
  | { phone: string; hours: string; email?: string }
  | { email: string; phone?: never; hours?: never }
)

export const SUPPORT_RESOURCES: readonly SupportResource[] = [
  { label: CRISIS_HOTLINE_LABEL, phone: CRISIS_HOTLINE, hours: "24 小时接听，全年无休" },
  NET_FOR_HER,
  { label: "为平妇女权益热线", phone: "15117905157", hours: "每日 7:00–23:00，全年无休" },
  { label: "源众反性别暴力专线（含紧急救助金申请）", phone: "17701242202", hours: "工作日 9:00–17:00" },
  { label: "红枫心理支持热线", phone: "010-68333388", hours: "周二至周六 9:00–21:00" },
  { label: "彩虹暴力终结所（性少数人士支持）", phone: "400-1166-308", hours: "工作日 14:00–18:00，法定节假日服务暂停" },
  { label: "知珑社会工作服务中心（听障人士支持）", email: "knowdeafgzyx@163.com" },
]

export function contactsFor(resource: SupportResource) {
  const contacts = []
  if (resource.phone) {
    contacts.push({ href: `tel:${resource.phone}`, text: `${resource.phone}（${resource.hours}）` })
  }
  if (resource.email) {
    contacts.push({ href: `mailto:${resource.email}`, text: resource.email })
  }
  return contacts
}

export const RAYIN_SERVICES = [
  { channel: "wechat", label: "影像性暴力个案综合支援与心理咨询转介", contact: `微信号 ${ORGANIZATION.supportWeChat}` },
  { channel: "email", label: "影像下架人工支援服务", contact: ORGANIZATION.supportEmail },
]

export const DIRECTORY_MARKDOWN = [
  "# 综合支持资源地图",
  "## 如荧专项支持服务",
  ...RAYIN_SERVICES.map(service => `- **${service.label}**：${service.contact}`),
  "## 热线与咨询邮箱",
  ...SUPPORT_RESOURCES.map(resource =>
    `- **${resource.label}**：${contactsFor(resource).map(contact => contact.text).join("，邮箱 ")}`,
  ),
].join("\n\n") + "\n"
