import type { ReactElement, ReactNode } from 'react'
import Icon, { type IconName } from '../Icon'

export const ADMIN_CARD_CLS =
  'rounded-xl bg-surface border border-line transition-colors'

export const ADMIN_INPUT_CLS =
  'w-full px-3.5 py-2 rounded-lg bg-paper border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-indigo focus:ring-2 focus:ring-indigo/15 transition-colors'

export const ADMIN_SELECT_CLS =
  'px-3 py-2 rounded-lg bg-paper border border-line text-xs sm:text-sm text-ink focus:outline-none focus:border-indigo focus:ring-2 focus:ring-indigo/15 transition-colors cursor-pointer'

export const ADMIN_LABEL_CLS = 'block text-xs font-medium text-ink mb-1.5'

export const ADMIN_BTN_PRIMARY_CLS =
  'btn-tactile inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-indigo hover:bg-indigo-hover text-indigo-fg text-sm font-medium transition-colors cursor-pointer disabled:opacity-50'

export const ADMIN_BTN_SECONDARY_CLS =
  'btn-tactile inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-lg bg-surface hover:bg-surface-elevated border border-line text-ink text-sm font-medium transition-colors cursor-pointer disabled:opacity-50'

export const ADMIN_BTN_DANGER_CLS =
  'btn-tactile inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-50'

export const ADMIN_ICON_BTN_CLS =
  'btn-tactile inline-flex items-center justify-center size-9 sm:size-8 rounded-lg bg-paper hover:bg-surface-elevated border border-line text-muted hover:text-ink transition-colors cursor-pointer disabled:opacity-50'

export const ADMIN_ICON_DANGER_BTN_CLS =
  'btn-tactile inline-flex items-center justify-center size-9 sm:size-8 rounded-lg bg-paper hover:bg-rose-500/10 border border-line hover:border-rose-500/30 text-muted hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer disabled:opacity-50'

interface AdminSectionHeaderProps {
  title: string
  description: string
  actions?: ReactNode
}

export function AdminSectionHeader({
  title,
  description,
  actions,
}: AdminSectionHeaderProps): ReactElement {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-ink">
          {title}
        </h2>
        <p className="text-xs sm:text-sm text-muted mt-0.5">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  )
}

interface AdminToolbarProps {
  searchValue: string
  onSearchChange: (value: string) => void
  searchPlaceholder: string
  searchAriaLabel?: string
  children?: ReactNode
}

export function AdminToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder,
  searchAriaLabel,
  children,
}: AdminToolbarProps): ReactElement {
  return (
    <div className={`${ADMIN_CARD_CLS} p-3 sm:p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3`}>
      {children && <div className="flex flex-wrap items-center gap-1.5 min-w-0">{children}</div>}

      <div className="relative w-full lg:w-72 shrink-0">
        <Icon
          name="search"
          className="size-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
        />
        <input
          type="search"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchAriaLabel || searchPlaceholder}
          className="w-full pl-9 pr-8 py-2 rounded-lg bg-paper border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-indigo focus:ring-2 focus:ring-indigo/15 transition-colors"
        />
        {searchValue && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Effacer la recherche"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-muted hover:text-ink cursor-pointer"
          >
            <Icon name="close" className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  )
}

interface AdminEmptyStateProps {
  icon: IconName
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
}

export function AdminEmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: AdminEmptyStateProps): ReactElement {
  return (
    <div className="rounded-xl border border-dashed border-line bg-surface/60 p-10 text-center">
      <div className="mx-auto size-11 rounded-xl bg-indigo/10 border border-indigo/20 text-indigo flex items-center justify-center mb-3">
        <Icon name={icon} className="size-5" />
      </div>
      <h3 className="text-sm font-semibold text-ink mb-1">{title}</h3>
      <p className="text-xs sm:text-sm text-muted max-w-sm mx-auto mb-5">{description}</p>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className={ADMIN_BTN_PRIMARY_CLS}>
          <Icon name="plus" className="size-4" />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  )
}
