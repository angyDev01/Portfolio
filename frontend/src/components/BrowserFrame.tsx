import type { ReactElement, ReactNode } from 'react'

interface BrowserFrameProps {
  label?: string
  className?: string
  mediaClassName?: string
  children: ReactNode
}

/**
 * Cadre fenêtre navigateur minimal pour encadrer les captures projets 16:9
 * sans rogner les visuels tout en rappelant la signature des cartes Atelier.
 */
export default function BrowserFrame({
  label,
  className = '',
  mediaClassName = '',
  children,
}: BrowserFrameProps): ReactElement {
  return (
    <div
      className={`rounded-xl overflow-hidden bg-surface border border-line transition-colors ${className}`}
    >
      <div className="h-7 px-3 bg-surface-elevated/80 border-b border-line flex items-center justify-between gap-2 select-none">
        <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
          <span className="size-2 rounded-full bg-red-400/70" />
          <span className="size-2 rounded-full bg-amber-400/70" />
          <span className="size-2 rounded-full bg-emerald-400/70" />
        </div>

        {label ? (
          <span className="px-2 py-0.5 rounded-full bg-paper border border-line text-[10px] font-mono text-muted truncate max-w-[65%]">
            {label}
          </span>
        ) : (
          <span className="h-2.5 w-24 rounded-full bg-paper border border-line" aria-hidden="true" />
        )}

        <span className="w-7 shrink-0" aria-hidden="true" />
      </div>

      <div className={`relative aspect-video w-full bg-paper overflow-hidden ${mediaClassName}`}>
        {children}
      </div>
    </div>
  )
}
