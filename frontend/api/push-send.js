import webpush from 'web-push'
import { createClient } from '@supabase/supabase-js'

const DEFAULT_SUPABASE_URL = 'https://bemwrrgnquvnuuxjghhm.supabase.co'
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_SpSllH6khfzhvjIceQPOZA_WPlckQAV'

function sanitizeRelativeUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return '/'
  const trimmed = rawUrl.trim()
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed
  }
  return '/'
}

async function verifyAdminJwt(supabaseUrl, anonKey, jwt) {
  if (!jwt) return false
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/is_admin`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${jwt}`,
        'Content-Type': 'application/json',
      },
      body: '{}',
    })
    if (!res.ok) return false
    const result = await res.json()
    return result === true
  } catch {
    return false
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Méthode non autorisée.' })
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL
  const anonKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    DEFAULT_SUPABASE_ANON_KEY
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  const vapidPublicKey = process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY
  const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY
  const vapidSubject = process.env.VAPID_SUBJECT || 'mailto:contact@angydev.com'

  if (!serviceKey || !vapidPublicKey || !vapidPrivateKey) {
    return res.status(503).json({
      ok: false,
      error:
        'Notifications Push non configurées sur le serveur (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY ou SUPABASE_SERVICE_ROLE_KEY manquante).',
    })
  }

  const authHeader = typeof req.headers.authorization === 'string' ? req.headers.authorization : ''
  const jwt = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const isAdmin = await verifyAdminJwt(supabaseUrl, anonKey, jwt)
  if (!isAdmin) {
    return res.status(403).json({ ok: false, error: 'Accès réservé à l’administrateur.' })
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {}
  const topic = body.topic === 'projects' || body.topic === 'announcements' ? body.topic : 'announcements'
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : ''
  const message = typeof body.body === 'string' ? body.body.trim().slice(0, 220) : ''
  const url = sanitizeRelativeUrl(body.url)
  const tag = typeof body.tag === 'string' ? body.tag.trim().slice(0, 80) : `angy-${topic}`

  if (!title) {
    return res.status(400).json({ ok: false, error: 'Titre de notification requis.' })
  }

  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey)

  const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: subscriptions, error: fetchError } = await supabaseAdmin
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .contains('topics', [topic])

  if (fetchError) {
    return res.status(500).json({ ok: false, error: 'Impossible de lire les abonnements.' })
  }

  const list = Array.isArray(subscriptions) ? subscriptions : []
  if (list.length === 0) {
    return res.status(200).json({ ok: true, sent: 0, failed: 0, cleaned: 0 })
  }

  const payload = JSON.stringify({
    title,
    body: message || 'Découvrez cette nouveauté sur le portfolio.',
    url,
    tag,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
  })

  const expiredIds = []
  let sent = 0
  let failed = 0

  await Promise.allSettled(
    list.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          payload,
          { TTL: 86_400 }
        )
        sent += 1
      } catch (err) {
        const statusCode = err && typeof err === 'object' ? err.statusCode : undefined
        if (statusCode === 404 || statusCode === 410) {
          expiredIds.push(sub.id)
        } else {
          failed += 1
        }
      }
    })
  )

  if (expiredIds.length > 0) {
    await supabaseAdmin.from('push_subscriptions').delete().in('id', expiredIds)
  }

  return res.status(200).json({
    ok: true,
    sent,
    failed,
    cleaned: expiredIds.length,
  })
}
