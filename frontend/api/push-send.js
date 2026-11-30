import webpush from 'web-push'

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

async function callAdminRpc(supabaseUrl, anonKey, jwt, rpcName, params) {
  return fetch(`${supabaseUrl}/rest/v1/rpc/${rpcName}`, {
    method: 'POST',
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${jwt}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  })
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

  const vapidPublicKey = process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY
  const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY
  const vapidSubject = process.env.VAPID_SUBJECT || 'mailto:angynewdev@gmail.com'

  if (!vapidPublicKey || !vapidPrivateKey) {
    return res.status(503).json({
      ok: false,
      error:
        'Notifications Push non configurées sur le serveur (VAPID_PUBLIC_KEY ou VAPID_PRIVATE_KEY manquante).',
    })
  }

  const authHeader = typeof req.headers.authorization === 'string' ? req.headers.authorization : ''
  const jwt = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (!jwt) {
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

  // La RPC vérifie public.is_admin() côté Postgres avec le JWT de l'admin
  const fetchRes = await callAdminRpc(
    supabaseUrl,
    anonKey,
    jwt,
    'get_push_subscriptions_for_admin',
    { p_topic: topic }
  )

  if (fetchRes.status === 401 || fetchRes.status === 403) {
    return res.status(403).json({ ok: false, error: 'Accès réservé à l’administrateur.' })
  }

  if (!fetchRes.ok) {
    const errText = await fetchRes.text().catch(() => '')
    if (errText.includes('Forbidden') || errText.includes('42501')) {
      return res.status(403).json({ ok: false, error: 'Accès réservé à l’administrateur.' })
    }
    return res.status(500).json({ ok: false, error: 'Impossible de lire les abonnements.' })
  }

  const subscriptions = await fetchRes.json().catch(() => [])
  const list = Array.isArray(subscriptions) ? subscriptions : []
  if (list.length === 0) {
    return res.status(200).json({ ok: true, sent: 0, failed: 0, cleaned: 0 })
  }

  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey)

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
          console.error('[push-send] Erreur envoi Web Push:', statusCode, err?.body || err?.message)
          failed += 1
        }
      }
    })
  )

  if (expiredIds.length > 0) {
    await callAdminRpc(supabaseUrl, anonKey, jwt, 'delete_push_subscriptions_by_ids', {
      p_ids: expiredIds,
    }).catch(() => undefined)
  }

  return res.status(200).json({
    ok: true,
    sent,
    failed,
    cleaned: expiredIds.length,
  })
}
