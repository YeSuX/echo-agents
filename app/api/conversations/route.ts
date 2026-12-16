import { checkConversationOrigin } from "@/lib/auth/conversation-origin"
import { z } from "zod"

import { GUESTS } from "@/data/guests"
import { apiError, PRIVATE_JSON_HEADERS } from "@/lib/api-response"
import { conversationOwnerId } from "@/lib/auth/conversation-owner"
import { CONVERSATION_OWNER_HEADER } from "@/lib/conversation-session"
import { ConversationRepository } from "@/lib/db/conversation-repository"
import { getDb } from "@/lib/db/d1"
import { toPublicConversation } from "@/lib/public-conversation"

const createSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("companion"), guestId: z.null().optional() }),
  z.object({ mode: z.literal("guest"), guestId: z.string().min(1).max(100) }),
])

export function GET(): Promise<Response>
export function GET(request: Request): Promise<Response>
export async function GET(request?: Request) {
  const userId = await conversationOwnerId(request)
  const expected = request?.headers.get(CONVERSATION_OWNER_HEADER)
  if (!userId && expected && expected !== "visitor") {
    return apiError("SESSION_REQUIRED", "Account session required", 401)
  }
  if (!userId) return Response.json({ conversations: [] }, { headers: PRIVATE_JSON_HEADERS })

  const conversations = await new ConversationRepository(getDb()).listConversations(
    userId,
  )
  return Response.json(
    { conversations: conversations.map(toPublicConversation) },
    { headers: PRIVATE_JSON_HEADERS },
  )
}

export async function POST(request: Request) {
  const originError = checkConversationOrigin(request)
  if (originError) return originError
  const userId = await conversationOwnerId(request)
  if (!userId) return apiError("SESSION_REQUIRED", "Conversation session is unavailable; reload the page", 401)

  const parsed = createSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return apiError("INVALID_BODY", "Invalid conversation body", 400)
  }
  if (
    parsed.data.mode === "guest" &&
    !GUESTS.some((guest) => guest.id === parsed.data.guestId)
  ) {
    return apiError("GUEST_NOT_FOUND", "Guest not found", 404)
  }

  const repository = new ConversationRepository(getDb())
  await repository.initializePreferences(userId)
  const conversation = await repository.createConversation(userId, {
    id: crypto.randomUUID(),
    mode: parsed.data.mode,
    guestId: parsed.data.mode === "guest" ? parsed.data.guestId : null,
  })
  if (!conversation) {
    return apiError("HISTORY_DISABLED", "Conversation history is disabled", 409)
  }
  return Response.json(
    { conversation: toPublicConversation(conversation) },
    { status: 201 },
  )
}
