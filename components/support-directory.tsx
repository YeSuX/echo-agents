import { MailIcon, MessageCircleIcon, PhoneIcon } from "lucide-react"
import { ORGANIZATION } from "@/data/organization"
import { SUPPORT_RESOURCES } from "@/data/support-resources"
import copy from "@/data/support.zh-CN.json"

export function RayinSupport() {
  return (
    <section id="support" className="scroll-mt-6 rounded-2xl bg-[#f6eff9] p-6 text-[#52396b] sm:p-8" aria-labelledby="rayin-support">
      <h2 id="rayin-support" className="text-2xl font-medium">{copy.special}</h2>
      <p className="mt-2 text-sm leading-6">{copy.intro}</p>
      <RayinServiceCards />
    </section>
  )
}

export function RayinServiceCards() {
  return (
    <div className="mt-5 grid gap-4 sm:grid-cols-2">
      <div className="rounded-xl bg-white p-5">
        <MessageCircleIcon aria-hidden="true" />
        <h3 className="mt-3 font-medium">{copy.referral}</h3>
        <p className="mt-2 select-all">{copy.wechat} {ORGANIZATION.supportWechat}</p>
      </div>
      <a className="rounded-xl bg-white p-5 hover:underline" href={`mailto:${ORGANIZATION.supportEmail}`}>
        <MailIcon aria-hidden="true" />
        <h3 className="mt-3 font-medium">{copy.removal}</h3>
        <p className="mt-2 [overflow-wrap:anywhere]">{ORGANIZATION.supportEmail}</p>
      </a>
    </div>
  )
}

export function SupportDirectory() {
  return (
    <ul className="divide-y text-left text-sm leading-6" role="list">
      {SUPPORT_RESOURCES.map(contact => (
        <li key={contact.href} className="py-3">
          <strong className="block font-medium">{contact.label}</strong>
          {contact.phone && (
            <div className="flex flex-wrap items-center gap-x-3">
              <a href={contact.href} className="inline-flex items-center gap-2 py-1 text-primary underline underline-offset-4">
                <PhoneIcon size={15} aria-hidden="true" />{contact.phone}
              </a>
              <span className="text-muted-foreground">{contact.hours}</span>
            </div>
          )}
          {contact.email && (
            <a href={`mailto:${contact.email}`} className="flex items-center gap-2 py-1 text-primary underline underline-offset-4 [overflow-wrap:anywhere]">
              <MailIcon size={15} className="shrink-0" aria-hidden="true" />{contact.email}
            </a>
          )}
        </li>
      ))}
    </ul>
  )
}
