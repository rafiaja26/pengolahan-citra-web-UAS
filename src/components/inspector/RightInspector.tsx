import { useState } from 'react'
import { BookOpen, SlidersHorizontal } from 'lucide-react'
import type { OperationContext } from '../../data/operations'
import {
  isSpatialFilterOperation,
  operationUsesSecondary,
} from '../../store/operationExecutor'
import { useWorkbenchStore } from '../../store/useWorkbenchStore'
import { DualImageSlot } from '../workbench/DualImageSlot'
import { HistogramPanel } from './HistogramPanel'
import { KernelPreview } from './KernelPreview'
import { ParameterControls } from './ParameterControls'
import { TheoryPanel } from './TheoryPanel'

interface RightInspectorProps {
  context: OperationContext | null
  initialTab?: InspectorTab
}

export type InspectorTab = 'control' | 'theory'

const TABS: ReadonlyArray<{
  id: InspectorTab
  label: string
  icon: typeof SlidersHorizontal
}> = [
  { id: 'control', label: 'Kontrol', icon: SlidersHorizontal },
  { id: 'theory', label: 'Teori & Rumus', icon: BookOpen },
]

export function RightInspector({ context, initialTab = 'control' }: RightInspectorProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>(initialTab)
  const activeOperation = useWorkbenchStore((state) => state.activeOperation)
  const params = useWorkbenchStore((state) => state.params)
  const showSecondarySlot = operationUsesSecondary(activeOperation, params)
  const showKernelPreview = isSpatialFilterOperation(activeOperation)

  const moduleCode = context?.module.code ?? '—'
  const title = context?.operation.label ?? 'Tidak Ada Operasi'
  const moduleTitle = context?.module.title ?? 'Pilih operasi pada panel kiri'

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l border-hairline bg-panel">
      <div className="shrink-0 border-b border-hairline px-3 py-2.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink-muted">
            Inspektur
          </span>
          <span className="rounded-sm border border-hairline bg-canvas px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-ink-muted">
            Modul {moduleCode}
          </span>
        </div>
        <h2 className="mt-1.5 truncate text-[13px] font-medium text-ink" title={title}>
          {title}
        </h2>
        <p className="mt-0.5 truncate text-[11px] text-ink-muted">{moduleTitle}</p>
      </div>

      <div
        role="tablist"
        aria-label="Panel inspektur"
        className="flex shrink-0 border-b border-hairline"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon
          const active = tab.id === activeTab
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex h-9 flex-1 items-center justify-center gap-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-accent ${
                active
                  ? 'text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-accent'
                  : 'text-ink-muted hover:text-ink-secondary'
              }`}
            >
              <Icon size={13} strokeWidth={1.5} aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      <div className="scrollbar-technical min-h-0 flex-1 overflow-y-auto">
        {activeTab === 'control' ? (
          <div className="space-y-3 p-3">
            {showSecondarySlot && <DualImageSlot />}

            <section
              aria-labelledby="parameter-heading"
              className="border border-hairline bg-canvas"
            >
              <header className="flex items-center justify-between border-b border-hairline px-2.5 py-1.5">
                <h3
                  id="parameter-heading"
                  className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted"
                >
                  Parameter Operasi
                </h3>
                <span className="font-mono text-[9px] tabular-nums text-ink-muted">01</span>
              </header>
              <div className="px-2.5 py-3">
                <ParameterControls />
              </div>
            </section>

            <section
              aria-labelledby="metrics-heading"
              className="border border-hairline bg-canvas"
            >
              <header className="flex items-center justify-between border-b border-hairline px-2.5 py-1.5">
                <h3
                  id="metrics-heading"
                  className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted"
                >
                  Keluaran &amp; Metrik
                </h3>
                <span className="font-mono text-[9px] tabular-nums text-ink-muted">02</span>
              </header>
              <div className="space-y-3 px-2.5 py-3">
                <HistogramPanel />
                {showKernelPreview && (
                  <div className="border-t border-hairline pt-3">
                    <KernelPreview />
                  </div>
                )}
              </div>
            </section>
          </div>
        ) : (
          <div className="p-3">
            <TheoryPanel />
          </div>
        )}
      </div>
    </aside>
  )
}
