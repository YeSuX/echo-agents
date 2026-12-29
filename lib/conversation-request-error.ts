import feedback from "@/data/beta-feedback.zh-CN.json"
import { isJsonRecord, parseJson } from "@/lib/json-parse"

export class ConversationRequestError extends Error {
  constructor(readonly code: string | null, message: string) {
    super(message)
  }
}

export function isAccountVerificationFailure(response: Response) {
  return response.status === 401 && response.headers.get("x-clerk-auth-reason") === "jwk-kid-mismatch"
}

export async function conversationRequestError(response: Response): Promise<ConversationRequestError> {
  const body = parseJson(await response.text())
  const code = isJsonRecord(body) && typeof body.code === "string" ? body.code : null
  const message = isJsonRecord(body) && typeof body.error === "string" ? body.error : null
  if (isAccountVerificationFailure(response)) {
    return new ConversationRequestError(code, feedback.accountVerificationUnavailable)
  }
  if (code === "VISITOR_CLAIM_REQUIRED") return new ConversationRequestError(code, feedback.visitorClaimRequired)
  if (code === "CONVERSATION_NOT_FOUND") return new ConversationRequestError(code, feedback.conversationUnavailable)
  if (code === "SESSION_REQUIRED") return new ConversationRequestError(code, feedback.sessionRequired)
  return new ConversationRequestError(code, message ?? `HTTP ${response.status}`)
}
