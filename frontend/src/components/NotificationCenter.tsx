import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Icon from './Icon'
import { useAnnouncements, useProjects } from '../hooks/usePortfolioData'
import {
  PUSH_STATUS_EVENT,
  getCurrentPushSubscription,
  getNotificationPermission,
  isIosInstallRequired,
  isPushConfigured,
  isPushSupported,
  subscribeToPush,
  unsubscribeFromPush,
} from '../services/pushService'
import {
  buildNotificationFeed,
  formatRelativeNotificationDate,
  isNotificationUnread,
  loadNotificationReadState,
  saveNotificationReadState,
  type NotificationFeedItem,
  type NotificationReadState,
} from '../utils/notificationFeed'

export default function NotificationCenter(): ReactElement {
  const navigate = useNavigate()
  const location = useLocation()
  const { projects, loading: loadingProjects } = useProjects()
  const { announcements, loading: loadingAnnouncements } = useAnnouncements()

  const [isOpen, setIsOpen] = useState(false)
  const [readState, setReadState] = useState<NotificationReadState>(() => loadNotificationReadState())

  const [pushSupported] = useState(() => isPushSupported())
  const [pushConfigured] = useState(() => isPushConfigured())
  const [iosRequired] = useState(() => isIosInstallRequired())
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermission()
  )
  const [subscribed, setSubscribed] = useState(false)
  const [togglingPush, setTogglingPush] = useState(false)
  const [pushNote, setPushNote] = useState<string | null>(null)

  const containerRef = useRef<HTMLDivElement | null>(null)

  const items = useMemo(
    () => buildNotificationFeed(projects, announcements, 10),
    [projects, announcements]
  )

  const unreadItems = useMemo(
    () => items.filter((item) => isNotificationUnread(item, readState)),
    [items, readState]
  )
  const unreadCount = unreadItems.length

  // Si le visiteur ouvre directement une publication (ex. clic sur une notification Push), la marquer lue
  useEffect(() => {
    const currentPath = `${location.pathname}${location.search}`
    const matching = items.find(
      (item) => item.url === currentPath && isNotificationUnread(item, readState)
    )
    if (!matching) return

    const next: NotificationReadState = {
      ...readState,
      readIds: [...readState.readIds, matching.id],
    }
    setReadState(next)
    saveNotificationReadState(next)
  }, [location.pathname, location.search, items, readState])

  useEffect(() => {
    const syncPushState = (): void => {
      setPermission(getNotificationPermission())
      if (!isPushSupported()) return
      void getCurrentPushSubscription().then((sub) => {
        setSubscribed(Boolean(sub))
      })
    }

    syncPushState()
    window.addEventListener(PUSH_STATUS_EVENT, syncPushState)
    return () => window.removeEventListener(PUSH_STATUS_EVENT, syncPushState)
  }, [])

  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (event: MouseEvent): void => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const handleOpenItem = (item: NotificationFeedItem): void => {
    if (!readState.readIds.includes(item.id)) {
      const next: NotificationReadState = {
        ...readState,
        readIds: [...readState.readIds, item.id],
      }
      setReadState(next)
      saveNotificationReadState(next)
    }
    setIsOpen(false)
    navigate(item.url)
  }

  const handleMarkAllRead = (): void => {
    const latestTimestamp = items[0]?.timestamp ?? Date.now()
    const next: NotificationReadState = {
      readIds: Array.from(new Set([...readState.readIds, ...items.map((item) => item.id)])),
      readBefore: Math.max(readState.readBefore, latestTimestamp),
    }
    setReadState(next)
    saveNotificationReadState(next)
  }

  const handleTogglePush = async (): Promise<void> => {
    if (togglingPush) return
    setPushNote(null)

    if (iosRequired) {
      setPushNote('Installez le site sur l’écran d’accueil (Partager → Sur l’écran d’accueil) pour recevoir les alertes iOS.')
      return
    }

    if (permission === 'denied') {
      setPushNote('Notifications bloquées dans les réglages de votre navigateur.')
      return
    }

    setTogglingPush(true)
    if (subscribed) {
      const res = await unsubscribeFromPush()
      if (res.ok) {
        setSubscribed(false)
        setPushNote('Alertes push désactivées sur cet appareil.')
      } else {
        setPushNote(res.error || 'Impossible de désactiver les alertes.')
      }
    } else {
      const res = await subscribeToPush(['projects', 'announcements'])
      setPermission(getNotificationPermission())
      if (res.ok) {
        setSubscribed(true)
        setPushNote('Alertes push activées !')
      } else if (res.error) {
        setPushNote(res.error)
      }
    }
    setTogglingPush(false)
  }

  const loading = loadingProjects && loadingAnnouncements && items.length === 0
  const badgeText = unreadCount > 9 ? '9+' : String(unreadCount)

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`btn-tactile relative flex size-11 md:size-9 items-center justify-center rounded-md border transition-colors cursor-pointer ${
          isOpen
            ? 'border-indigo/60 bg-indigo/10 text-indigo'
            : 'border-line bg-transparent text-muted hover:text-ink hover:border-ink/30'
        }`}
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} non lue${unreadCount > 1 ? 's' : ''})`
            : 'Ouvrir les notifications'
        }
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        title="Notifications"
      >
        <Icon name="bell" className="size-4" />
        {unreadCount > 0 && (
          <span
            className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-indigo text-indigo-fg text-[10px] font-bold leading-none inline-flex items-center justify-center ring-2 ring-paper tabular-nums"
            aria-hidden="true"
          >
            {badgeText}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Centre de notifications"
          className="fixed inset-x-3 top-[4.5rem] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2.5 sm:w-[390px] max-h-[78dvh] flex flex-col rounded-2xl border border-line bg-surface shadow-2xl overflow-hidden z-50"
        >
          {/* En-tête */}
          <div className="px-4 py-3 border-b border-line flex items-center justify-between gap-2 bg-paper/70 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-semibold text-ink">Notifications</span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-indigo/15 text-indigo text-[11px] font-semibold tabular-nums">
                  {unreadCount} nouvelle{unreadCount > 1 ? 's' : ''}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="px-2 py-1 rounded-md text-[11px] font-medium text-indigo hover:bg-indigo/10 transition-colors cursor-pointer"
                >
                  Tout lire
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="size-7 rounded-md flex items-center justify-center text-muted hover:text-ink hover:bg-surface-elevated transition-colors cursor-pointer"
                aria-label="Fermer les notifications"
              >
                <Icon name="close" className="size-3.5" />
              </button>
            </div>
          </div>

          {/* Liste des résumés */}
          <div className="flex-1 overflow-y-auto divide-y divide-line">
            {loading ? (
              <div className="p-6 text-center text-xs text-muted">
                Chargement des publications…
              </div>
            ) : unreadItems.length === 0 ? (
              <div className="p-6 text-center space-y-1.5">
                <p className="text-sm font-medium text-ink">Vous êtes à jour</p>
                <p className="text-xs text-muted">
                  Aucune nouvelle notification pour le moment. Les prochains projets et annonces
                  apparaîtront ici dès leur publication.
                </p>
              </div>
            ) : (
              unreadItems.map((item) => {
                const isProject = item.kind === 'project'
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleOpenItem(item)}
                    className="w-full text-left px-4 py-3.5 transition-colors hover:bg-paper/80 cursor-pointer flex items-start gap-3 bg-indigo/[0.04]"
                  >
                    <div
                      className={`mt-0.5 size-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isProject
                          ? 'bg-indigo/12 text-indigo'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      <Icon name={isProject ? 'projects' : 'megaphone'} className="size-4" />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[10px] font-semibold uppercase tracking-wide ${
                            isProject
                              ? 'text-indigo'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {item.badge}
                        </span>
                        <span className="text-[11px] text-muted shrink-0">
                          {formatRelativeNotificationDate(item.publishedAt)}
                        </span>
                      </div>

                      <p className="text-xs font-semibold text-ink line-clamp-1">{item.title}</p>
                      {item.summary && (
                        <p className="text-xs text-muted leading-snug line-clamp-2">
                          {item.summary}
                        </p>
                      )}
                    </div>

                    <span
                      className="mt-2 size-2 rounded-full bg-indigo shrink-0"
                      aria-label="Non lu"
                    />
                  </button>
                )
              })
            )}
          </div>

          {/* Pied : état discret des notifications Push appareil */}
          {(pushConfigured || iosRequired) && (pushSupported || iosRequired) && (
            <div className="px-4 py-3 border-t border-line bg-paper/70 shrink-0 space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`size-2 rounded-full shrink-0 ${
                      subscribed
                        ? 'bg-emerald-500'
                        : permission === 'denied'
                          ? 'bg-rose-500'
                          : 'bg-muted/50'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-xs text-muted truncate">
                    {iosRequired
                      ? 'Push iOS : installer sur l’écran d’accueil'
                      : subscribed
                        ? 'Alertes push actives sur cet appareil'
                        : permission === 'denied'
                          ? 'Alertes push bloquées (navigateur)'
                          : 'Alertes push non activées'}
                  </span>
                </div>

                {!iosRequired && permission !== 'denied' && (
                  <button
                    type="button"
                    disabled={togglingPush}
                    onClick={() => void handleTogglePush()}
                    className={`text-xs font-semibold shrink-0 transition-colors cursor-pointer disabled:opacity-50 ${
                      subscribed
                        ? 'text-muted hover:text-rose-500'
                        : 'text-indigo hover:text-indigo-hover'
                    }`}
                  >
                    {togglingPush ? '...' : subscribed ? 'Désactiver' : 'Activer'}
                  </button>
                )}
              </div>

              {pushNote && (
                <p role="status" className="text-[11px] text-indigo leading-snug">
                  {pushNote}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
