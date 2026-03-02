'use client'

import React, { useState, useCallback, useRef } from 'react'
import { callAIAgent, AIAgentResponse, extractText } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import ComplianceSidebar, { ComplianceCategory, CategoryStatus } from './sections/ComplianceSidebar'
import ChatPanel, { ChatMessage, ParsedResponse } from './sections/ChatPanel'
import { FaUtensils, FaBuilding, FaWineGlassAlt, FaUsers, FaFileInvoiceDollar } from 'react-icons/fa'

const AGENT_ID = '69a4f85825f652abb03c4430'

// --- ErrorBoundary ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Starter questions ---
const STARTER_QUESTIONS: Record<string, string> = {
  food_safety: 'What are all the food safety and hygiene requirements for opening a Mexican restaurant in Aberdeen, Scotland? Include certifications, HACCP plans, and registration requirements.',
  premises: 'What premises licensing, planning permission, and building requirements do I need for a restaurant in Aberdeen? Include fire safety and accessibility.',
  alcohol: 'What is the complete process for obtaining an alcohol licence for a restaurant in Aberdeen? Include the Licensing (Scotland) Act 2005 requirements and Aberdeen Licensing Board procedures.',
  employment: 'What are the employment and staffing legal requirements for a restaurant business in Scotland? Include right to work checks, PAYE, pensions, contracts, and minimum wage.',
  tax: 'What are the business registration and tax obligations for opening a restaurant in Aberdeen? Include Companies House, HMRC, VAT, corporation tax, and business rates.',
}

const FULL_CHECKLIST_PROMPT = 'Generate a comprehensive compliance checklist for opening a Mexican restaurant in Aberdeen, Scotland. Cover all 5 areas in detail: 1) Food Safety & Hygiene, 2) Premises & Planning, 3) Alcohol Licensing, 4) Employment & Staffing, 5) Business Registration & Tax. For each area, list every specific requirement, the responsible regulatory body, estimated timeline, and any fees involved.'

// --- Sample data ---
const SAMPLE_MESSAGES: ChatMessage[] = [
  {
    id: 'sample-1',
    role: 'user',
    content: 'What food safety requirements do I need for a Mexican restaurant in Aberdeen?',
    timestamp: '10:30 AM',
  },
  {
    id: 'sample-2',
    role: 'agent',
    content: '',
    parsed: {
      answer: '## Food Safety & Hygiene Requirements\n\nTo open a Mexican restaurant in Aberdeen, you must comply with several food safety regulations:\n\n### Registration with Aberdeen City Council\nAll food businesses must register with the local authority **at least 28 days** before opening. Registration is free and can be done online through the Aberdeen City Council website.\n\n### Food Hygiene Certificate\nAt least one person on-site must hold a **Level 2 Food Hygiene Certificate**. For a Mexican restaurant handling raw meats, chilies, and fresh ingredients, this is essential.\n\n### HACCP Plan\nYou must develop and implement a **Hazard Analysis and Critical Control Points (HACCP)** plan covering:\n- Temperature control for ingredients like raw meats and dairy\n- Cross-contamination prevention\n- Allergen management (critical for dishes using nuts, gluten, dairy)\n- Safe storage of fresh chilies and spices\n\n### Food Standards Scotland (FSS)\nYour business must comply with FSS regulations including the **Food Hygiene (Scotland) Regulations 2006** and maintain proper documentation.',
      category: 'food_safety',
      action_steps: [
        'Register your food business with Aberdeen City Council at least 28 days before opening',
        'Obtain Level 2 Food Hygiene Certificates for key staff members',
        'Develop a comprehensive HACCP plan specific to Mexican cuisine',
        'Set up allergen information displays for all menu items',
        'Arrange an initial Environmental Health inspection',
      ],
      key_contacts: [
        'Aberdeen City Council Environmental Health -- 01224 523700',
        'Food Standards Scotland -- info@fss.scot',
        'Royal Environmental Health Institute of Scotland (REHIS) -- for training courses',
      ],
    },
    timestamp: '10:31 AM',
  },
]

const SAMPLE_STATUSES: Record<string, CategoryStatus> = {
  food_safety: 'reviewed',
  premises: 'in_progress',
  alcohol: 'not_started',
  employment: 'not_started',
  tax: 'not_started',
}

// --- Response parser ---
function parseAgentResponse(result: AIAgentResponse): ParsedResponse | null {
  if (!result.success) return null

  const directResult = result?.response?.result
  if (directResult && typeof directResult === 'object' && directResult.answer) {
    return {
      answer: directResult.answer ?? '',
      category: directResult.category ?? 'general',
      action_steps: Array.isArray(directResult.action_steps) ? directResult.action_steps : [],
      key_contacts: Array.isArray(directResult.key_contacts) ? directResult.key_contacts : [],
    }
  }

  const rawText = result.raw_response || JSON.stringify(result.response)
  const parsed = parseLLMJson(rawText)
  if (parsed && typeof parsed === 'object') {
    const source = parsed.answer ? parsed : parsed.result?.answer ? parsed.result : parsed.response?.result?.answer ? parsed.response.result : null
    if (source) {
      return {
        answer: source.answer ?? '',
        category: source.category ?? 'general',
        action_steps: Array.isArray(source.action_steps) ? source.action_steps : [],
        key_contacts: Array.isArray(source.key_contacts) ? source.key_contacts : [],
      }
    }
  }

  return {
    answer: extractText(result.response) || 'No response received.',
    category: 'general',
    action_steps: [],
    key_contacts: [],
  }
}

// --- Generate session ID ---
function generateSessionId(): string {
  return 'sess-' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36)
}

// --- Initial categories ---
function createCategories(): ComplianceCategory[] {
  return [
    {
      id: 'food_safety',
      title: 'Food Safety & Hygiene',
      description: 'HACCP plans, certifications, food handler training, and Environmental Health registration.',
      icon: <FaUtensils className="text-sm" />,
      starterQuestion: STARTER_QUESTIONS.food_safety,
      status: 'not_started' as CategoryStatus,
    },
    {
      id: 'premises',
      title: 'Premises & Planning',
      description: 'Planning permission, building standards, fire safety, and accessibility requirements.',
      icon: <FaBuilding className="text-sm" />,
      starterQuestion: STARTER_QUESTIONS.premises,
      status: 'not_started' as CategoryStatus,
    },
    {
      id: 'alcohol',
      title: 'Alcohol Licensing',
      description: 'Licensing (Scotland) Act 2005, Aberdeen Licensing Board procedures, and training.',
      icon: <FaWineGlassAlt className="text-sm" />,
      starterQuestion: STARTER_QUESTIONS.alcohol,
      status: 'not_started' as CategoryStatus,
    },
    {
      id: 'employment',
      title: 'Employment & Staffing',
      description: 'Right to work checks, PAYE registration, pensions, contracts, and minimum wage.',
      icon: <FaUsers className="text-sm" />,
      starterQuestion: STARTER_QUESTIONS.employment,
      status: 'not_started' as CategoryStatus,
    },
    {
      id: 'tax',
      title: 'Business Registration & Tax',
      description: 'Companies House, HMRC, VAT registration, corporation tax, and business rates.',
      icon: <FaFileInvoiceDollar className="text-sm" />,
      starterQuestion: STARTER_QUESTIONS.tax,
      status: 'not_started' as CategoryStatus,
    },
  ]
}

// --- Main Page ---
export default function Page() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showSample, setShowSample] = useState(false)
  const [categories, setCategories] = useState<ComplianceCategory[]>(createCategories)
  const sessionIdRef = useRef(generateSessionId())

  const categoryLabels = categories.map((c) => ({ id: c.id, title: c.title }))

  // Apply sample data
  const displayMessages = showSample && messages.length === 0 ? SAMPLE_MESSAGES : messages
  const displayCategories = showSample && messages.length === 0
    ? categories.map((c) => ({ ...c, status: (SAMPLE_STATUSES[c.id] ?? c.status) as CategoryStatus }))
    : categories

  const handleSend = useCallback(async (message: string) => {
    setError(null)
    setInputValue('')

    const userMsg: ChatMessage = {
      id: 'msg-' + Date.now().toString(36),
      role: 'user',
      content: message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
    setMessages((prev) => [...prev, userMsg])
    setLoading(true)
    setActiveAgentId(AGENT_ID)

    const maxRetries = 2
    let lastError = ''

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        if (attempt > 0) {
          await new Promise((r) => setTimeout(r, 1500 * attempt))
        }

        const result = await callAIAgent(message, AGENT_ID, { session_id: sessionIdRef.current })

        if (!result.success && result.error?.toLowerCase().includes('network') && attempt < maxRetries) {
          lastError = result.error || 'Network error'
          continue
        }

        const parsed = parseAgentResponse(result)

        const agentMsg: ChatMessage = {
          id: 'msg-' + Date.now().toString(36) + '-r',
          role: 'agent',
          content: parsed?.answer ?? extractText(result.response) ?? 'No response received.',
          parsed,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
        setMessages((prev) => [...prev, agentMsg])

        if (parsed?.category && parsed.category !== 'general') {
          setCategories((prev) =>
            prev.map((c) =>
              c.id === parsed.category && c.status === 'not_started'
                ? { ...c, status: 'in_progress' as CategoryStatus }
                : c
            )
          )
        }

        setLoading(false)
        setActiveAgentId(null)
        return
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'An unexpected error occurred.'
        if (attempt < maxRetries) continue
      }
    }

    setError(lastError || 'Unable to connect. Please try again.')
    setLoading(false)
    setActiveAgentId(null)
  }, [])

  const handleCategoryClick = useCallback((category: ComplianceCategory) => {
    if (loading) return
    handleSend(category.starterQuestion)
  }, [loading, handleSend])

  const handleStatusToggle = useCallback((categoryId: string) => {
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id !== categoryId) return c
        const next: CategoryStatus = c.status === 'not_started' ? 'in_progress' : c.status === 'in_progress' ? 'reviewed' : 'not_started'
        return { ...c, status: next }
      })
    )
  }, [])

  const handleNewTopic = useCallback(() => {
    setMessages([])
    setError(null)
    setInputValue('')
    sessionIdRef.current = generateSessionId()
  }, [])

  const handleGenerateChecklist = useCallback(() => {
    if (loading) return
    handleSend(FULL_CHECKLIST_PROMPT)
  }, [loading, handleSend])

  const handleQuickCategory = useCallback((categoryId: string) => {
    if (loading) return
    const question = STARTER_QUESTIONS[categoryId]
    if (question) handleSend(question)
  }, [loading, handleSend])

  const handleSampleToggle = useCallback((val: boolean) => {
    setShowSample(val)
  }, [])

  return (
    <ErrorBoundary>
      <div className="min-h-screen h-screen bg-background text-foreground flex overflow-hidden">
        <div className="w-[30%] min-w-[280px] max-w-[380px] h-full">
          <ComplianceSidebar
            categories={displayCategories}
            onCategoryClick={handleCategoryClick}
            onStatusToggle={handleStatusToggle}
            showSample={showSample}
            onSampleToggle={handleSampleToggle}
            activeAgentId={activeAgentId}
          />
        </div>
        <div className="flex-1 h-full">
          <ChatPanel
            messages={displayMessages}
            inputValue={inputValue}
            onInputChange={setInputValue}
            onSend={handleSend}
            onNewTopic={handleNewTopic}
            onGenerateChecklist={handleGenerateChecklist}
            onQuickCategory={handleQuickCategory}
            loading={loading}
            error={error}
            categoryLabels={categoryLabels}
          />
        </div>
      </div>
    </ErrorBoundary>
  )
}
