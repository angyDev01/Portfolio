import { supabase } from '../lib/supabase'

export type PushTopic = 'projects' | 'announcements'

export interface SendPushInput {
  topic: PushTopic
  title: string
  body: string
  url: string
  tag?: string
}

export interface SendPushResult {
  ok: boolean
  sent?: number
  failed?: number
  cleaned?: number
  error?: string
}

export const PUSH_STATUS_EVENT = 'angy:push-status-changed'

function emitPushStatusChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PUSH_STATUS_EVENT))
  }
}

const VAPID_PUBLIC_KEY = (import.meta.env.VITE_VAPID_PUBLIC_KEY || '').trim()

/**
 * Convertit une clé publique VAPID (Base64URL) en Uint8Array pour PushManager.subscribe.
 */
export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = atob(base64)
  const buffer = new ArrayBuffer(rawData.length)
  const outputArray = new Uint8Array(buffer)
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

export function isPushConfigured(): boolean {
  return VAPID_PUBLIC_KEY.length >= 32
}

export function isPushSupported(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

/**
 * Sur iOS/iPadOS, les notifications Web Push ne sont disponibles que lorsque
 * l'application est installée sur l'écran d'accueil (mode standalone, iOS 16.4+).
 */
export function isIosInstallRequired(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  const isIosDevice =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (!isIosDevice) return false

  const navWithStandalone = navigator as Navigator & { standalone?: boolean }
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches || navWithStandalone.standalone === true
  return !isStandalone
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isPushSupported()) return 'unsupported'
  return Notification.permission
}

export async function getCurrentPushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null
  try {
    const registration = await navigator.serviceWorker.ready
    return await registration.pushManager.getSubscription()
  } catch {
    return null
  }
}

export async function subscribeToPush(
  topics: PushTopic[] = ['projects', 'announcements']
): Promise<{ ok: boolean; subscription?: PushSubscription; error?: string }> {
  if (!isPushSupported()) {
    return { ok: false, error: 'Les notifications ne sont pas supportées sur ce navigateur.' }
  }
  if (!isPushConfigured()) {
    return {
      ok: false,
      error: 'Clé VAPID manquante (VITE_VAPID_PUBLIC_KEY non configurée).',
    }
  }

  try {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      return {
        ok: false,
        error:
          permission === 'denied'
            ? 'Les notifications sont bloquées dans les réglages de votre navigateur.'
            : 'Autorisation non accordée.',
      }
    }

    const registration = await navigator.serviceWorker.ready
    let subscription = await registration.pushManager.getSubscription()
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      })
    }

    const res = await fetch('/api/push-subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: subscription.toJSON(), topics }),
    })

    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        error: data.error || 'Impossible d’enregistrer l’abonnement sur le serveur.',
      }
    }

    emitPushStatusChange()
    return { ok: true, subscription }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erreur lors de l’activation des notifications.'
    return { ok: false, error: msg }
  }
}

export async function unsubscribeFromPush(): Promise<{ ok: boolean; error?: string }> {
  if (!isPushSupported()) return { ok: true }
  try {
    const registration = await navigator.serviceWorker.ready
    const subscription = await registration.pushManager.getSubscription()
    if (!subscription) return { ok: true }

    const endpoint = subscription.endpoint
    await subscription.unsubscribe()

    await fetch('/api/push-subscribe', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint }),
    }).catch(() => undefined)

    emitPushStatusChange()
    return { ok: true }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Impossible de désactiver les notifications.'
    return { ok: false, error: msg }
  }
}

export async function sendAdminPushNotification(input: SendPushInput): Promise<SendPushResult> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession()
    const token = session?.access_token
    if (!token) {
      return { ok: false, error: 'Session administrateur expirée.' }
    }

    const res = await fetch('/api/push-send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
    })

    const data = (await res.json().catch(() => ({}))) as SendPushResult
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Échec de l’envoi des notifications.' }
    }
    return data
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erreur réseau lors de l’envoi push.'
    return { ok: false, error: msg }
  }
}
