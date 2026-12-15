import feedback from "@/data/beta-feedback.zh-CN.json"
import { conversationRequestError } from "@/lib/conversation-request-error"
import { createConversationFetch } from "@/lib/conversation-session"

export const AUTH_INITIALIZATION_TIMEOUT_MS = 15_000
export const PREFERENCES_INITIALIZATION_TIMEOUT_MS = 15_000
export const AUTH_INITIALIZATION_ERROR = feedback.authUnavailable
export const PREFERENCES_INITIALIZATION_ERROR = "读取保存设置超时，请重试。当前消息尚未发送。"

export type PreferencesResponse = {
  historyEnabled: boolean
  consentVersion: string | null
  consentedAt: number | null
}

// Share startup across Strict Mode remounts to avoid replacing visitor cookies.
const bootstraps = new Map<string, Promise<PreferencesResponse>>()

export function loadConversationPreferences(
  identity: string,
  signedIn: boolean,
  refreshSession: () => Promise<string | null>,
  resume = false,
): Promise<PreferencesResponse> {
  // A new chat may create a visitor. An existing link must keep its original credential.
  const bootstrapKey = !signedIn && resume ? "visitor:resume" : identity
  const existing = bootstraps.get(bootstrapKey)
  if (existing) return existing
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout>
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(PREFERENCES_INITIALIZATION_ERROR))
      controller.abort()
    }, PREFERENCES_INITIALIZATION_TIMEOUT_MS)
  })
  const request = signedIn || resume ? createConversationFetch(identity, refreshSession) : fetch
  const fetchPreferences = async () => {
    if (controller.signal.aborted) throw new Error(PREFERENCES_INITIALIZATION_ERROR)
    const response = await request(signedIn ? "/api/me/conversation-preferences" : "/api/visitor-session", {
      method: signedIn ? "GET" : "POST",
      cache: "no-store",
      signal: controller.signal,
    })
    if (!response.ok) throw await conversationRequestError(response)
    const body: unknown = await response.json()
    if (!body || typeof body !== "object" || !("historyEnabled" in body) || typeof body.historyEnabled !== "boolean") {
      throw new Error("保存设置返回异常，请重试。")
    }
    return {
      historyEnabled: body.historyEnabled,
      consentVersion: "consentVersion" in body && typeof body.consentVersion === "string" ? body.consentVersion : null,
      consentedAt: "consentedAt" in body && typeof body.consentedAt === "number" ? body.consentedAt : null,
    }
  }
  const loadWithRetry = async () => {
    try {
      return await fetchPreferences()
    } catch (cause) {
      if (controller.signal.aborted || !(cause instanceof TypeError)) throw cause
    }
    return await fetchPreferences()
  }
  const operation = Promise.resolve().then(async () => {
    if (!signedIn && navigator.locks) {
      return await navigator.locks.request("rayin-visitor-bootstrap", { signal: controller.signal }, loadWithRetry)
    }
    return await loadWithRetry()
  })
  const pending = Promise.race([operation, timeout]).catch(cause => {
    if (cause instanceof TypeError) throw new Error(feedback.networkFailure)
    throw cause
  }).finally(() => {
    clearTimeout(timer)
    if (bootstraps.get(bootstrapKey) === pending) bootstraps.delete(bootstrapKey)
  })
  bootstraps.set(bootstrapKey, pending)
  return pending
}
