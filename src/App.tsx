import { RightInspector } from './components/inspector/RightInspector'
import { LeftRail } from './components/layout/LeftRail'
import { StatusBar } from './components/layout/StatusBar'
import { TopBar } from './components/layout/TopBar'
import { ImageViewport } from './components/workbench/ImageViewport'
import { findOperation } from './data/operations'
import {
  setActiveOperation,
  setViewMode,
  useWorkbenchStore,
} from './store/useWorkbenchStore'

export default function App() {
  const viewMode = useWorkbenchStore((state) => state.viewMode)
  const activeOperation = useWorkbenchStore((state) => state.activeOperation)
  const activeContext = findOperation(activeOperation)

  return (
    <div className="flex h-dvh w-screen flex-col overflow-hidden bg-canvas font-sans text-ink antialiased">
      <TopBar viewMode={viewMode} onViewModeChange={setViewMode} />

      <div className="flex min-h-0 min-w-0 flex-1">
        <LeftRail activeId={activeOperation} onSelect={setActiveOperation} />

        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          <ImageViewport />
          <StatusBar />
        </main>

        <RightInspector context={activeContext} />
      </div>
    </div>
  )
}
