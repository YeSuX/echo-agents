"use client"

import { LogOutIcon } from "lucide-react"
import copy from "@/data/support.zh-CN.json"

export function EmergencyExit() {
  return (
    <a
      href="about:blank"
      rel="noreferrer"
      title={copy.exitHint}
      className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg bg-[#943650] px-3 text-sm font-semibold text-white hover:bg-[#77283f] focus-visible:outline-2 focus-visible:outline-offset-4"
      onClick={event => {
        event.preventDefault()
        // Leave without waiting for a network request or exposing the referring URL.
        window.location.replace("about:blank")
      }}
    >
      <LogOutIcon size={16} aria-hidden="true" />{copy.exit}
    </a>
  )
}
