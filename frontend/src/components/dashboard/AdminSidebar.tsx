import { useRef, type ReactElement } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../Icon'
import AvatarImage from '../AvatarImage'
import { FocusGuard, useFocusTrap } from '../../hooks/useFocusTrap'
import type { DbProfile } from '../../types/database'
import {
  ADMIN_GROUP_LABELS,
  ADMIN_SECTIONS,
  type AdminSectionGroup,
  type AdminTab,
} from './adminRoutes'

interface AdminSidebarProps {
  activeTab: AdminTab
  onSelectTab: (tab: AdminTab) => void
  onOpenMessages: () => void
  onSignOut: () => void
  profile: DbProfile | null
  counts: {
    projects: number
    skills: number
    credentials: number
    community: number
    unreadMessages: number
    pendingComments: number
  }
  mobileOpen: boolean
  onCloseMobile: () => void
}

const GROUPS_ORDER: readonly AdminSectionGroup[] = ['pilotage', 'contenu', 'compte']

export default function AdminSidebar({
  activeTab,
  onSelectTab,
  onOpenMessages,
  onSignOut,
  profile,
  counts,
  mobileOpen,
  onCloseMobile,
}: AdminSidebarProps): ReactElement {
  const drawerRef = useRef<HTMLDivElement | null>(null)
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)

  const { focusFirst, focusLast } = useFocusTrap(drawerRef, mobileOpen, onCloseMobile, {
    initialFocusRef: closeBtnRef,
  })

  const getTabBadge = (tab: AdminTab): { count?: number; alertCount?: number } => {
    switch (tab) {
      case 'projects':
        return { count: counts.projects }
      case 'skills':
        return { count: counts.skills }
      case 'credentials':
        return { count: counts.credentials }
      case 'community':
        return { count: counts.community, alertCount: counts.pendingComments }
      default:
        return {}
    }
  }

  const handleTabClick = (tab: AdminTab): void => {
    onSelectTab(tab)
    onCloseMobile()
  }

  const handleMessagesClick = (): void => {
    onCloseMobile()
    onOpenMessages()
  }

  const availabilityDotCls =
    profile?.availability_status === 'employed'
      ? 'bg-indigo'
      : profile?.availability_status === 'unavailable'
        ? 'bg-amber-500'
        : 'bg-emerald-500'

  const renderSidebarBody = (isMobileDrawer: boolean): ReactElement => (
    <div className="flex flex-col h-full">
      {/* En-tête de marque */}
      <div className="h-16 px-5 border-b border-line flex items-center justify-between shrink-0">
        <Link
          to="/admin"
          onClick={() => onCloseMobile()}
          className="flex items-center gap-2.5 text-ink hover:text-indigo transition-colors"
        >
          <span className="flex items-center gap-2 text-[20px] font-bold tracking-[-0.03em]">
            <span
              className="inline-flex items-center justify-center size-7 rounded-md bg-indigo text-indigo-fg text-xs font-extrabold tracking-tight shrink-0"
              aria-hidden="true"
            >
              A.
            </span>
            <span>
              Angy<span className="text-indigo">.</span>
            </span>
          </span>
          <span className="px-2 py-0.5 rounded-full bg-surface border border-line text-[11px] font-medium text-muted">
            Atelier
          </span>
        </Link>

        {isMobileDrawer && (
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onCloseMobile}
            aria-label="Fermer le menu d'administration"
            className="btn-tactile size-9 rounded-lg border border-line bg-surface text-muted hover:text-ink flex items-center justify-center cursor-pointer"
          >
            <Icon name="close" className="size-4" />
          </button>
        )}
      </div>

      {/* Navigation groupée */}
      <nav aria-label="Navigation d'administration" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {GROUPS_ORDER.map((group) => {
          const items = ADMIN_SECTIONS.filter((s) => s.group === group)
          return (
            <div key={group} className="space-y-1">
              <p className="px-3 pb-1 text-[11px] font-semibold text-muted/80">
                {ADMIN_GROUP_LABELS[group]}
              </p>

              {items.map((item) => {
                const isActive = activeTab === item.id
                const { count, alertCount } = getTabBadge(item.id)
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleTabClick(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`btn-tactile w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-surface text-ink border border-line shadow-2xs'
                        : 'text-muted hover:text-ink hover:bg-surface/60 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        name={item.icon}
                        className={`size-4 shrink-0 ${isActive ? 'text-indigo' : 'text-muted'}`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>

                    <span className="flex items-center gap-1.5 shrink-0">
                      {typeof alertCount === 'number' && alertCount > 0 && (
                        <span
                          title={`${alertCount} commentaire${alertCount > 1 ? 's' : ''} à modérer`}
                          className="px-1.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[10px] font-mono tabular-nums font-semibold"
                        >
                          {alertCount}
                        </span>
                      )}
                      {typeof count === 'number' && (
                        <span className="text-xs font-mono tabular-nums text-muted">
                          {count}
                        </span>
                      )}
                    </span>
                  </button>
                )
              })}

              {/* Accès Messagerie Directe dans le groupe Pilotage */}
              {group === 'pilotage' && (
                <button
                  type="button"
                  onClick={handleMessagesClick}
                  className="btn-tactile w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-muted hover:text-ink hover:bg-surface/60 border border-transparent transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon name="messageSquare" className="size-4 shrink-0 text-muted" />
                    <span className="truncate">Messagerie</span>
                  </span>
                  {counts.unreadMessages > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-mono tabular-nums font-bold">
                      {counts.unreadMessages > 99 ? '99+' : counts.unreadMessages}
                    </span>
                  )}
                </button>
              )}
            </div>
          )
        })}
      </nav>

      {/* Pied fixe : Identité, lien site public & Déconnexion */}
      <div className="p-3 border-t border-line space-y-2 shrink-0 bg-paper">
        <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg bg-surface border border-line">
          <AvatarImage
            src={profile?.avatar_url}
            alt={profile?.name || 'Admin'}
            className="size-8 border border-line shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-ink truncate">
              {profile?.name || 'Yao Jean Angoa'}
            </p>
            <div className="flex items-center gap-1.5">
              <span className={`size-1.5 rounded-full ${availabilityDotCls}`} aria-hidden="true" />
              <span className="text-[11px] text-muted truncate">
                {profile?.status_label || 'Connecté'}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <Link
            to="/"
            onClick={onCloseMobile}
            className="btn-tactile flex items-center justify-center gap-1.5 min-h-[38px] px-2.5 py-1.5 rounded-lg border border-line bg-surface hover:bg-surface-elevated text-xs font-medium text-ink transition-colors"
          >
            <Icon name="eye" className="size-3.5 text-indigo" />
            <span>Voir le site</span>
          </Link>

          <button
            type="button"
            onClick={onSignOut}
            className="btn-tactile flex items-center justify-center gap-1.5 min-h-[38px] px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/40 bg-rose-50/70 dark:bg-rose-950/20 hover:bg-rose-100 dark:hover:bg-rose-900/35 text-xs font-medium text-rose-700 dark:text-rose-400 transition-colors cursor-pointer"
          >
            <Icon name="logout" className="size-3.5" />
            <span>Quitter</span>
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Sidebar Desktop fixe */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-line bg-paper">
        {renderSidebarBody(false)}
      </aside>

      {/* Tiroir Mobile / Tablette */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex modal-backdrop-animate"
          role="dialog"
          aria-modal="true"
          aria-label="Menu d'administration"
        >
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside
            ref={drawerRef}
            tabIndex={-1}
            className="relative z-10 w-72 max-w-[85vw] h-full bg-paper border-r border-line shadow-2xl focus:outline-none"
          >
            <FocusGuard onFocus={focusLast} />
            {renderSidebarBody(true)}
            <FocusGuard onFocus={focusFirst} />
          </aside>
        </div>
      )}
    </>
  )
}
