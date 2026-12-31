import Link from "next/link"
import { MailIcon, MessageCircleIcon, PhoneIcon } from "lucide-react"
import { contactsFor, RAYIN_SERVICES, SUPPORT_RESOURCES } from "@/data/support-resources"

export function RayinServices() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {RAYIN_SERVICES.map(({ label, contact, channel }) => (
        <div key={label} className="rounded-xl border border-purple-100 bg-white p-4 shadow-sm">
          <h3 className="flex items-start gap-2 text-sm font-semibold text-[#533777]">
            {channel === "wechat" ? <MessageCircleIcon className="size-5 shrink-0" /> : <MailIcon className="size-5 shrink-0" />}
            {label}
          </h3>
          <p className="mt-2 text-sm wrap-anywhere">
            {channel === "wechat" ? contact : <a className="underline underline-offset-4" href={`mailto:${contact}`}>{contact}</a>}
          </p>
        </div>
      ))}
    </div>
  )
}

export function SupportDirectory() {
  return (
    <ul className="divide-y" role="list">
      {SUPPORT_RESOURCES.map(resource => (
        <li key={resource.label} className="py-3">
          <h3 className="text-sm font-medium">{resource.label}</h3>
          {contactsFor(resource).map(({ href, text }) => {
            const Icon = href.startsWith("tel:") ? PhoneIcon : MailIcon
            return (
              <a key={href} href={href} className="flex min-h-10 items-center gap-2 text-sm text-[#69488a] hover:underline">
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span className="wrap-anywhere">{text}</span>
              </a>
            )
          })}
        </li>
      ))}
    </ul>
  )
}

export function ServiceLink() {
  return <Link className="text-sm font-medium text-primary underline underline-offset-4" href="/#rayin-services">查看如荧专项支持服务</Link>
}
