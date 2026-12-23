import { MODULE_GROUPS, OPERATION_COUNT } from '../../data/operations'

interface LeftRailProps {
  activeId: string
  onSelect: (id: string) => void
}

export function LeftRail({ activeId, onSelect }: LeftRailProps) {
  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-hairline bg-panel">
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-hairline px-3">
        <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-ink-muted">
          Modul &amp; Operasi
        </span>
        <span className="font-mono text-[9.5px] tabular-nums text-ink-muted">
          {OPERATION_COUNT}
        </span>
      </div>

      <nav
        aria-label="Daftar modul pengolahan citra"
        className="scrollbar-technical min-h-0 flex-1 overflow-y-auto py-1"
      >
        {MODULE_GROUPS.map((group) => (
          <section key={group.code} className="pb-1">
            <div className="flex items-center gap-2 px-3 pb-1 pt-2">
              <span
                className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-sm border font-mono text-[10px] font-medium ${
                  group.featured
                    ? 'border-accent bg-accent text-canvas'
                    : 'border-hairline bg-canvas text-ink-secondary'
                }`}
              >
                {group.code}
              </span>
              <span
                className={`truncate text-[10.5px] font-semibold uppercase tracking-[0.08em] ${
                  group.featured ? 'text-ink' : 'text-ink-secondary'
                }`}
              >
                {group.title}
              </span>
              {group.featured && (
                <span className="ml-auto shrink-0 rounded-sm border border-accent px-1 py-px font-mono text-[8.5px] uppercase tracking-[0.08em] text-accent">
                  NPM 1
                </span>
              )}
            </div>

            {group.featured && group.note && (
              <div className="px-3 pb-1 pl-[38px] font-mono text-[9px] tracking-tight text-ink-muted">
                {group.note}
              </div>
            )}

            <ul className="flex flex-col">
              {group.items.map((item) => {
                const active = item.id === activeId
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(item.id)}
                      aria-current={active ? 'true' : undefined}
                      className={`relative flex h-7 w-full items-center pl-5 pr-3 text-left text-[11.5px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-accent ${
                        active
                          ? 'bg-elevated font-medium text-ink'
                          : 'text-ink-secondary hover:bg-elevated hover:text-ink'
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-0 left-0 w-0.5 bg-accent"
                        />
                      )}
                      <span className="truncate">{item.label}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </nav>

      <div className="flex h-8 shrink-0 items-center justify-between border-t border-hairline px-3">
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted">
          Workbench
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-ink-muted">
          <span aria-hidden="true" className="h-1 w-1 bg-accent" />
          Fitur NPM 1
        </span>
      </div>
    </aside>
  )
}
