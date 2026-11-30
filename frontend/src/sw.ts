import { cleanupOutdatedCaches, precacheAndRoute, type PrecacheEntry } from 'workbox-precaching'

interface SwNotificationPayload {
  title?: string
  body?: string
  url?: string
  tag?: string
  icon?: string
  badge?: string
}

interface SwWindowClient {
  url: string
  focus: () => Promise<SwWindowClient>
  navigate?: (url: string) => Promise<SwWindowClient | null>
}

interface SwExtendableEvent extends Event {
  waitUntil: (promise: Promise<unknown>) => void
}

interface SwPushEvent extends SwExtendableEvent {
  data?: {
    json: () => SwNotificationPayload
    text: () => string
  } | null
}

interface SwNotificationClickEvent extends SwExtendableEvent {
  notification: Notification & { data?: { url?: string } }
}

interface SwGlobalScope {
  __WB_MANIFEST: Array<PrecacheEntry | string>
  location: Location
  skipWaiting: () => Promise<void>
  clients: {
    claim: () => Promise<void>
    matchAll: (options?: { type?: string; includeUncontrolled?: boolean }) => Promise<SwWindowClient[]>
    openWindow: (url: string) => Promise<SwWindowClient | null>
  }
  registration: ServiceWorkerRegistration
  addEventListener: (type: string, listener: (event: never) => void) => void
}

declare global {
  interface Window {
    __WB_MANIFEST: Array<PrecacheEntry | string>
  }
}

const sw = self as unknown as SwGlobalScope

// Pré-cache Workbox généré par vite-plugin-pwa (injectManifest)
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)

sw.addEventListener('install', () => {
  void sw.skipWaiting()
})

sw.addEventListener('activate', (event: SwExtendableEvent) => {
  event.waitUntil(sw.clients.claim())
})

function sanitizeTargetUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return '/'
  try {
    const parsed = new URL(rawUrl, sw.location.origin)
    if (parsed.origin !== sw.location.origin) return '/'
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return '/'
  }
}

sw.addEventListener('push', (event: SwPushEvent) => {
  let payload: SwNotificationPayload = {}
  if (event.data) {
    try {
      payload = event.data.json()
    } catch {
      payload = { body: event.data.text() }
    }
  }

  const title = payload.title?.trim() || 'Nouveauté sur le portfolio d’Angy'
  const body = payload.body?.trim() || 'Découvrez la dernière publication.'
  const targetUrl = sanitizeTargetUrl(payload.url)

  const options: NotificationOptions & { vibrate?: number[] } = {
    body,
    icon: payload.icon || '/pwa-192x192.png',
    badge: payload.badge || '/pwa-192x192.png',
    tag: payload.tag || 'angy-portfolio-update',
    vibrate: [120, 60, 120],
    data: { url: targetUrl },
  }

  event.waitUntil(sw.registration.showNotification(title, options))
})

sw.addEventListener('notificationclick', (event: SwNotificationClickEvent) => {
  event.notification.close()
  const targetPath = sanitizeTargetUrl(event.notification.data?.url)
  const targetAbsoluteUrl = new URL(targetPath, sw.location.origin).href

  event.waitUntil(
    sw.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(async (clientList) => {
        for (const client of clientList) {
          try {
            const clientUrl = new URL(client.url)
            if (clientUrl.origin === sw.location.origin) {
              if (typeof client.navigate === 'function') {
                await client.navigate(targetAbsoluteUrl)
              }
              return client.focus()
            }
          } catch {
            // Ignorer un client invalide
          }
        }
        return sw.clients.openWindow(targetAbsoluteUrl)
      })
  )
})
