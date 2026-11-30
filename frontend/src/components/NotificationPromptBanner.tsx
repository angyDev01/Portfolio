import { useEffect, useState, type ReactElement } from 'react'
import Icon from './Icon'
import {
  PUSH_STATUS_EVENT,
  getCurrentPushSubscription,
  getNotificationPermission,
  isIosInstallRequired,
  isPushConfigured,
  isPushSupported,
  subscribeToPush,
} from '../services/pushService'

const DISMISS_STORAGE_KEY = 'angy_push_prompt_dismissed_at'
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000 // 7 jours

function isRecentlyDismissed(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const raw = window.localStorage.getItem(DISMISS_STORAGE_KEY)
    if (!raw) return false
    const ts = Number(raw)
    return !Number.isNaN(ts) && Date.now() - ts < DISMISS_COOLDOWN_MS
  } catch {
    return false
  }
}

function recordDismiss(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()))
  } catch {
    // Stockage local indisponible
  }
}

export default function NotificationPromptBanner(): ReactElement | null {
  const [visible, setVisible] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [iosRequired] = useState(() => isIosInstallRequired())

  useEffect(() => {
    if (!isPushConfigured() && !iosRequired) return
    if (!isPushSupported() && !iosRequired) return
    if (isRecentlyDismissed()) return

    let cancelled = false
    let timerId: number | undefined

    const evaluate = async (): Promise<void> => {
      if (iosRequired) {
        timerId = window.setTimeout(() => {
          if (!cancelled) setVisible(true)
        }, 1200)
        return
      }

      const perm = getNotificationPermission()
      if (perm !== 'default') {
        setVisible(false)
        return
      }

      const existingSub = await getCurrentPushSubscription()
      if (cancelled || existingSub) {
        setVisible(false)
        return
      }

      timerId = window.setTimeout(() => {
        if (!cancelled) setVisible(true)
      }, 1200)
    }

    void evaluate()

    const handleStatusChange = (): void => {
      if (getNotificationPermission() !== 'default') {
        setVisible(false)
      }
    }
    window.addEventListener(PUSH_STATUS_EVENT, handleStatusChange)

    return () => {
      cancelled = true
      if (timerId !== undefined) window.clearTimeout(timerId)
      window.removeEventListener(PUSH_STATUS_EVENT, handleStatusChange)
    }
  }, [iosRequired])

  if (!visible) return null

  const handleDismiss = (): void => {
    recordDismiss()
    setVisible(false)
  }

  const handleAllow = async (): Promise<void> => {
    if (submitting) return
    setErrorMsg(null)
    setSubmitting(true)

    const res = await subscribeToPush(['projects', 'announcements'])
    setSubmitting(false)

    if (res.ok) {
      setVisible(false)
      return
    }

    if (getNotificationPermission() === 'denied') {
      recordDismiss()
      setVisible(false)
      return
    }

    setErrorMsg(res.error || 'Impossible d’activer les notifications.')
  }

  return (
    <aside
      role="dialog"
      aria-label="Autoriser les notifications"
      className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[360px] z-40 rounded-2xl border border-line bg-surface/95 backdrop-blur-md shadow-2xl p-4 space-y-3"
    >
      <div className="flex items-start gap-3">
        <div className="size-9 rounded-xl bg-indigo/12 text-indigo flex items-center justify-center shrink-0">
          <Icon name="bell" className="size-4" />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm font-semibold text-ink">
            {iosRequired ? 'Installer l’app pour les alertes' : 'Activer les notifications ?'}
          </p>
          <p className="text-xs text-muted leading-relaxed">
            {iosRequired
              ? 'Ajoutez ce portfolio à votre écran d’accueil (Partager → Sur l’écran d’accueil) pour recevoir les alertes de nouveaux projets et annonces.'
              : 'Recevez une alerte dès qu’un nouveau projet ou une nouvelle annonce est publié — sans compte ni e-mail.'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          className="size-7 rounded-md flex items-center justify-center text-muted hover:text-ink transition-colors shrink-0 cursor-pointer"
          aria-label="Fermer l’invitation aux notifications"
        >
          <Icon name="close" className="size-3.5" />
        </button>
      </div>

      {errorMsg && (
        <p role="alert" className="text-xs text-rose-500">
          {errorMsg}
        </p>
      )}

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={handleDismiss}
          className="px-3 py-1.5 rounded-lg text-xs font-medium text-muted hover:text-ink hover:bg-paper transition-colors cursor-pointer"
        >
          {iosRequired ? 'Compris' : 'Plus tard'}
        </button>
        {!iosRequired && (
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleAllow()}
            className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo hover:bg-indigo-hover text-indigo-fg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            <Icon name="bell" className="size-3.5" />
            <span>{submitting ? 'Activation…' : 'Autoriser'}</span>
          </button>
        )}
      </div>
    </aside>
  )
}
