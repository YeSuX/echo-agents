import { checkConversationOrigin } from "@/lib/auth/conversation-origin"
import { z } from "zod"

import { apiError, PRIVATE_JSON_HEADERS } from "@/lib/api-response"
import { conversationOwnerId, currentVisitor } from "@/lib/auth/conversation-owner"
import { conversationKeyringFromEnv } from "@/lib/crypto/conversation-codec"
import { ConversationRepository } from "@/lib/db/conversation-repository"
import { getDb } from "@/lib/db/d1"
import { decryptTurns } from "@/lib/conversation-content"
import { toPublicConversation } from "@/lib/public-conversation"

type RouteContext = { params: Promise<{ id: string }> }

const updateSchema = z.object({
  status: z.enum(["active", "archived"]),
})

export async function GET(request: Request, context: RouteContext) {
  const userId = await conversationOwnerId(request)
  if (!userId) return apiError("SESSION_REQUIRED", "Conversation session is unavailable; reload the page", 401)

  const { id } = await context.params
  const repository = new ConversationRepository(getDb())
  const conversation = await repository.getConversation(userId, id)
  if (!conversation) {
    // A returning visitor has signed in but hasn't approved the transfer yet.
    // Confirm both identities without returning any visitor messages.
    const visitor = await currentVisitor()
    if (visitor && visitor.id !== userId && await repository.getConversation(visitor.id, id)) {
      return apiError("VISITOR_CLAIM_REQUIRED", "Link visitor history to resume this conversation", 409)
    }
    return apiError("CONVERSATION_NOT_FOUND", "Conversation not found", 404)
  }
  const offset = Number(new URL(request.url).searchParams.get("offset") ?? "0")
  if (!Number.isSafeInteger(offset) || offset < 0) {
    return apiError("INVALID_OFFSET", "Invalid history offset", 400)
  }
  const pageSize = 100
  const records = await repository.listTurns(userId, id, pageSize + 1, offset)
  const turns = await decryptTurns(
    records.slice(0, pageSize),
    conversationKeyringFromEnv(),
  )
  return Response.json(
    { conversation: toPublicConversation(conversation), turns,
      nextOffset: records.length > pageSize ? offset + pageSize : null },
    { headers: PRIVATE_JSON_HEADERS },
  )
}

export async function PATCH(request: Request, context: RouteContext) {
  const originError = checkConversationOrigin(request)
  if (originError) return originError
  const userId = await conversationOwnerId(request)
  if (!userId) return apiError("SESSION_REQUIRED", "Conversation session is unavailable; reload the page", 401)

  const parsed = updateSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return apiError("INVALID_BODY", "Invalid conversation body", 400)
  }
  const { id } = await context.params
  const updated = await new ConversationRepository(getDb()).setConversationStatus(
    userId,
    id,
    parsed.data.status,
  )
  if (!updated) {
    return apiError("CONVERSATION_NOT_FOUND", "Conversation not found", 404)
  }
  return Response.json({ ok: true })
}

export async function DELETE(request: Request, context: RouteContext) {
  const originError = checkConversationOrigin(request)
  if (originError) return originError
  const userId = await conversationOwnerId(request)
  if (!userId) return apiError("SESSION_REQUIRED", "Conversation session is unavailable; reload the page", 401)

  const { id } = await context.params
  const deleted = await new ConversationRepository(getDb()).deleteConversation(
    userId,
    id,
  )
  if (!deleted) {
    return apiError("CONVERSATION_NOT_FOUND", "Conversation not found", 404)
  }
  return new Response(null, { status: 204 })
}
