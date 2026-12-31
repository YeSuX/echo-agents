"use client"

import Link from "next/link"
import { ChevronDownIcon, HeartHandshakeIcon, MailIcon, PhoneIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { contactsFor, SUPPORT_RESOURCES } from "@/data/support-resources"

export function SupportResourcesDropdown() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <HeartHandshakeIcon className="size-4 text-primary" />
          紧急支持
          <ChevronDownIcon className="size-4 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-96 max-w-[calc(100vw-1rem)]">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          若您感到不适，可随时使用以下资源
        </DropdownMenuLabel>
        {SUPPORT_RESOURCES.flatMap(resource => contactsFor(resource).map(({ href, text }) => {
          const Icon = href.startsWith("tel:") ? PhoneIcon : MailIcon
          return (
            <DropdownMenuItem key={href} asChild>
              <a href={href} className="flex cursor-pointer items-center gap-2">
                <Icon className="size-4 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-sm">{resource.label}</span>
                  <span className="block text-xs wrap-anywhere text-muted-foreground">{text}</span>
                </span>
              </a>
            </DropdownMenuItem>
          )
        }))}
        <DropdownMenuItem asChild>
          <Link className="min-h-10" href="/#rayin-services">如荧专项支持服务</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
