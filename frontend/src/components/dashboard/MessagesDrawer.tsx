import { useState, useMemo, useEffect, useRef, type ReactElement } from 'react'
import Icon from '../Icon'
import { sanitizeUrl } from '../../utils/urlSecurity'
import { FocusGuard, useFocusTrap } from '../../hooks/useFocusTrap'
import type { ContactMessage, DbProfile } from '../../types/database'

interface MessagesDrawerProps {
  isOpen: boolean
  pauseFocusTrap?: boolean
  onClose: () => void
  profile: DbProfile | null
  messages: ContactMessage[]
  unreadMessagesCount: number
  onToggleAcceptMessages: () => Promise<boolean>
  onToggleRead: (msg: ContactMessage) => Promise<void>
  onDeleteMessage: (msg: ContactMessage) => void
}

export default function MessagesDrawer({
  isOpen,
  pauseFocusTrap = false,
  onClose,
  profile,
  messages,
  unreadMessagesCount,
  onToggleAcceptMessages,
  onToggleRead,
  onDeleteMessage,
}: MessagesDrawerProps): ReactElement {
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all')
  const [search, setSearch] = useState<string>('')
  const drawerRef = useRef<HTMLElement | null>(null)
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)

  const { focusFirst, focusLast } = useFocusTrap(
    drawerRef,
    isOpen && !pauseFocusTrap,
    onClose,
    { initialFocusRef: closeBtnRef }
  )

  useEffect(() => {
    const el = drawerRef.current
    if (!el) return
    if (isOpen) {
      el.removeAttribute('inert')
    } else {
      el.setAttribute('inert', '')
    }
  }, [isOpen])

  const readMessagesCount = messages.length - unreadMessagesCount

  const filteredMessages = useMemo(() => {
    return messages.filter((m) => {
      if (filter === 'unread' && m.is_read) return false
      if (filter === 'read' && !m.is_read) return false
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (m.phone && m.phone.toLowerCase().includes(q)) ||
        m.message.toLowerCase().includes(q)
      )
    })
  }, [messages, filter, search])

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs transition-opacity duration-200"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        ref={drawerRef}
        tabIndex={-1}
        role={isOpen ? 'dialog' : undefined}
        aria-label="Messagerie directe"
        aria-modal={isOpen ? true : undefined}
        aria-hidden={!isOpen}
        className={`fixed inset-y-0 right-0 z-50 w-full max-w-lg bg-surface shadow-2xl border-l border-line flex flex-col transform transition-transform duration-300 ease-in-out focus:outline-none ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <FocusGuard onFocus={focusLast} />

        {/* Drawer Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-line">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-lg bg-indigo/10 border border-indigo/20 text-indigo flex items-center justify-center">
              <Icon name="bell" className="size-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-semibold text-ink">
                  Messages directs
                </h2>
                {unreadMessagesCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-mono tabular-nums font-bold">
                    {unreadMessagesCount} non lu{unreadMessagesCount > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted">Demandes reçues depuis le portfolio</p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="btn-tactile size-9 rounded-lg border border-line bg-paper hover:bg-surface-elevated text-muted hover:text-ink flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Fermer le panneau de messagerie"
          >
            <Icon name="close" className="size-4" />
          </button>
        </div>

        {/* Contrôles : Réception + Filtres (Tous / Non lus / Lus) + Recherche */}
        <div className="p-4 border-b border-line bg-paper/70 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted">
              Réception des messages :
            </span>
            <button
              type="button"
              onClick={onToggleAcceptMessages}
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                profile?.accept_direct_messages !== false
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30'
              }`}
            >
              <span
                className={`size-2 rounded-full ${
                  profile?.accept_direct_messages !== false ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
              />
              <span>{profile?.accept_direct_messages !== false ? 'Actif' : 'Suspendu'}</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
            <div className="inline-flex rounded-lg bg-surface border border-line p-0.5 text-xs">
              {(
                [
                  { id: 'all', label: `Tous (${messages.length})` },
                  { id: 'unread', label: `Non lus (${unreadMessagesCount})` },
                  { id: 'read', label: `Lus (${readMessagesCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    filter === tab.id
                      ? 'bg-indigo text-indigo-fg font-medium'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 sm:max-w-[180px]">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                aria-label="Rechercher un message"
                className="w-full px-3 py-1.5 text-xs rounded-lg bg-surface border border-line text-ink placeholder:text-muted/60 focus:border-indigo focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Effacer la recherche"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                >
                  <Icon name="close" className="size-3" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Liste des Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {filteredMessages.length === 0 ? (
            <div className="py-12 text-center">
              <div className="size-10 rounded-xl bg-paper border border-line text-muted flex items-center justify-center mx-auto mb-2.5">
                <Icon name="messageSquare" className="size-5" />
              </div>
              <p className="text-xs font-medium text-muted">
                {search
                  ? 'Aucun résultat pour cette recherche.'
                  : filter === 'unread'
                    ? 'Aucun message non lu. Tout est à jour.'
                    : filter === 'read'
                      ? 'Aucun message archivé ou lu.'
                      : 'Aucun message reçu pour le moment.'}
              </p>
            </div>
          ) : (
            filteredMessages.map((msg) => {
              const formattedDate = new Intl.DateTimeFormat('fr-FR', {
                dateStyle: 'medium',
                timeStyle: 'short',
              }).format(new Date(msg.created_at))

              const cleanPhone = (msg.phone || '').replace(/[^0-9+]/g, '')
              const whatsappUrl = cleanPhone.startsWith('+')
                ? `https://wa.me/${cleanPhone.replace('+', '')}`
                : `https://wa.me/225${cleanPhone.replace(/^0/, '')}`

              return (
                <article
                  key={msg.id}
                  className={`p-4 rounded-xl border transition-colors ${
                    !msg.is_read
                      ? 'border-indigo/40 bg-indigo/5'
                      : 'border-line bg-paper/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-xs sm:text-sm font-semibold text-ink">
                          {msg.name}
                        </h4>
                        {!msg.is_read && (
                          <span className="size-2 rounded-full bg-indigo" aria-hidden="true" />
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-muted">{formattedDate}</p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onToggleRead(msg)}
                        className="p-1.5 rounded-lg hover:bg-surface-elevated text-muted hover:text-ink transition-colors cursor-pointer"
                        title={msg.is_read ? 'Marquer comme non lu' : 'Marquer comme lu'}
                        aria-label={msg.is_read ? 'Marquer comme non lu' : 'Marquer comme lu'}
                      >
                        <Icon name={msg.is_read ? 'eyeOff' : 'check'} className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteMessage(msg)}
                        className="p-1.5 rounded-lg hover:bg-rose-500/15 text-muted hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                        title="Supprimer définitivement"
                        aria-label={`Supprimer le message de ${msg.name}`}
                      >
                        <Icon name="trash" className="size-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1 mb-2.5 text-xs font-mono">
                    <div className="text-muted break-all flex items-center gap-1.5">
                      <Icon name="mail" className="size-3 text-indigo shrink-0" />
                      <span>{msg.email}</span>
                    </div>
                    {msg.phone && (
                      <div className="text-muted flex items-center gap-1.5">
                        <Icon name="phone" className="size-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>{msg.phone}</span>
                      </div>
                    )}
                  </div>

                  <div className="p-3 rounded-lg bg-surface border border-line text-xs text-ink whitespace-pre-wrap leading-relaxed mb-3">
                    {msg.message}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <a
                      href={msg.phone ? sanitizeUrl(whatsappUrl) : undefined}
                      target={msg.phone ? '_blank' : undefined}
                      rel={msg.phone ? 'noopener noreferrer' : undefined}
                      onClick={(e) => {
                        if (!msg.phone) e.preventDefault()
                      }}
                      className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-colors ${
                        msg.phone
                          ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                          : 'bg-paper text-muted/50 opacity-60 cursor-not-allowed border-line'
                      }`}
                      title={msg.phone ? 'Ouvrir WhatsApp' : 'Téléphone non fourni'}
                    >
                      <Icon name="messageSquare" className="size-3" />
                      <span>WhatsApp</span>
                    </a>

                    <a
                      href={msg.phone ? sanitizeUrl(`tel:${msg.phone}`) : undefined}
                      onClick={(e) => {
                        if (!msg.phone) e.preventDefault()
                      }}
                      className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-colors ${
                        msg.phone
                          ? 'bg-indigo/10 hover:bg-indigo/20 text-indigo border-indigo/25'
                          : 'bg-paper text-muted/50 opacity-60 cursor-not-allowed border-line'
                      }`}
                      title={msg.phone ? 'Composer le numéro' : 'Téléphone non fourni'}
                    >
                      <Icon name="phone" className="size-3" />
                      <span>Appeler</span>
                    </a>

                    <a
                      href={sanitizeUrl(
                        `mailto:${encodeURIComponent(
                          msg.email
                        )}?subject=${encodeURIComponent(
                          'Suite à votre message sur le portfolio Angy.dev'
                        )}`
                      )}
                      className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-medium bg-paper hover:bg-surface-elevated text-ink border border-line transition-colors"
                    >
                      <Icon name="mail" className="size-3" />
                      <span>Email</span>
                    </a>
                  </div>
                </article>
              )
            })
          )}
        </div>

        <FocusGuard onFocus={focusFirst} />
      </aside>
    </>
  )
}
