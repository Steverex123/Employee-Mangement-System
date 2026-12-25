
import { useCallback, useEffect, useRef, useState } from 'react'
import {
    Bot,
    X,
    Send,
    Trash2,
    Sparkles,
    Loader2,
    MessageCircle,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'

type ChatMessage = {
    id: string
    role: 'user' | 'assistant'
    content: string
    created_at: string
    intent?: string | null
    tone?: string | null
}

export default function AIChatWidget() {
    const [isOpen, setIsOpen] = useState(false)
    const [messages, setMessages] = useState<ChatMessage[]>([])
    const [input, setInput] = useState('')
    const [loading, setLoading] = useState(false)
    const [loadingHistory, setLoadingHistory] = useState(false)
    const [clearing, setClearing] = useState(false)
    const [error, setError] = useState('')

    const messagesEndRef = useRef<HTMLDivElement>(null)

    const loadMessages = useCallback(async () => {
        setLoadingHistory(true)
        setError('')

        try {
            const {
                data: { user },
                error: authError,
            } = await supabase.auth.getUser()

            if (authError || !user) {
                throw new Error('Please sign in again.')
            }

            const { data: conversation, error: conversationError } =
                await supabase
                    .from('ai_conversations')
                    .select('id')
                    .eq('employee_id', user.id)
                    .maybeSingle()

            if (conversationError) throw conversationError

            if (!conversation) {
                setMessages([])
                return
            }

            const { data, error: messagesError } = await supabase
                .from('ai_messages')
                .select('id, role, content, created_at, intent, tone')
                .eq('conversation_id', conversation.id)
                .eq('employee_id', user.id)
                .order('created_at', { ascending: true })

            if (messagesError) throw messagesError

            setMessages((data ?? []) as ChatMessage[])
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to load chat history.'
            )
        } finally {
            setLoadingHistory(false)
        }
    }, [])

    useEffect(() => {
        if (isOpen) {
            void loadMessages()
        }
    }, [isOpen, loadMessages])

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: 'smooth',
        })
    }, [messages, loading])


    async function sendMessage(message?: string) {
        const text = (message ?? input).trim()

        if (!text || loading) return

        const now = new Date().toISOString()

        // Immediately display the employee's message
        const userMessage: ChatMessage = {
            id: crypto.randomUUID(),
            role: 'user',
            content: text,
            created_at: now,
        }

        setMessages(previous => [...previous, userMessage])
        setInput('')
        setError('')
        setLoading(true)

        try {
            const { data, error: functionError } =
                await supabase.functions.invoke('ai-chat', {
                    body: { message: text },
                })

            if (functionError) {
                let errorMessage = functionError.message

                try {
                    const response = await (
                        functionError as { context?: Response }
                    ).context?.json()

                    if (response?.error) {
                        errorMessage = response.error
                    }
                } catch {
                    // Keep the original error.
                }

                throw new Error(errorMessage)
            }

            if (!data?.reply) {
                throw new Error('The AI returned an empty response.')
            }

            // Display the AI response without reloading chat history
            const assistantMessage: ChatMessage = {
                id: crypto.randomUUID(),
                role: 'assistant',
                content: data.reply,
                created_at: new Date().toISOString(),
                intent: data.intent ?? 'general',
                tone: data.tone ?? 'neutral',
            }

            setMessages(previous => [...previous, assistantMessage])

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to send your message.'
            )
        } finally {
            setLoading(false)
        }
    }


    async function clearChat() {
        const confirmed = window.confirm(
            'Are you sure you want to clear your entire chat history?'
        )

        if (!confirmed) return

        setClearing(true)
        setError('')

        try {
            const {
                data: { user },
                error: authError,
            } = await supabase.auth.getUser()

            if (authError || !user) {
                throw new Error('Please sign in again.')
            }

            const { data: conversation, error: conversationError } =
                await supabase
                    .from('ai_conversations')
                    .select('id')
                    .eq('employee_id', user.id)
                    .maybeSingle()

            if (conversationError) throw conversationError

            if (conversation) {
                const { error: deleteError } = await supabase
                    .from('ai_messages')
                    .delete()
                    .eq('conversation_id', conversation.id)
                    .eq('employee_id', user.id)

                if (deleteError) throw deleteError
            }

            setMessages([])
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to clear chat history.'
            )
        } finally {
            setClearing(false)
        }
    }

    return (
        <>
            {/* Floating chatbot button */}
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    aria-label="Open Nexora AI"
                    className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#BEF050] text-[#11150A] shadow-[0_8px_30px_rgba(190,240,80,0.22)] transition-all duration-300 hover:scale-110 hover:shadow-[0_8px_35px_rgba(190,240,80,0.35)]"
                >
                    <Bot size={27} strokeWidth={2.2} />
                    <span className="absolute right-0 top-0 h-3 w-3 rounded-full border-2 border-[#0C0D10] bg-green-500" />
                </button>
            )}

            {/* Chat popup */}
            {isOpen && (
                <div className="fixed bottom-6 right-6 z-50 flex h-[min(620px,calc(100dvh-48px))] w-[380px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121419] shadow-2xl shadow-black/50">

                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#171A20] px-4 py-4">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#BEF050]/10 text-[#BEF050]">
                                <Bot size={23} />
                            </div>

                            <div>
                                <h3 className="text-sm font-semibold text-white">
                                    Nexora AI
                                </h3>
                                <div className="mt-0.5 flex items-center gap-1.5">
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#BEF050]" />
                                    <span className="text-xs text-gray-400">
                                        Your workplace assistant
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
                            <button
                                onClick={clearChat}
                                disabled={clearing || messages.length === 0}
                                title="Clear chat"
                                aria-label="Clear chat"
                                className="rounded-lg p-2 text-gray-400 transition hover:bg-white/[0.06] hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                                {clearing ? (
                                    <Loader2 size={17} className="animate-spin" />
                                ) : (
                                    <Trash2 size={17} />
                                )}
                            </button>

                            <button
                                onClick={() => setIsOpen(false)}
                                title="Close chat"
                                aria-label="Close chat"
                                className="rounded-lg p-2 text-gray-400 transition hover:bg-white/[0.06] hover:text-white"
                            >
                                <X size={19} />
                            </button>
                        </div>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5">
                        {loadingHistory ? (
                            <div className="flex h-full items-center justify-center">
                                <Loader2
                                    size={24}
                                    className="animate-spin text-[#BEF050]"
                                />
                            </div>
                        ) : messages.length === 0 ? (
                            <div className="flex h-full flex-col items-center justify-center text-center">
                                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#BEF050]/10 text-[#BEF050]">
                                    <Sparkles size={27} />
                                </div>

                                <h3 className="text-base font-semibold text-white">
                                    How can I help you?
                                </h3>

                                <p className="mt-2 max-w-[260px] text-xs leading-5 text-gray-400">
                                    Ask me about your tasks, attendance, or
                                    workplace problems.
                                </p>

                                <div className="mt-6 w-full space-y-2">
                                    {[
                                        'I have a task-related problem',
                                        'I need help with my work',
                                        'I have an attendance query',
                                    ].map((suggestion) => (
                                        <button
                                            key={suggestion}
                                            onClick={() => sendMessage(suggestion)}
                                            disabled={loading}
                                            className="w-full rounded-xl border border-white/[0.07] bg-[#1A1D23] px-3 py-3 text-left text-xs text-gray-300 transition hover:border-[#BEF050]/30 hover:bg-[#BEF050]/[0.05] hover:text-white disabled:opacity-50"
                                        >
                                            {suggestion}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            messages.map((message) => (
                                <div
                                    key={message.id}
                                    className={`flex ${message.role === 'user'
                                            ? 'justify-end'
                                            : 'justify-start'
                                        }`}
                                >
                                    <div
                                        className={`max-w-[85%] rounded-2xl px-3.5 py-3 ${message.role === 'user'
                                                ? 'rounded-br-md bg-[#BEF050] text-[#11150A]'
                                                : 'rounded-bl-md border border-white/[0.06] bg-[#1B1E24] text-gray-200'
                                            }`}
                                    >
                                        <p className="whitespace-pre-wrap break-words text-[13px] leading-5">
                                            {message.content}
                                        </p>

                                        <p
                                            className={`mt-2 text-[10px] ${message.role === 'user'
                                                    ? 'text-[#11150A]/60'
                                                    : 'text-gray-500'
                                                }`}
                                        >
                                            {new Date(
                                                message.created_at
                                            ).toLocaleTimeString([], {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            })}
                                        </p>

                                        {message.role === 'assistant' &&
                                            message.intent && (
                                                <div className="mt-2 border-t border-white/[0.06] pt-2 text-[10px] text-gray-500">
                                                    Intent: {message.intent}
                                                </div>
                                            )}
                                    </div>
                                </div>
                            ))
                        )}

                        {loading && (
                            <div className="flex justify-start">
                                <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-white/[0.06] bg-[#1B1E24] px-4 py-3">
                                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#BEF050]" />
                                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#BEF050] [animation-delay:150ms]" />
                                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#BEF050] [animation-delay:300ms]" />
                                </div>
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>

                    {/* Error */}
                    {error && (
                        <div className="mx-4 mb-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                            {error}
                        </div>
                    )}

                    {/* Input */}
                    <form
                        onSubmit={(e) => {
                            e.preventDefault()
                            void sendMessage()
                        }}
                        className="border-t border-white/[0.07] bg-[#171A20] p-3"
                    >
                        <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0C0D10] px-3 py-2 focus-within:border-[#BEF050]/40">
                            <input
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Ask Nexora AI..."
                                disabled={loading || loadingHistory}
                                maxLength={2000}
                                className="min-w-0 flex-1 bg-transparent py-1 text-sm text-white outline-none placeholder:text-gray-500 disabled:opacity-50"
                            />

                            <button
                                type="submit"
                                disabled={!input.trim() || loading || loadingHistory}
                                aria-label="Send message"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#BEF050] text-[#11150A] transition hover:bg-[#d0ff68] disabled:cursor-not-allowed disabled:opacity-30"
                            >
                                {loading ? (
                                    <Loader2 size={17} className="animate-spin" />
                                ) : (
                                    <Send size={16} />
                                )}
                            </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between px-1">
                            <span className="text-[10px] text-gray-500">
                                <MessageCircle
                                    size={11}
                                    className="mr-1 inline"
                                />
                                Private employee chat
                            </span>
                            <span className="text-[10px] text-gray-600">
                                Powered by Nexora AI
                            </span>
                        </div>
                    </form>
                </div>
            )}
        </>
    )
}
