import Link from "next/link"
import { PublicPageLayout } from "@/components/public-page-layout"
import { RayinServiceCards, SupportDirectory } from "@/components/support-directory"
import copy from "@/data/support.zh-CN.json"

export const metadata = { title: copy.map }

export default function ResourcesPage() {
  return (
    <PublicPageLayout current="resources">
      <section className="mx-auto max-w-3xl px-6 py-10">
        <h1 className="text-3xl font-medium">{copy.map}</h1>
        <p className="my-4 leading-7">{copy.description}</p>
        <Link className="inline-block rounded-lg bg-[#f5eff8] px-4 py-3 text-primary underline underline-offset-4" href="/#support">{copy.special}</Link>
        <RayinServiceCards />
        <p className="mt-6 text-sm">{copy.emergencyNote}</p>
        <SupportDirectory />
        <a className="mt-4 inline-block text-sm text-primary underline underline-offset-4" href="/self-help/legal-directory.md" download>保存{copy.map}</a>
      </section>
    </PublicPageLayout>
  )
}
