'use client'

import React, { useRef, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { FaPaperPlane, FaPlus, FaClipboardList, FaChevronRight } from 'react-icons/fa'

export interface ParsedResponse {
  answer: string
  category: string
  action_steps: string[]
  key_contacts: string[]
}

export interface ChatMessage {
  id: string
  role: 'user' | 'agent'
  content: string
  parsed?: ParsedResponse | null
  timestamp: string
}

interface ChatPanelProps {
  messages: ChatMessage[]
  inputValue: string
  onInputChange: (val: string) => void
  onSend: (message: string) => void
  onNewTopic: () => void
  onGenerateChecklist: () => void
  onQuickCategory: (categoryId: string) => void
  loading: boolean
  error: string | null
  categoryLabels: { id: string; title: string }[]
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-serif font-semibold text-sm mt-3 mb-1 text-foreground">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-serif font-semibold text-base mt-3 mb-1 text-foreground">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-serif font-bold text-lg mt-4 mb-2 text-foreground">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm text-foreground/90">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm text-foreground/90">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-foreground/90">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function AgentMessageCard({ message }: { message: ChatMessage }) {
  const parsed = message.parsed
  const actionSteps = Array.isArray(parsed?.action_steps) ? parsed.action_steps : []
  const keyContacts = Array.isArray(parsed?.key_contacts) ? parsed.key_contacts : []
  const answerText = parsed?.answer ?? message.content
  const category = parsed?.category ?? ''

  return (
    <Card className="border border-border/30 bg-card shadow-sm">
      <CardContent className="p-5">
        {category && (
          <Badge className="mb-3 bg-primary/10 text-primary border-primary/20 text-xs font-medium">
            {category.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
          </Badge>
        )}
        <div className="prose-sm max-w-none">{renderMarkdown(answerText)}</div>

        {actionSteps.length > 0 && (
          <div className="mt-4">
            <Separator className="mb-3" />
            <h4 className="font-serif font-semibold text-sm text-foreground mb-2 flex items-center gap-2">
              <FaChevronRight className="text-accent text-xs" />
              Action Steps
            </h4>
            <ol className="space-y-1.5 ml-1">
              {actionSteps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-foreground/85">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-accent/15 text-accent text-xs flex items-center justify-center font-medium mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {keyContacts.length > 0 && (
          <div className="mt-4">
            <Separator className="mb-3" />
            <h4 className="font-serif font-semibold text-sm text-foreground mb-2 flex items-center gap-2">
              <FaChevronRight className="text-accent text-xs" />
              Key Contacts
            </h4>
            <ul className="space-y-1 ml-1">
              {keyContacts.map((contact, idx) => (
                <li key={idx} className="text-sm text-foreground/85 flex items-start gap-2">
                  <span className="text-primary mt-1 text-xs">--</span>
                  <span>{contact}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-3 text-[10px] text-muted-foreground/60">{message.timestamp}</div>
      </CardContent>
    </Card>
  )
}

function WelcomeState({ onQuickCategory, categoryLabels }: { onQuickCategory: (id: string) => void; categoryLabels: { id: string; title: string }[] }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-8 py-12">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
          <FaClipboardList className="text-primary text-2xl" />
        </div>
        <h3 className="font-serif text-xl font-semibold text-foreground mb-2">Welcome to Your Compliance Guide</h3>
        <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
          Get expert guidance on all regulatory requirements for opening a Mexican restaurant in Aberdeen, Scotland.
          Select a category from the sidebar or ask any compliance question below.
        </p>
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Suggested Starting Points</p>
          <div className="flex flex-wrap gap-2 justify-center">
            {categoryLabels.map((cat) => (
              <Button
                key={cat.id}
                variant="outline"
                size="sm"
                className="text-xs border-border/40 hover:bg-primary/5 hover:border-primary/30 transition-colors"
                onClick={() => onQuickCategory(cat.id)}
              >
                {cat.title}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ChatPanel({
  messages,
  inputValue,
  onInputChange,
  onSend,
  onNewTopic,
  onGenerateChecklist,
  onQuickCategory,
  loading,
  error,
  categoryLabels,
}: ChatPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, loading])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (inputValue.trim() && !loading) {
      onSend(inputValue.trim())
    }
  }

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="px-6 py-4 border-b border-border/30 bg-card/50">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="font-serif text-xl font-bold text-foreground tracking-wide">Aberdeen Restaurant Compliance Checker</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Mexican Restaurant -- Aberdeen, Scotland</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onNewTopic} className="text-xs border-border/40 hover:bg-primary/5">
              <FaPlus className="mr-1.5 text-[10px]" /> New Topic
            </Button>
            <Button size="sm" onClick={onGenerateChecklist} disabled={loading} className="text-xs bg-primary text-primary-foreground hover:bg-primary/90">
              <FaClipboardList className="mr-1.5 text-[10px]" /> Full Checklist
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categoryLabels.map((cat) => (
            <button
              key={cat.id}
              onClick={() => onQuickCategory(cat.id)}
              disabled={loading}
              className="px-3 py-1 text-[11px] rounded-full bg-secondary text-secondary-foreground hover:bg-primary/10 hover:text-primary transition-colors border border-border/20 disabled:opacity-50"
            >
              {cat.title}
            </button>
          ))}
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        {messages.length === 0 && !loading ? (
          <WelcomeState onQuickCategory={onQuickCategory} categoryLabels={categoryLabels} />
        ) : (
          <div className="p-6 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}
              >
                {msg.role === 'user' ? (
                  <div className="max-w-[80%] bg-primary text-primary-foreground rounded-2xl rounded-br-sm px-4 py-3 shadow-sm">
                    <p className="text-sm">{msg.content}</p>
                    <p className="text-[10px] mt-1 opacity-60">{msg.timestamp}</p>
                  </div>
                ) : (
                  <div className="max-w-[90%] w-full">
                    <AgentMessageCard message={msg} />
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <Card className="border border-border/30 bg-card shadow-sm max-w-[90%]">
                  <CardContent className="p-5">
                    <div className="flex items-center gap-3">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 rounded-full bg-primary animate-bounce" />
                        <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0.15s' }} />
                        <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0.3s' }} />
                      </div>
                      <span className="text-sm text-muted-foreground">Searching regulations...</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {error && (
              <div className="flex justify-start">
                <Card className="border border-destructive/30 bg-destructive/5 max-w-[90%]">
                  <CardContent className="p-4">
                    <p className="text-sm text-destructive font-medium mb-2">Unable to retrieve information</p>
                    <p className="text-xs text-muted-foreground">{error}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-2 text-xs border-destructive/30 text-destructive hover:bg-destructive/5"
                      onClick={() => {
                        if (messages.length > 0) {
                          const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')
                          if (lastUserMsg) onSend(lastUserMsg.content)
                        }
                      }}
                    >
                      Retry
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="px-6 py-4 border-t border-border/30 bg-card/50">
        <form onSubmit={handleSubmit} className="flex items-center gap-3">
          <Input
            value={inputValue}
            onChange={(e) => onInputChange(e.target.value)}
            placeholder="Ask about any compliance requirement..."
            disabled={loading}
            className="flex-1 bg-background border-border/40 focus:border-primary/50 text-sm"
          />
          <Button type="submit" disabled={loading || !inputValue.trim()} className="bg-primary text-primary-foreground hover:bg-primary/90 px-5">
            <FaPaperPlane className="text-xs" />
            <span className="ml-2 text-sm">Ask</span>
          </Button>
        </form>
      </div>
    </div>
  )
}
