"use client"

import Image from "next/image"
import { DESIGN_ASSETS } from "@/lib/design-assets"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowLeftIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import copy from "@/data/support.zh-CN.json"
import { SupportDirectory } from "@/components/support-directory"
import { EmergencyExit } from "@/components/emergency-exit"

export function SupportEndPage() {
  const pathname = usePathname()
  const returningToGuests = pathname.startsWith("/guests")

  return (
    <div className="flex min-h-[100dvh] flex-col bg-muted/20">
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 py-10 sm:px-8">
        <div className="rounded-2xl border bg-background p-6 shadow-[0_18px_50px_-36px_oklch(0.32_0.08_315/0.3)] sm:p-8">
          <Image
            src={DESIGN_ASSETS.companion}
            alt=""
            width={56}
            height={56}
            className="size-14 rounded-full object-cover"
          />
          <h1 className="mt-5 text-2xl font-semibold tracking-tight">
            现在可以停下来
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            谢谢你在这里停留。你可以继续对话、看看其他内容，也可以直接关闭页面。
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Button size="lg" asChild>
              <Link href={returningToGuests ? "/guests" : "/support"}>
                <ArrowLeftIcon className="size-4" />
                {returningToGuests ? "返回嘉宾列表" : "返回同伴对话"}
              </Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/">回到首页</Link>
            </Button>
          </div>

          <div className="my-5"><EmergencyExit /></div>
          <Link href="/#support" className="text-sm text-primary underline">{copy.special}</Link>
          <SupportDirectory />
        </div>
      </main>
    </div>
  )
}
