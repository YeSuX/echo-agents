"use client"

import Link from "next/link"
import Image from "next/image"
import { DESIGN_ASSETS } from "@/lib/design-assets"
import { ArrowLeftIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { SupportDirectory } from "@/components/support-directory"

export function LeaveOrContinuePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-8">
        <Image
          src={DESIGN_ASSETS.companion}
          alt="小荧"
          width={128}
          height={128}
          className="mx-auto mb-6 h-32 w-32 rounded-full object-cover"
        />

        <Card>
          <CardHeader className="text-center">
            <CardTitle>感谢你的停留</CardTitle>
            <CardDescription>
              你可以随时返回嘉宾列表选择其他主题，或关闭页面离开。若需要倾诉或帮助，下方有支持资源。
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button className="w-full gap-2" size="lg" asChild>
              <Link href="/guests">
                <ArrowLeftIcon className="size-4" />
                返回嘉宾列表
              </Link>
            </Button>

            <Separator />

            <div className="space-y-2">
              <p className="text-sm font-medium">支持资源</p>
              <p className="text-xs text-muted-foreground">
                若您感到不适，可随时使用以下资源
              </p>
              <SupportDirectory />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col items-center gap-1 border-t pt-6">
            <p className="text-center text-xs text-muted-foreground">
              直接关闭页签即可离开，无需额外操作。
            </p>
          </CardFooter>
        </Card>
      </main>
    </div>
  )
}
