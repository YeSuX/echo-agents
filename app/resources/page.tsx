import { PublicPageLayout } from "@/components/public-page-layout"
import { RayinServices, ServiceLink, SupportDirectory } from "@/components/support-directory"

export const metadata = { title: "综合支持资源地图 | 如荧RAYIN" }

export default function ResourcesPage() {
  return (
    <PublicPageLayout current="resources">
      <div className="mx-auto max-w-3xl space-y-7 px-5 py-10">
        <h1 className="text-3xl font-semibold text-[#533777]">综合支持资源地图</h1>
        <section className="space-y-4">
          <h2 className="text-xl font-medium">如荧专项支持服务</h2>
          <RayinServices />
          <p className="text-sm">初次联系只需简要说明需求，无需提供私密影像。<ServiceLink /></p>
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-medium">热线与咨询邮箱</h2>
          <p className="text-sm">如果你正面临人身危险，请优先联系当地紧急服务或身边可信任的人。</p>
          <SupportDirectory />
        </section>
        <a className="text-sm text-primary underline underline-offset-4" href="/self-help/legal-directory.md" download>保存综合支持资源地图</a>
      </div>
    </PublicPageLayout>
  )
}
