'use client'

import React from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
// Icons are passed via category.icon prop from page.tsx

export type CategoryStatus = 'not_started' | 'in_progress' | 'reviewed'

export interface ComplianceCategory {
  id: string
  title: string
  description: string
  icon: React.ReactNode
  starterQuestion: string
  status: CategoryStatus
}

interface ComplianceSidebarProps {
  categories: ComplianceCategory[]
  onCategoryClick: (category: ComplianceCategory) => void
  onStatusToggle: (categoryId: string) => void
  showSample: boolean
  onSampleToggle: (val: boolean) => void
  activeAgentId: string | null
}

const statusLabels: Record<CategoryStatus, string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  reviewed: 'Reviewed',
}

const statusColors: Record<CategoryStatus, string> = {
  not_started: 'bg-muted text-muted-foreground',
  in_progress: 'bg-accent text-accent-foreground',
  reviewed: 'bg-primary text-primary-foreground',
}

export default function ComplianceSidebar({
  categories,
  onCategoryClick,
  onStatusToggle,
  showSample,
  onSampleToggle,
  activeAgentId,
}: ComplianceSidebarProps) {
  const reviewedCount = categories.filter((c) => c.status === 'reviewed').length
  const progressPercent = (reviewedCount / categories.length) * 100

  return (
    <div className="h-full flex flex-col bg-card border-r border-border/40">
      <div className="p-6 border-b border-border/30">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif text-lg font-semibold text-foreground tracking-wide">Compliance Tracker</h2>
          <div className="flex items-center gap-2">
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
            <Switch id="sample-toggle" checked={showSample} onCheckedChange={onSampleToggle} />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{reviewedCount} of {categories.length} categories reviewed</span>
            <span>{Math.round(progressPercent)}%</span>
          </div>
          <Progress value={progressPercent} className="h-2" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {categories.map((cat) => (
          <Card
            key={cat.id}
            className={cn(
              'cursor-pointer transition-all duration-200 hover:shadow-md border border-border/30',
              activeAgentId ? 'opacity-80' : 'hover:border-primary/40'
            )}
            onClick={() => {
              if (!activeAgentId) onCategoryClick(cat)
            }}
          >
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                  {cat.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="font-serif text-sm font-semibold text-foreground truncate">{cat.title}</h3>
                    <Badge
                      className={cn('text-[10px] px-2 py-0.5 cursor-pointer whitespace-nowrap', statusColors[cat.status])}
                      onClick={(e: React.MouseEvent) => {
                        e.stopPropagation()
                        onStatusToggle(cat.id)
                      }}
                    >
                      {statusLabels[cat.status]}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{cat.description}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="p-4 border-t border-border/30">
        <Card className="border border-border/20 bg-primary/5">
          <CardContent className="p-3">
            <h4 className="font-serif text-xs font-semibold text-foreground mb-2">Agent Status</h4>
            <div className="flex items-center gap-2">
              <div className={cn('w-2 h-2 rounded-full', activeAgentId ? 'bg-accent animate-pulse' : 'bg-muted-foreground/40')} />
              <span className="text-xs text-muted-foreground">
                {activeAgentId ? 'Searching regulations...' : 'Ready'}
              </span>
            </div>
            <div className="mt-2 pt-2 border-t border-border/20">
              <p className="text-[10px] text-muted-foreground">Restaurant Compliance Advisor</p>
              <p className="text-[10px] text-muted-foreground/70">Powered by Perplexity sonar-pro</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
