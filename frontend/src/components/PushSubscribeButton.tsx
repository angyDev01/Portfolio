import { useEffect, useState, type ReactElement } from 'react'
import Icon from './Icon'
import {
  getCurrentPushSubscription,
  getNotificationPermission,
  isIosInstallRequired,
  isPushConfigured,
  isPushSupported,
  subscribeToPush,
  unsubscribeFromPush,
} from '../services/pushService'

interface PushSubscribeButtonProps {
  variant?: 'icon' | 'banner'
  className?: string
}

export default function PushSubscribeButton({
  variant = 'icon',
  className = '',
}: PushSubscribeButtonProps): ReactElement | null {
  const [supported] = useState(() => isPushSupported())
  const [configured] = useState(() => isPushConfigured())
  const [iosRequired] = useState(() => isIosInstallRequired())
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermission()
  )
  const [subscribed, setSubscribed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  useEffect(() => {
    if (!supported) return
    let cancelled = false
    void getCurrentPushSubscription().then((sub) => {
      if (!cancelled) {
        setSubscribed(Boolean(sub))
      }
    })
    return () => {
      cancelled = true
    }
  }, [supported])

  if (!configured && !iosRequired) return null
  if (!supported && !iosRequired) return null

  const handleToggle = async (): Promise<void> => {
    if (loading) return
    setFeedback(null)

    if (iosRequired) {
      setFeedback('Sur iPhone/iPad, ajoutez d’abord le site à l’écran d’accueil (Partager → Sur l’écran d’accueil) pour activer les alertes.')
      return
    }

    if (permission === 'denied') {
      setFeedback('Notifications bloquées dans les réglages de votre navigateur.')
      return
    }

    setLoading(true)
    if (subscribed) {
      const res = await unsubscribeFromPush()
      if (res.ok) {
        setSubscribed(false)
        setFeedback('Alertes désactivées sur cet appareil.')
      } else {
        setFeedback(res.error || 'Impossible de désactiver les alertes.')
      }
    } else {
      const res = await subscribeToPush(['projects', 'announcements'])
      setPermission(getNotificationPermission())
      if (res.ok) {
        setSubscribed(true)
        setFeedback('Alertes activées ! Vous serez prévenu des nouveaux projets et annonces.')
      } else if (res.error) {
        setFeedback(res.error)
      }
    }
    setLoading(false)
  }

  if (variant === 'icon') {
    const label = subscribed
      ? 'Alertes PWA activées (cliquer pour désactiver)'
      : iosRequired
        ? 'Installer la PWA pour recevoir les alertes'
        : 'Recevoir les alertes de publication'

    return (
      <div className={`relative ${className}`}>
        <button
          type="button"
          onClick={() => void handleToggle()}
          disabled={loading}
          title={feedback || label}
          aria-label={label}
          aria-pressed={subscribed}
          className={`btn-tactile relative flex size-11 md:size-9 items-center justify-center rounded-md border transition-colors cursor-pointer ${
            subscribed
              ? 'border-indigo/50 bg-indigo/10 text-indigo'
              : 'border-line bg-transparent text-muted hover:text-ink hover:border-ink/30'
          }`}
        >
          <Icon name="bell" className="size-4" />
          {subscribed && (
            <span
              className="absolute top-1.5 right-1.5 size-2 rounded-full bg-emerald-500 ring-2 ring-paper"
              aria-hidden="true"
            />
          )}
        </button>

        {feedback && (
          <div
            role="status"
            className="absolute right-0 mt-2 w-64 p-2.5 rounded-lg border border-line bg-surface shadow-lg text-xs text-ink z-50"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="leading-snug">{feedback}</p>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-muted hover:text-ink shrink-0 cursor-pointer"
                aria-label="Fermer le message"
              >
                <Icon name="close" className="size-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      className={`rounded-xl border border-line bg-surface p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${className}`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`size-9 rounded-lg flex items-center justify-center shrink-0 ${
            subscribed ? 'bg-emerald-500/15 text-emerald-500' : 'bg-indigo/10 text-indigo'
          }`}
        >
          <Icon name="bell" className="size-4" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-ink">
            {subscribed ? 'Alertes PWA activées sur cet appareil' : 'Être prévenu des nouvelles publications'}
          </p>
          <p className="text-xs text-muted leading-relaxed">
            {iosRequired
              ? 'Sur iOS, installez d’abord ce site sur votre écran d’accueil (Partager → Sur l’écran d’accueil) pour recevoir les notifications.'
              : subscribed
                ? 'Vous recevrez une notification lors de la sortie d’un nouveau projet ou d’une annonce importante.'
                : 'Recevez une notification discrète dès qu’un nouveau projet ou une annonce est publié — sans compte ni e-mail.'}
          </p>
          {feedback && (
            <p role="status" className="text-xs font-medium text-indigo pt-1">
              {feedback}
            </p>
          )}
        </div>
      </div>

      {!iosRequired && (
        <button
          type="button"
          onClick={() => void handleToggle()}
          disabled={loading || permission === 'denied'}
          className={`btn-tactile shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
            subscribed
              ? 'border border-line bg-paper text-ink hover:border-rose-500/40 hover:text-rose-500'
              : 'bg-indigo hover:bg-indigo-hover text-indigo-fg'
          }`}
        >
          <Icon name={subscribed ? 'check' : 'bell'} className="size-3.5" />
          <span>
            {loading
              ? 'En cours...'
              : permission === 'denied'
                ? 'Bloquées'
                : subscribed
                  ? 'Désactiver'
                  : 'Activer les alertes'}
          </span>
        </button>
      )}
    </div>
  )
}
