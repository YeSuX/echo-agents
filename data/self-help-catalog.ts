import { TAKEDOWN_EXAMPLES } from "./takedown-platforms"

export type SelfHelpCatalogEntry = {
  id: string
  title: string
  description: string
  href: string
  triggers: readonly string[]
}

export const SUPPORT_MAP = {
  id: "legal-directory",
  title: "综合支持资源地图",
  description: "除首页如荧专项服务外，还有这些机构可以为你提供法律援助、心理支持、生命危机干预等综合支持",
  href: "/resources",
  triggers: ["法援", "法律援助", "律师", "免费", "热线", "心理", "咨询"],
}

export const SELF_HELP_CATALOG: readonly SelfHelpCatalogEntry[] = [
  SUPPORT_MAP,
  ...TAKEDOWN_EXAMPLES,
  {
    id: "takedown-letter",
    title: "下架函示例与平台选择",
    description: "按涉事平台选择参考草稿，或联系如荧获得人工下架支援。",
    href: "/self-help/takedown-template.html",
    triggers: [],
  },
  {
    id: "rights-sop",
    title: "维权 SOP 总览",
    description: "从确认事实、收集证据到报警、起诉的完整流程概览。",
    href: "/self-help/rights-sop.md",
    triggers: ["维权", "报案", "律师", "怎么走", "流程", "步骤"],
  },
  {
    id: "evidence-guide",
    title: "证据留存指南",
    description: "微信记录截图、Telegram群组取证、音视频留存、公证等要点。",
    href: "/self-help/evidence-guide.md",
    triggers: ["证据", "截图", "录屏", "公证", "保存", "取证", "telegram"],
  },
  {
    id: "guide-voyeurism",
    title: "偷拍维权指南",
    description: "偷拍场景下的法律责任、取证方式、报警与起诉路径。",
    href: "/self-help/guide-voyeurism.md",
    triggers: ["偷拍", "侧录", "摄像头", "针孔", "厕所", "酒店", "裙底"],
  },
  {
    id: "guide-nonconsensual",
    title: "私密影像传播维权指南",
    description: "未经同意传播私密影像的行政处罚、刑事犯罪标准与维权路径。",
    href: "/self-help/guide-nonconsensual.md",
    triggers: [
      "传播",
      "散布",
      "外流",
      "私密",
      "影像",
      "视频",
      "前任",
      "前男友",
      "报复",
    ],
  },
  {
    id: "guide-deepfake",
    title: "AI深伪色情维权指南",
    description: "AI换脸色情的法律定性、取证技巧与维权步骤。",
    href: "/self-help/guide-deepfake.md",
    triggers: ["AI", "换脸", "深伪", "deepfake", "伪造", "合成"],
  },
  {
    id: "guide-sextortion",
    title: "性勒索应对指南",
    description: "面对性勒索威胁时的紧急应对、证据保全与报警指引。",
    href: "/self-help/guide-sextortion.md",
    triggers: ["勒索", "威胁", "付钱", "要钱", "裸聊", "要求"],
  },
] as const

export function getSelfHelpEntryById(
  id: string,
): SelfHelpCatalogEntry | undefined {
  return SELF_HELP_CATALOG.find((e) => e.id === id)
}
