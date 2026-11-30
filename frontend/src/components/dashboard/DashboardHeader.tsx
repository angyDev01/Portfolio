import type { ReactElement } from 'react'
import Icon from '../Icon'
import { useTheme } from '../../context/ThemeContext'
import type { AvailabilityStatusType, DbProfile } from '../../types/database'
import { getAdminSectionMeta, type AdminTab } from './adminRoutes'

interface DashboardHeaderProps {
  activeTab: AdminTab
  profile: DbProfile | null
  loading: boolean
  unreadMessagesCount: number
  onRefresh: () => void
  onOpenMessages: () => void
  onOpenSidebar: () => void
  onUpdateAvailability: (status: AvailabilityStatusType) => Promise<boolean>
}

const AVAILABILITY_OPTIONS: Array<{
  value: AvailabilityStatusType
  label: string
  dotCls: string
}> = [
  { value: 'available', label: 'Disponible', dotCls: 'bg-emerald-500' },
  { value: 'employed', label: 'En poste', dotCls: 'bg-indigo' },
  { value: 'unavailable', label: 'Indisponible', dotCls: 'bg-amber-500' },
]

export default function DashboardHeader({
  activeTab,
  profile,
  loading,
  unreadMessagesCount,
  onRefresh,
  onOpenMessages,
  onOpenSidebar,
  onUpdateAvailability,
}: DashboardHeaderProps): ReactElement {
  const { theme, toggleTheme } = useTheme()
  const sectionMeta = getAdminSectionMeta(activeTab)
  const currentStatus: AvailabilityStatusType = profile?.availability_status || 'available'

  return (
    <header className="sticky top-0 z-30 h-16 bg-paper/90 backdrop-blur-md border-b border-line transition-colors">
      <div className="h-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Gauche : déclencheur tiroir (< lg) + titre contextuel */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Ouvrir le menu d'administration"
            className="lg:hidden btn-tactile size-10 rounded-lg border border-line bg-surface hover:bg-surface-elevated text-ink flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Icon name="panelLeft" className="size-4.5" />
          </button>

          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-semibold tracking-[-0.02em] text-ink truncate">
              {sectionMeta.label}
            </h1>
            <p className="hidden sm:block text-xs text-muted truncate">
              {sectionMeta.description}
            </p>
          </div>
        </div>

        {/* Droite : statut rapide + actions globales uniques */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Sélecteur rapide de disponibilité (Desktop) */}
          <div
            role="group"
            aria-label="Statut de disponibilité"
            className="hidden xl:inline-flex items-center p-1 rounded-lg bg-surface border border-line"
          >
            {AVAILABILITY_OPTIONS.map((opt) => {
              const active = currentStatus === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    if (!active) void onUpdateAvailability(opt.value)
                  }}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-surface-elevated text-ink shadow-2xs'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  <span className={`size-1.5 rounded-full ${opt.dotCls}`} aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              )
            })}
          </div>

          {/* Actualiser */}
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="btn-tactile size-9 rounded-lg border border-line bg-surface hover:bg-surface-elevated text-muted hover:text-ink flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
            title="Rafraîchir les données"
            aria-label="Rafraîchir les données"
          >
            <Icon name="refresh" className={`size-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {/* Bascule Thème */}
          <button
            type="button"
            onClick={toggleTheme}
            className="btn-tactile size-9 rounded-lg border border-line bg-surface hover:bg-surface-elevated text-muted hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
            title={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
            aria-label={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} className="size-4" />
          </button>

          {/* Messagerie */}
          <button
            type="button"
            onClick={onOpenMessages}
            className="btn-tactile relative size-9 rounded-lg border border-line bg-surface hover:bg-surface-elevated text-muted hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
            title="Ouvrir la messagerie directe"
            aria-label={`Ouvrir la messagerie (${unreadMessagesCount} non lu${unreadMessagesCount > 1 ? 's' : ''})`}
          >
            <Icon name="bell" className="size-4" />
            {unreadMessagesCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-mono tabular-nums font-bold flex items-center justify-center">
                {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
