import type { ReactElement } from 'react'
import Icon from '../Icon'
import type { AdminTab } from './adminRoutes'

interface DashboardMobileNavProps {
  activeTab: AdminTab
  setActiveTab: (tab: AdminTab) => void
  unreadMessagesCount: number
  pendingCommentsCount: number
  onOpenMessages: () => void
  onOpenMenu: () => void
}

export default function DashboardMobileNav({
  activeTab,
  setActiveTab,
  unreadMessagesCount,
  pendingCommentsCount,
  onOpenMessages,
  onOpenMenu,
}: DashboardMobileNavProps): ReactElement {
  const isSecondaryActive =
    activeTab === 'skills' || activeTab === 'credentials' || activeTab === 'profile'

  return (
    <nav
      aria-label="Navigation mobile d'administration"
      className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-surface/95 backdrop-blur-md border-t border-line grid grid-cols-5 items-stretch pb-safe shadow-lg transition-colors"
    >
      {/* 1. Aperçu */}
      <button
        type="button"
        onClick={() => setActiveTab('analytics')}
        aria-current={activeTab === 'analytics' ? 'page' : undefined}
        className={`flex flex-col items-center justify-center gap-1 min-h-[56px] px-1 text-[11px] font-medium transition-colors cursor-pointer ${
          activeTab === 'analytics' ? 'text-indigo font-semibold' : 'text-muted'
        }`}
      >
        <Icon name="analytics" className="size-4.5" />
        <span>Aperçu</span>
      </button>

      {/* 2. Projets */}
      <button
        type="button"
        onClick={() => setActiveTab('projects')}
        aria-current={activeTab === 'projects' ? 'page' : undefined}
        className={`flex flex-col items-center justify-center gap-1 min-h-[56px] px-1 text-[11px] font-medium transition-colors cursor-pointer ${
          activeTab === 'projects' ? 'text-indigo font-semibold' : 'text-muted'
        }`}
      >
        <Icon name="projects" className="size-4.5" />
        <span>Projets</span>
      </button>

      {/* 3. Communauté */}
      <button
        type="button"
        onClick={() => setActiveTab('community')}
        aria-current={activeTab === 'community' ? 'page' : undefined}
        className={`relative flex flex-col items-center justify-center gap-1 min-h-[56px] px-1 text-[11px] font-medium transition-colors cursor-pointer ${
          activeTab === 'community' ? 'text-indigo font-semibold' : 'text-muted'
        }`}
      >
        <div className="relative">
          <Icon name="megaphone" className="size-4.5" />
          {pendingCommentsCount > 0 && (
            <span className="absolute -top-1 -right-1.5 size-2 rounded-full bg-amber-500" />
          )}
        </div>
        <span>Communauté</span>
      </button>

      {/* 4. Messages */}
      <button
        type="button"
        onClick={onOpenMessages}
        className="relative flex flex-col items-center justify-center gap-1 min-h-[56px] px-1 text-[11px] font-medium text-muted transition-colors cursor-pointer"
      >
        <div className="relative">
          <Icon name="messageSquare" className="size-4.5" />
          {unreadMessagesCount > 0 && (
            <span className="absolute -top-1 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-mono tabular-nums font-bold flex items-center justify-center">
              {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
            </span>
          )}
        </div>
        <span>Messages</span>
      </button>

      {/* 5. Menu complet (tiroir) */}
      <button
        type="button"
        onClick={onOpenMenu}
        className={`flex flex-col items-center justify-center gap-1 min-h-[56px] px-1 text-[11px] font-medium transition-colors cursor-pointer ${
          isSecondaryActive ? 'text-indigo font-semibold' : 'text-muted'
        }`}
      >
        <Icon name="menu" className="size-4.5" />
        <span>Menu</span>
      </button>
    </nav>
  )
}
