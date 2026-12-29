import { conversationRequestError, isAccountVerificationFailure } from "@/lib/conversation-request-error"

// Only a constraint on the identity verified by the server, never a credential.
export const CONVERSATION_OWNER_HEADER = "X-Conversation-Owner"

type ConversationRequest = Omit<RequestInit, "body"> & { body?: string }
export type ConversationFetch = (path: string, init?: ConversationRequest) => Promise<Response>

export function createConversationFetch(
  identity: string,
  refreshSession: () => Promise<string | null>,
): ConversationFetch {
  return async (path, init = {}) => {
    const send = (token?: string) => {
      init.signal?.throwIfAborted()
      const headers = new Headers(init.headers)
      headers.set(CONVERSATION_OWNER_HEADER, identity)
      if (token) headers.set("Authorization", `Bearer ${token}`)
      return fetch(path, {
        ...init, headers, credentials: "same-origin", mode: "same-origin", redirect: "error",
      })
    }
    const response = await send()
    if (response.status !== 401) return response
    // Clerk can reject reads before a route returns a JSON error. Only replay
    // mutations on the route's explicit pre-write SESSION_REQUIRED response.
    const rejectedRead = identity !== "visitor" && (init.method ?? "GET").toUpperCase() === "GET"
      && isAccountVerificationFailure(response)
    if (!rejectedRead && (await conversationRequestError(response.clone())).code !== "SESSION_REQUIRED") {
      return response
    }
    init.signal?.throwIfAborted()
    // Retry with the original HttpOnly cookie. Never bootstrap a new visitor here.
    if (identity === "visitor") return send()

    let timer: ReturnType<typeof setTimeout>
    const timeout = new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), 10_000) })
    const token = await Promise.race([refreshSession().catch(() => null), timeout])
      .finally(() => clearTimeout(timer))
    init.signal?.throwIfAborted()
    return token ? send(token) : response
  }
}
