import Link from "next/link"
import { PublicPageLayout } from "@/components/public-page-layout"
import { SupportDirectory } from "@/components/support-directory"
import { EmergencyExit } from "@/components/emergency-exit"
import copy from "@/data/support.zh-CN.json"

export const metadata = { title: copy.map }

export default function ResourcesPage() {
  return (
    <PublicPageLayout current="resources">
      <section className="mx-auto max-w-3xl px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-medium">{copy.map}</h1>
          <EmergencyExit />
        </div>
        <p className="my-4 leading-7">{copy.description}</p>
        <Link className="inline-block rounded-lg bg-[#f5eff8] px-4 py-3 text-primary underline underline-offset-4" href="/#support">{copy.special}</Link>
        <p className="mt-6 text-sm">{copy.emergencyNote}</p>
        <SupportDirectory />
      </section>
    </PublicPageLayout>
  )
}
