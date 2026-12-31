"use client"

import Link from "next/link"
import { ChevronDownIcon, PhoneIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { SupportDirectory } from "@/components/support-directory"
import { EmergencyExit } from "@/components/emergency-exit"
import copy from "@/data/support.zh-CN.json"

export function SupportResourcesDropdown({ home = false }: { home?: boolean }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size={home ? "lg" : "sm"} className={home ? "mt-4 w-full justify-start" : "gap-1.5"}>
          <PhoneIcon aria-hidden="true" />{home ? copy.hotlines : copy.urgent}
          <ChevronDownIcon className="ml-auto" aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader className="text-left">
          <DialogTitle>{copy.urgent}</DialogTitle>
          <DialogDescription>{copy.emergencyNote}</DialogDescription>
        </DialogHeader>
        <div className="sticky top-0 flex flex-wrap items-center justify-between gap-2 bg-background py-1">
          <Link className="text-sm text-primary underline" href="/#support">{copy.special}</Link>
          <EmergencyExit />
        </div>
        <SupportDirectory />
      </DialogContent>
    </Dialog>
  )
}
