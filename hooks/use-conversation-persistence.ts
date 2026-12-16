"use client"

import { useAuth } from "@clerk/nextjs"
import { useCallback, useEffect, useMemo, useState } from "react"

import { CONVERSATION_PREFERENCE_VERSION } from "@/lib/conversation-preferences"
import { conversationRequestError } from "@/lib/conversation-request-error"
import { createConversationFetch } from "@/lib/conversation-session"
import { AUTH_INITIALIZATION_ERROR, AUTH_INITIALIZATION_TIMEOUT_MS, loadConversationPreferences, type PreferencesResponse } from "@/lib/conversation-preferences-loader"

export function useConversationPersistence(options: {
  mode: "companion" | "guest"
  guestId?: string
  initialConversationId?: string
}) {
  const { isLoaded: authLoaded, isSignedIn, userId, getToken } = useAuth()
  const identity = userId ?? "visitor"
  const resume = Boolean(options.initialConversationId)
  const refreshSession = useCallback(() => getToken({ skipCache: true }), [getToken])
  const fetchConversation = useMemo(() => createConversationFetch(identity, refreshSession), [identity, refreshSession])
  const [authTimedOut, setAuthTimedOut] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [state, setState] = useState<{
    identity: string
    preferences: PreferencesResponse | null
    error: string | null
  } | null>(null)
  const [conversation, setConversation] = useState<{ identity: string; id: string } | null>(null)
  const activeId = conversation?.identity === identity ? conversation.id : null
  const preferences = state?.identity === identity ? state.preferences : null
  const error = !authLoaded && authTimedOut
    ? AUTH_INITIALIZATION_ERROR
    : state?.identity === identity ? state.error : null
  const isLoading = !error && (!authLoaded || !preferences)
  const historyEnabled = preferences?.historyEnabled ?? false

  useEffect(() => {
    if (authLoaded) return
    const timer = setTimeout(() => setAuthTimedOut(true), AUTH_INITIALIZATION_TIMEOUT_MS)
    return () => clearTimeout(timer)
  }, [authLoaded])

  useEffect(() => {
    if (!authLoaded) return
    let cancelled = false
    void loadConversationPreferences(identity, Boolean(isSignedIn), refreshSession, resume).then(preferences => {
      if (!cancelled) setState({ identity, preferences, error: null })
    }).catch(cause => {
      if (!cancelled) setState({ identity, preferences: null, error: cause instanceof Error ? cause.message : "无法读取保存设置" })
    })
    return () => { cancelled = true }
  }, [authLoaded, identity, isSignedIn, loadAttempt, refreshSession, resume])

  const updateHistoryEnabled = useCallback(async (enabled: boolean) => {
    const response = await fetchConversation("/api/me/conversation-preferences", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ historyEnabled: enabled, consentVersion: CONVERSATION_PREFERENCE_VERSION }),
    })
    if (!response.ok) throw await conversationRequestError(response)
    const preferences = await response.json() as PreferencesResponse
    setState({ identity, preferences, error: null })
    // Re-enabling starts a fresh saved context rather than silently resuming a
    // conversation whose temporary messages were never uploaded.
    setConversation(null)
  }, [identity, fetchConversation])

  const savedRequest = useCallback(async (content: string, signal: AbortSignal): Promise<Record<string, unknown> | null> => {
    if (isLoading) throw new Error("保存设置仍在加载，请稍后重试")
    if (error) throw new Error(error)
    if (!historyEnabled) return null
    let conversationId = activeId
    if (!conversationId) {
      const response = await fetchConversation("/api/conversations", {
        method: "POST",
        signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: options.mode, guestId: options.mode === "guest" ? options.guestId : null }),
      })
      if (!response.ok) throw await conversationRequestError(response)
      const body = await response.json() as { conversation: { id: string } }
      conversationId = body.conversation.id
      setConversation({ identity, id: conversationId })
    }
    return { persistence: "saved", conversationId, clientMessageId: crypto.randomUUID(), content }
  }, [isLoading, error, historyEnabled, options.mode, options.guestId, identity, activeId, fetchConversation])

  const resumeConversation = useCallback((conversationId: string) => {
    setConversation({ identity, id: conversationId })
  }, [identity])

  const retryPreferences = useCallback(() => {
    if (!authLoaded) {
      window.location.reload()
      return
    }
    setState(null)
    setLoadAttempt(attempt => attempt + 1)
  }, [authLoaded])

  // The conversation component remounts after sign-in. Only carry the same
  // opaque ID used by history links, never a visitor credential or message.
  const chatPath = options.mode === "guest" ? `/guests/${encodeURIComponent(options.guestId!)}` : "/support"
  const signInRedirectUrl = activeId && historyEnabled
    ? `${chatPath}?conversation=${encodeURIComponent(activeId)}`
    : undefined

  return {
    signInRedirectUrl,
    fetchConversation,
    retryPreferences,
    authLoaded,
    isSignedIn: Boolean(isSignedIn),
    historyEnabled,
    isLoading,
    error,
    savedRequest,
    resumeConversation,
    enableHistory: () => updateHistoryEnabled(true),
    disableHistory: () => updateHistoryEnabled(false),
  }
}
