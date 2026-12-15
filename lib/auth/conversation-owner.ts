import { cookies } from "next/headers"

import { authenticatedUserId } from "@/lib/auth/require-user"
import { CONVERSATION_OWNER_HEADER } from "@/lib/conversation-session"
import { ConversationRepository } from "@/lib/db/conversation-repository"
import { getDb } from "@/lib/db/d1"
import { hashVisitorToken, VISITOR_COOKIE_NAME } from "@/lib/auth/visitor-token"

export async function currentVisitor() {
  const token = (await cookies()).get(VISITOR_COOKIE_NAME)?.value
  const hash = token ? await hashVisitorToken(token) : null
  return hash ? new ConversationRepository(getDb()).findVisitor(hash) : null
}

export async function conversationOwnerId(request?: Request): Promise<string | null> {
  const expected = request?.headers.get(CONVERSATION_OWNER_HEADER)
  const userId = await authenticatedUserId()
  // A dropped account cookie must not switch a request to the browser's visitor.
  if (userId) return !expected || expected === userId ? userId : null
  if ((expected && expected !== "visitor") || request?.headers.has("authorization")) return null
  return (await currentVisitor())?.id ?? null
}
