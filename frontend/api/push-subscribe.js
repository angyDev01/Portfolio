import { createClient } from '@supabase/supabase-js'

const DEFAULT_SUPABASE_URL = 'https://bemwrrgnquvnuuxjghhm.supabase.co'

function getSupabaseAdmin() {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceKey) return null
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

function isValidPushEndpoint(endpoint) {
  if (typeof endpoint !== 'string' || endpoint.length < 16 || endpoint.length > 2048) {
    return false
  }
  try {
    const parsed = new URL(endpoint)
    return parsed.protocol === 'https:'
  } catch {
    return false
  }
}

const ALLOWED_TOPICS = new Set(['projects', 'announcements'])

function sanitizeTopics(rawTopics) {
  if (!Array.isArray(rawTopics) || rawTopics.length === 0) {
    return ['projects', 'announcements']
  }
  const filtered = rawTopics.filter((t) => typeof t === 'string' && ALLOWED_TOPICS.has(t))
  return filtered.length > 0 ? Array.from(new Set(filtered)) : ['projects', 'announcements']
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'POST' && req.method !== 'DELETE') {
    return res.status(405).json({ ok: false, error: 'Méthode non autorisée.' })
  }

  const supabase = getSupabaseAdmin()
  if (!supabase) {
    return res.status(503).json({
      ok: false,
      error: 'Service Web Push non configuré côté serveur (SUPABASE_SERVICE_ROLE_KEY manquante).',
    })
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {}

  if (req.method === 'DELETE') {
    const endpoint = typeof body.endpoint === 'string' ? body.endpoint.trim() : ''
    if (!isValidPushEndpoint(endpoint)) {
      return res.status(400).json({ ok: false, error: 'Endpoint invalide.' })
    }

    const { error } = await supabase
      .from('push_subscriptions')
      .delete()
      .eq('endpoint', endpoint)

    if (error) {
      return res.status(500).json({ ok: false, error: 'Erreur lors du désabonnement.' })
    }

    return res.status(200).json({ ok: true })
  }

  // POST : enregistrement / mise à jour d'un abonnement
  const subscription = body.subscription && typeof body.subscription === 'object' ? body.subscription : body
  const endpoint = typeof subscription.endpoint === 'string' ? subscription.endpoint.trim() : ''
  const p256dh = typeof subscription?.keys?.p256dh === 'string' ? subscription.keys.p256dh.trim() : ''
  const auth = typeof subscription?.keys?.auth === 'string' ? subscription.keys.auth.trim() : ''

  if (!isValidPushEndpoint(endpoint) || p256dh.length < 16 || auth.length < 8) {
    return res.status(400).json({ ok: false, error: 'Abonnement Push invalide.' })
  }

  const topics = sanitizeTopics(body.topics)
  const userAgent =
    typeof req.headers['user-agent'] === 'string'
      ? req.headers['user-agent'].slice(0, 240)
      : null

  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      endpoint,
      p256dh,
      auth,
      topics,
      user_agent: userAgent,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'endpoint' }
  )

  if (error) {
    return res.status(500).json({ ok: false, error: 'Impossible d’enregistrer l’abonnement.' })
  }

  return res.status(200).json({ ok: true })
}
