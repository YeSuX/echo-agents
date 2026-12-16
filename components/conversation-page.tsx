"use client"

import { useAuth } from "@clerk/nextjs"
import { VisitorHistoryClaim } from "@/components/visitor-history-claim"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import { ArrowLeftIcon, SendIcon, SquareIcon } from "lucide-react"

import { AgentMarkdown } from "@/components/agent-markdown"
import { AuthControls } from "@/components/auth-controls"
import { ConversationSaveControl } from "@/components/conversation-save-control"
import {
  DeepSeekConfigTrigger,
  useDeepSeekConfig,
} from "@/components/deepseek-config-provider"
import { SupportResourcesDropdown } from "@/components/support-resources-dropdown"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  deriveSelfHelpFromConversation,
  mergeSelfHelpDeduped,
  type SelfHelpPanelItem,
} from "@/lib/derive-self-help"
import feedback from "@/data/beta-feedback.zh-CN.json"
import { ConversationRequestError, conversationRequestError } from "@/lib/conversation-request-error"
import { sseItemsToPanelItems } from "@/lib/sse-self-help"
import { consumeChatStream } from "@/lib/sse-chat"
import { AgentThinking } from "@/components/agent-thinking"
import { cn } from "@/lib/utils"
import {
  MAX_CHAT_INPUT_CHARS,
  toChatApiMessages,
} from "@/lib/chat-context"
import { loadConversationHistory } from "@/lib/conversation-history"
import { conversationToStoryDraft, createStoryDraft, writeStoryDraft } from "@/lib/story-contribution"
import { useConversationPersistence } from "@/hooks/use-conversation-persistence"

import { GUEST_OPENING } from "@/data/guests"

const AGENT_OPENING = GUEST_OPENING

export type MessageRole = "agent" | "user"
export type ConversationMessage = {
  id: string
  role: MessageRole
  content: string
  isFallback?: boolean
}

type ConversationPageProps = {
  guestId: string
  guestName: string
  initialMessages?: ConversationMessage[]
  initialConversationId?: string
}

function conversationUserText(messages: ConversationMessage[]): string {
  return messages
    .filter((m) => m.role === "user")
    .map((m) => m.content)
    .join("\n")
}


export function ConversationPage(props: ConversationPageProps) {
  const { userId } = useAuth()
  return <ConversationContent key={JSON.stringify([userId, props.initialConversationId, props.guestId])} {...props} />
}

function ConversationContent({
  guestId,
  guestName,
  initialMessages = [],
  initialConversationId,
}: ConversationPageProps) {
  const { deepseekRequestFields } = useDeepSeekConfig()
  const persistence = useConversationPersistence({
    initialConversationId,
    mode: "guest",
    guestId,
  })
  const { isLoading: preferencesLoading, resumeConversation, fetchConversation } = persistence
  const [conversationMissing, setConversationMissing] = useState(false)
  const persistenceUnavailable = preferencesLoading || Boolean(persistence.error)
  const [loadedHistoryId, setLoadedHistoryId] = useState<string | undefined>(undefined)
  const historyLoading = Boolean(initialConversationId && loadedHistoryId !== initialConversationId)
  const composerBlocked = historyLoading || conversationMissing || persistenceUnavailable
  const [input, setInput] = useState("")
  const [messages, setMessages] = useState<ConversationMessage[]>(() => {
    if (initialMessages.length > 0) return initialMessages
    return [
      {
        id: "opening",
        role: "agent",
        content: AGENT_OPENING,
      },
    ]
  })
  const messagesRef = useRef(messages)
  messagesRef.current = messages
  const [selfHelpItems, setSelfHelpItems] = useState<SelfHelpPanelItem[]>([])
  const [isSending, setIsSending] = useState(false)
  const [streamingContent, setStreamingContent] = useState("")
  const [error, setError] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  const prepareStoryDraft = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (isSending || historyLoading) {
      event.preventDefault()
      setError("Please wait for history to load and stop generation or wait for the reply before sharing.")
      return
    }
    try {
      writeStoryDraft(sessionStorage, createStoryDraft(conversationToStoryDraft(messagesRef.current)))
    } catch {
      event.preventDefault()
      setError("The browser could not retain your draft. Copy the conversation before leaving.")
    }
  }

  useEffect(() => {
    const viewport = scrollRef.current
    viewport?.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" })
  }, [messages, streamingContent])

  useEffect(() => {
    if (!initialConversationId || persistenceUnavailable || !historyLoading) return
    let cancelled = false
    const historyAbort = new AbortController()
    void loadConversationHistory(initialConversationId, historyAbort.signal, fetchConversation)
      .then((body) => {
        if (cancelled) return
        if (body.conversation.mode !== "guest" || body.conversation.guestId !== guestId) {
          throw new ConversationRequestError("CONVERSATION_NOT_FOUND", feedback.conversationUnavailable)
        }
        resumeConversation(initialConversationId)
        const restored: ConversationMessage[] = [
          { id: "opening", role: "agent", content: AGENT_OPENING },
        ]
        for (const turn of body.turns) {
          restored.push({
            id: `${turn.id}-user`,
            role: "user",
            content: turn.userContent,
          })
          if (turn.status === "completed" && turn.assistantContent) {
            restored.push({
              id: `${turn.id}-agent`,
              role: "agent",
              content: turn.assistantContent,
            })
          } else if (turn.status !== "pending") {
            restored.push({
              id: `${turn.id}-status`,
              role: "agent",
              content: "这次回复没有完整保存，你可以重新发送上一条消息。",
              isFallback: true,
            })
          }
        }
        setMessages(restored)
        setLoadedHistoryId(initialConversationId)
      })
      .catch((cause) => {
        if (!cancelled) {
          setConversationMissing(cause instanceof ConversationRequestError && cause.code === "CONVERSATION_NOT_FOUND")
          setError(cause instanceof TypeError ? feedback.networkFailure : cause instanceof Error ? cause.message : "读取对话失败")
        }
      })
    return () => {
      cancelled = true
      historyAbort.abort()
    }
  }, [guestId, initialConversationId, historyLoading, persistenceUnavailable, resumeConversation, fetchConversation])

  const handleSend = useCallback(async () => {
    const text = input.trim()
    if (!text || isSending || composerBlocked) return
    setInput("")
    setError(null)
    const userMsg: ConversationMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
    }
    const nextMessages = [...messages, userMsg]
    setMessages(nextMessages)
    const derived = deriveSelfHelpFromConversation(
      conversationUserText(nextMessages),
    )
    setSelfHelpItems((prev) => mergeSelfHelpDeduped(prev, derived))
    setIsSending(true)
    setStreamingContent("")

    abortRef.current = new AbortController()
    const signal = abortRef.current.signal

    let fullContent = ""

    try {
      const savedBody = await persistence.savedRequest(text, signal)
      const requestBody = savedBody ?? {
        persistence: "ephemeral",
        guestId,
        messages: toChatApiMessages(nextMessages),
      }
      const send = savedBody ? fetchConversation : fetch
      const res = await send("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...requestBody, ...deepseekRequestFields }),
        signal,
      })

      if (!res.ok) throw await conversationRequestError(res)

      await consumeChatStream(res, {
        onUpdate: (state) => {
          fullContent = state.content
          setStreamingContent(state.content)
        },
        onSelfHelp: (items) => {
          const panel = sseItemsToPanelItems(items)
          setSelfHelpItems((prev) => mergeSelfHelpDeduped(prev, panel))
        },
        onPersistenceError: () => {
          setError("The reply could not be saved. Copy it before retrying.")
        },
      })

      setStreamingContent("")
      setMessages((prev) => [
        ...prev,
        {
          id: `agent-${Date.now()}`,
          role: "agent",
          content: fullContent || "（没有收到回复，请重试。）",
        },
      ])
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") {
        setStreamingContent("")
        setMessages((prev) => [
          ...prev,
          {
            id: `agent-${Date.now()}`,
            role: "agent",
            content: fullContent.trim()
              ? `${fullContent.trim()}\n\n（已停止生成）`
              : "已停下。你可以换个问题继续，或者先离开一会儿。",
            isFallback: !fullContent.trim(),
          },
        ])
        return
      }
      if (e instanceof ConversationRequestError && e.code === "SESSION_REQUIRED") {
        setMessages(prev => prev.filter(message => message !== userMsg))
        setInput(current => current || text)
        setError(feedback.sessionSendFailed)
        return
      }
      if (e instanceof ConversationRequestError && e.code === "CONVERSATION_NOT_FOUND") {
        setConversationMissing(true)
        setError(e.message)
        return
      }
      setError(e instanceof TypeError ? feedback.networkFailure : e instanceof Error ? e.message : "发送失败，请重试")
      setMessages((prev) => [
        ...prev,
        {
          id: `agent-${Date.now()}`,
          role: "agent",
          content: "抱歉，暂时无法回复。请检查网络或稍后再试。",
          isFallback: true,
        },
      ])
    } finally {
      setIsSending(false)
      abortRef.current = null
    }
  }, [guestId, input, isSending, composerBlocked, messages, deepseekRequestFields, persistence, fetchConversation])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      void handleSend()
    }
  }

  return (
    <div className="flex h-dvh flex-col bg-background">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b bg-background px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Button variant="ghost" size="icon" className="shrink-0" asChild>
            <Link href="/guests" aria-label="返回嘉宾列表">
              <ArrowLeftIcon className="size-5" />
            </Link>
          </Button>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">与「{guestName}」体验主题对话</p>
            <p className="truncate text-xs text-muted-foreground">
              <Link href="/learn" className="underline-offset-2 hover:underline">
                科普
              </Link>
              <span className="mx-1.5">·</span>
              <Link
                href="/stories"
                className="underline-offset-2 hover:underline"
              >
                案例
              </Link>
            </p>
          </div>
          <div
            className="hidden size-12 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground sm:flex"
            aria-hidden
          >
            <span className="text-xs">插画</span>
          </div>
        </div>
        <DeepSeekConfigTrigger />
        <VisitorHistoryClaim blocked={isSending} onClaimed={() => {
            if (initialConversationId && loadedHistoryId !== initialConversationId) window.location.reload()
          }} />
        <ConversationSaveControl
          isSignedIn={persistence.isSignedIn}
          historyEnabled={persistence.historyEnabled}
          isLoading={persistence.isLoading}
          loadError={persistence.error}
          onRetry={persistence.retryPreferences}
          onEnable={persistence.enableHistory}
          onDisable={persistence.disableHistory}
        />
        <AuthControls compact signInRedirectUrl={persistence.signInRedirectUrl} busy={isSending} />
        <SupportResourcesDropdown />
      </header>

      {historyLoading && !error && !persistenceUnavailable && <p className="shrink-0 border-b px-4 py-2 text-sm text-muted-foreground" role="status">正在读取对话记录…</p>}
      {(error || persistence.error) && (
        <div
          className="shrink-0 border-b border-destructive/20 bg-destructive/10 px-4 py-2 text-sm text-destructive"
          role="alert"
        >
          {error || persistence.error}
          {historyLoading && error && !conversationMissing && (
            <button type="button" className="ml-2 underline" onClick={() => {
              setError(null)
              persistence.retryPreferences()
            }}>重新读取对话</button>
          )}
          {conversationMissing && (
            <a className="ml-2 underline" href={`/guests/${encodeURIComponent(guestId)}`} target="_blank" rel="noopener noreferrer">{feedback.newConversation}</a>
          )}
        </div>
      )}

      {selfHelpItems.length > 0 && (
        <div className="shrink-0 border-b bg-muted/30 px-4 py-2">
          <p className="mb-1 text-xs font-medium text-muted-foreground">
            推荐资源
          </p>
          <div className="flex flex-wrap gap-2">
            {selfHelpItems.map((item) => (
              <a
                key={item.id}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border bg-background px-2.5 py-1 text-xs underline-offset-2 hover:underline"
              >
                {item.title}
              </a>
            ))}
          </div>
        </div>
      )}

      <ScrollArea viewportRef={scrollRef} className="min-h-0 flex-1">
        <main
          className="flex flex-col px-4 py-4"
          aria-live="polite"
          aria-relevant="additions"
        >
          <div className="mx-auto w-full max-w-2xl space-y-4">
            {messages.map((msg) =>
              msg.role === "agent" ? (
                <AgentBubble
                  key={msg.id}
                  guestName={guestName}
                  content={msg.content}
                  isFallback={msg.isFallback}
                />
              ) : (
                <UserBubble key={msg.id} content={msg.content} />
              ),
            )}
            {isSending && (
              <AgentBubble
                guestName={guestName}
                content={streamingContent}
                streaming
                className={cn(streamingContent && "opacity-90")}
              />
            )}
          </div>
        </main>
      </ScrollArea>

      <div className="shrink-0 border-t bg-background p-4">
        <div className="mx-auto flex max-w-2xl gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入你想问的…（例如 ta 的经历、态度或观点）"
            className="min-w-0"
            disabled={isSending || composerBlocked}
            maxLength={MAX_CHAT_INPUT_CHARS}
            aria-label="输入你想问的问题"
          />
          {isSending ? (
            <Button
              type="button"
              size="icon"
              variant="outline"
              onClick={() => abortRef.current?.abort()}
              aria-label="停止生成"
            >
              <SquareIcon className="size-3.5 fill-current" />
            </Button>
          ) : (
            <Button
              type="button"
              size="icon"
              onClick={() => void handleSend()}
              disabled={!input.trim() || composerBlocked}
              aria-label="发送"
            >
              <SendIcon className="size-4" />
            </Button>
          )}
        </div>
      </div>

      <footer className="shrink-0 border-t px-4 py-2 text-center text-xs text-muted-foreground">
        <Link href="/guests" className="underline-offset-4 hover:underline">
          返回列表
        </Link>
        <span className="mx-2">·</span>
        <Link
          href="/support/end"
          className="underline-offset-4 hover:underline"
          onClick={prepareStoryDraft}
        >
          结束对话
        </Link>
        <span className="mx-2">·</span>
        <span>支持资源见顶部入口</span>
      </footer>
    </div>
  )
}

function AgentBubble({
  guestName,
  content,
  isFallback,
  streaming,
  className,
}: {
  guestName: string
  content: string
  isFallback?: boolean
  streaming?: boolean
  className?: string
}) {
  return (
    <div className={cn("flex justify-start", className)}>
      <div
        className={cn(
          "max-w-[85%] rounded-2xl rounded-bl-md px-4 py-2.5 text-sm",
          isFallback
            ? "border border-border bg-muted/50 text-muted-foreground"
            : "bg-muted text-foreground",
        )}
      >
        <p className="mb-0.5 font-medium text-muted-foreground">
          {guestName}
        </p>
        {streaming && !content && <AgentThinking />}
        {streaming && content && <p className="whitespace-pre-wrap">{content}</p>}
        {!streaming && <AgentMarkdown content={content} />}
      </div>
    </div>
  )
}

function UserBubble({ content }: { content: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] rounded-2xl rounded-br-md border bg-background px-4 py-2.5 text-sm text-foreground">
        <p className="whitespace-pre-wrap">{content}</p>
      </div>
    </div>
  )
}
