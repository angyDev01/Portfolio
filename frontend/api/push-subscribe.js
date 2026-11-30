const DEFAULT_SUPABASE_URL = 'https://bemwrrgnquvnuuxjghhm.supabase.co'
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_SpSllH6khfzhvjIceQPOZA_WPlckQAV'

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

async function callSupabaseRpc(supabaseUrl, apiKey, rpcName, params) {
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/${rpcName}`, {
    method: 'POST',
    headers: {
      apikey: apiKey,
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  })
  return response
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'POST' && req.method !== 'DELETE') {
    return res.status(405).json({ ok: false, error: 'Méthode non autorisée.' })
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL
  const apiKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    DEFAULT_SUPABASE_ANON_KEY

  const body = req.body && typeof req.body === 'object' ? req.body : {}

  if (req.method === 'DELETE') {
    const endpoint = typeof body.endpoint === 'string' ? body.endpoint.trim() : ''
    if (!isValidPushEndpoint(endpoint)) {
      return res.status(400).json({ ok: false, error: 'Endpoint invalide.' })
    }

    const rpcRes = await callSupabaseRpc(supabaseUrl, apiKey, 'delete_push_subscription', {
      p_endpoint: endpoint,
    })

    if (!rpcRes.ok) {
      return res.status(500).json({ ok: false, error: 'Erreur lors du désabonnement.' })
    }

    return res.status(200).json({ ok: true })
  }

  // POST : enregistrement / mise à jour d'un abonnement
  const subscription =
    body.subscription && typeof body.subscription === 'object' ? body.subscription : body
  const endpoint = typeof subscription.endpoint === 'string' ? subscription.endpoint.trim() : ''
  const p256dh =
    typeof subscription?.keys?.p256dh === 'string' ? subscription.keys.p256dh.trim() : ''
  const auth = typeof subscription?.keys?.auth === 'string' ? subscription.keys.auth.trim() : ''

  if (!isValidPushEndpoint(endpoint) || p256dh.length < 16 || auth.length < 8) {
    return res.status(400).json({ ok: false, error: 'Abonnement Push invalide.' })
  }

  const topics = sanitizeTopics(body.topics)
  const userAgent =
    typeof req.headers['user-agent'] === 'string'
      ? req.headers['user-agent'].slice(0, 240)
      : null

  const rpcRes = await callSupabaseRpc(supabaseUrl, apiKey, 'upsert_push_subscription', {
    p_endpoint: endpoint,
    p_p256dh: p256dh,
    p_auth: auth,
    p_topics: topics,
    p_user_agent: userAgent,
  })

  if (!rpcRes.ok) {
    return res.status(500).json({ ok: false, error: 'Impossible d’enregistrer l’abonnement.' })
  }

  return res.status(200).json({ ok: true })
}
