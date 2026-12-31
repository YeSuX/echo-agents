"use client"

import { LogOutIcon } from "lucide-react"

// A local blank page also works offline. Replace only the current history entry.
export function EmergencyExit() {
  return (
    <a
      href="about:blank"
      rel="noreferrer"
      className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#a82848] px-3 text-sm font-semibold whitespace-nowrap text-white shadow-sm hover:bg-[#861c39] focus-visible:outline-2 focus-visible:outline-offset-2"
      onClick={event => {
        event.preventDefault()
        window.location.replace("about:blank")
      }}
    >
      <LogOutIcon aria-hidden="true" className="size-4" />
      紧急离开
    </a>
  )
}
