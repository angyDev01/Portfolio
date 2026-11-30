const DEFAULT_SITE_ORIGIN = 'https://portfolio-vs28.vercel.app'
const DEFAULT_SUPABASE_URL = 'https://bemwrrgnquvnuuxjghhm.supabase.co'
const DEFAULT_SUPABASE_KEY = 'sb_publishable_SpSllH6khfzhvjIceQPOZA_WPlckQAV'
const DEFAULT_OG_IMAGE_PATH = '/og-default.png'
const OG_CACHE_VERSION = '2'

const THEME_COLORS = {
  profile: '#8F9BFF',
  project: '#8F9BFF',
  announcement: '#F2C445',
  poll: '#34D399',
  credentials: '#8F9BFF',
  page: '#8F9BFF',
}

function buildCacheVersion(updatedAt, createdAt) {
  const rawDate = updatedAt || createdAt
  if (!rawDate) return OG_CACHE_VERSION
  const ms = Date.parse(rawDate)
  if (Number.isNaN(ms) || ms <= 0) return OG_CACHE_VERSION
  return `${OG_CACHE_VERSION}-${ms}`
}

function buildOgEndpointUrl(siteOrigin, type, id, version = OG_CACHE_VERSION) {
  const params = new URLSearchParams({ type })
  if (id) params.set('id', id)
  params.set('v', version || OG_CACHE_VERSION)
  return `${siteOrigin}/api/og?${params.toString()}`
}

const SLUG_RE = /^[a-z0-9][a-z0-9-_]{0,120}$/i
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const KIND_LABELS = {
  project_wip: 'Projet en cours',
  event: 'Événement à venir',
  news: 'Actualité',
}

function resolveSiteOrigin(req) {
  const configured = process.env.SITE_URL?.trim()
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '')
  }
  const rawProto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim()
  const proto = rawProto === 'http' ? 'http' : 'https'
  const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim()
  if (rawHost && /^[a-z0-9.-]+(?::\d+)?$/i.test(rawHost)) {
    return `${proto}://${rawHost}`
  }
  return DEFAULT_SITE_ORIGIN
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const SAFE_MARKDOWN_LINK_RE = /\[([^\]]+)\]\(((?:\([^)\s]*\)|[^)\s])+)\)/g

function isAllowedMarkdownTarget(target) {
  const clean = String(target ?? '').trim()
  if (!clean) return false
  if (clean.startsWith('#')) return true
  if (clean.startsWith('/') && !clean.startsWith('//')) return true
  return /^(https?:\/\/|www\.|mailto:|tel:)/i.test(clean)
}

function stripMarkdownLinks(text) {
  return String(text ?? '').replace(SAFE_MARKDOWN_LINK_RE, (full, label, target) =>
    isAllowedMarkdownTarget(target) && String(label).trim() ? String(label).trim() : full
  )
}

function truncateText(text, maxLen = 190) {
  const clean = stripMarkdownLinks(text).replace(/\s+/g, ' ').trim()
  if (clean.length <= maxLen) return clean
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`
}

async function querySupabase(supabaseUrl, supabaseKey, path) {
  if (!supabaseUrl || !supabaseKey) return null
  try {
    const response = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/rest/v1/${path}`, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Accept: 'application/json',
      },
    })
    if (!response.ok) return null
    const data = await response.json()
    return Array.isArray(data) ? data : null
  } catch {
    return null
  }
}

export default async function handler(req, res) {
  const siteOrigin = resolveSiteOrigin(req)
  const supabaseUrl =
    process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL
  const supabaseKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    DEFAULT_SUPABASE_KEY

  const rawType = Array.isArray(req.query?.type) ? req.query.type[0] : req.query?.type
  const rawId = Array.isArray(req.query?.id) ? req.query.id[0] : req.query?.id
  const rawDirect = Array.isArray(req.query?.direct) ? req.query.direct[0] : req.query?.direct
  const type = String(rawType || 'profile').trim()
  const id = String(rawId || '').trim()
  const isDirectBotPreview = String(rawDirect || '') === '1'

  let title = 'Yao Jean Angoa (Angy) | Développeur Full-Stack Web'
  let description =
    "Portfolio de Yao Jean Angoa (Angy), développeur Full-Stack Web. Conception d'applications web réactives, robustes et centrées utilisateur."
  let imageUrl = `${siteOrigin}${DEFAULT_OG_IMAGE_PATH}`
  let redirectUrl = `${siteOrigin}/`
  let ogUrl = `${siteOrigin}/s/profil`
  let ogType = 'website'
  let themeColor = THEME_COLORS.profile
  let publishedTime = ''

  if (type === 'project' && SLUG_RE.test(id)) {
    const rows = await querySupabase(
      supabaseUrl,
      supabaseKey,
      `projects?select=slug,title,tagline,summary,description,cover_image_url,images,status,is_featured,created_at,updated_at&slug=eq.${encodeURIComponent(id)}&limit=1`
    )
    const project = rows?.[0]
    if (project) {
      const prefix = project.is_featured
        ? 'À la une · '
        : project.status === 'in_progress'
          ? 'En cours · '
          : ''
      title = truncateText(`${prefix}${project.title} — Angy`, 70)
      description = truncateText(
        project.summary || project.tagline || project.description || description,
        160
      )
      const version = buildCacheVersion(project.updated_at, project.created_at)
      imageUrl = buildOgEndpointUrl(siteOrigin, 'project', project.slug, version)
      redirectUrl = `${siteOrigin}/projets?projet=${encodeURIComponent(project.slug)}`
      ogUrl = isDirectBotPreview
        ? redirectUrl
        : `${siteOrigin}/s/projet/${encodeURIComponent(project.slug)}`
      ogType = 'article'
      themeColor = THEME_COLORS.project
      publishedTime = project.created_at || ''
    } else {
      redirectUrl = `${siteOrigin}/projets`
      ogUrl = redirectUrl
      imageUrl = buildOgEndpointUrl(siteOrigin, 'page', 'projects', OG_CACHE_VERSION)
    }
  } else if (type === 'announcement' && UUID_RE.test(id)) {
    const rows = await querySupabase(
      supabaseUrl,
      supabaseKey,
      `announcements?select=id,title,kind,content,cover_image_url,event_date,created_at,updated_at&id=eq.${encodeURIComponent(id)}&is_published=eq.true&limit=1`
    )
    const ann = rows?.[0]
    if (ann) {
      const kindLabel = KIND_LABELS[ann.kind] || 'Actualité'
      title = truncateText(`${ann.title} · ${kindLabel} — Angy`, 70)
      description = truncateText(ann.content || description, 160)
      const version = buildCacheVersion(ann.updated_at, ann.created_at)
      imageUrl = buildOgEndpointUrl(siteOrigin, 'announcement', ann.id, version)
      redirectUrl = `${siteOrigin}/actualites?annonce=${encodeURIComponent(ann.id)}`
      ogUrl = isDirectBotPreview
        ? redirectUrl
        : `${siteOrigin}/s/actualite/${encodeURIComponent(ann.id)}`
      ogType = 'article'
      themeColor = THEME_COLORS.announcement
      publishedTime = ann.created_at || ''
    } else {
      redirectUrl = `${siteOrigin}/actualites`
      ogUrl = redirectUrl
      imageUrl = buildOgEndpointUrl(siteOrigin, 'page', 'updates', OG_CACHE_VERSION)
    }
  } else if (type === 'poll' && UUID_RE.test(id)) {
    const [pollRows, profileRows] = await Promise.all([
      querySupabase(
        supabaseUrl,
        supabaseKey,
        `polls?select=id,question,description,is_active,created_at&id=eq.${encodeURIComponent(id)}&limit=1`
      ),
      querySupabase(
        supabaseUrl,
        supabaseKey,
        'profile?select=name,alias&order=created_at.desc&limit=1'
      ),
    ])
    const poll = pollRows?.[0]
    const profile = profileRows?.[0]
    if (poll) {
      title = truncateText(`Sondage : ${poll.question} — ${profile?.alias || 'Angy'}`, 70)
      description = truncateText(
        poll.description || 'Participez au sondage en cours sur le portfolio de Yao Jean Angoa.',
        160
      )
      const version = buildCacheVersion(null, poll.created_at)
      imageUrl = buildOgEndpointUrl(siteOrigin, 'poll', poll.id, version)
      redirectUrl = `${siteOrigin}/actualites?sondage=${encodeURIComponent(poll.id)}`
      ogUrl = isDirectBotPreview
        ? redirectUrl
        : `${siteOrigin}/s/sondage/${encodeURIComponent(poll.id)}`
      ogType = 'website'
      themeColor = THEME_COLORS.poll
    } else {
      redirectUrl = `${siteOrigin}/actualites`
      ogUrl = redirectUrl
      imageUrl = buildOgEndpointUrl(siteOrigin, 'page', 'updates', OG_CACHE_VERSION)
    }
  } else if (type === 'credentials') {
    let credCount = 0
    try {
      const rows = await querySupabase(
        supabaseUrl,
        supabaseKey,
        'credentials?select=id&limit=30'
      )
      credCount = Array.isArray(rows) ? rows.length : 0
    } catch {
      credCount = 0
    }
    title = 'Diplômes & Certifications — Yao Jean Angoa (Angy)'
    description = truncateText(
      credCount > 0
        ? `${credCount} diplômes, certifications professionnelles et formations vérifiables en ligne sur le portfolio de Yao Jean Angoa.`
        : 'Formation académique, certifications professionnelles délivrées par des organismes reconnus et justificatifs consultables.',
      160
    )
    imageUrl = buildOgEndpointUrl(siteOrigin, 'credentials', '', OG_CACHE_VERSION)
    redirectUrl = `${siteOrigin}/parcours`
    ogUrl = isDirectBotPreview ? redirectUrl : `${siteOrigin}/s/parcours`
    ogType = 'website'
    themeColor = THEME_COLORS.credentials
  } else if (type === 'page') {
    const pageKey = id.toLowerCase()
    if (pageKey === 'projects') {
      title = 'Projets & Réalisations | Yao Jean Angoa (Angy)'
      description = truncateText(
        "Découvrez mes réalisations complètes d'applications web : démos interactives, architectures serveur et code source.",
        160
      )
      redirectUrl = `${siteOrigin}/projets`
      imageUrl = buildOgEndpointUrl(siteOrigin, 'page', 'projects', OG_CACHE_VERSION)
    } else if (pageKey === 'skills') {
      title = 'Compétences & Stack Technologique | Yao Jean Angoa (Angy)'
      description = truncateText(
        'Stack technique maîtrisée par Yao Jean Angoa : React, TypeScript, Node.js, PostgreSQL et Tailwind CSS.',
        160
      )
      redirectUrl = `${siteOrigin}/competences`
      imageUrl = buildOgEndpointUrl(siteOrigin, 'page', 'skills', OG_CACHE_VERSION)
    } else if (pageKey === 'updates') {
      title = 'Actualités, Chantiers & Sondages | Yao Jean Angoa (Angy)'
      description = truncateText(
        'Suivez mes projets en préparation, événements à venir, commentaires et sondages communautaires.',
        160
      )
      redirectUrl = `${siteOrigin}/actualites`
      imageUrl = buildOgEndpointUrl(siteOrigin, 'page', 'updates', OG_CACHE_VERSION)
    } else if (pageKey === 'contact') {
      title = 'Contact & Échange | Yao Jean Angoa (Angy)'
      description = truncateText(
        'Prendre contact avec Yao Jean Angoa (Angy) pour une mission, une opportunité ou un échange technique. Réponse sous 24h.',
        160
      )
      redirectUrl = `${siteOrigin}/contact`
      imageUrl = buildOgEndpointUrl(siteOrigin, 'page', 'contact', OG_CACHE_VERSION)
    } else {
      redirectUrl = `${siteOrigin}/`
      imageUrl = buildOgEndpointUrl(siteOrigin, 'profile', '', OG_CACHE_VERSION)
    }
    ogUrl = redirectUrl
    ogType = 'website'
    themeColor = THEME_COLORS.page
  } else {
    const profileRows = await querySupabase(
      supabaseUrl,
      supabaseKey,
      'profile?select=name,alias,role,short_bio,created_at,updated_at&order=created_at.desc&limit=1'
    )
    const profile = profileRows?.[0]
    if (profile) {
      const fullName = profile.name || 'Yao Jean Angoa'
      const alias = profile.alias || 'Angy'
      const role = profile.role || 'Développeur Full-Stack Web'
      title = truncateText(`${fullName} (${alias}) | ${role}`, 70)
      description = truncateText(profile.short_bio || description, 160)
    }
    const version = buildCacheVersion(profile?.updated_at, profile?.created_at)
    imageUrl = buildOgEndpointUrl(siteOrigin, 'profile', '', version)
    redirectUrl = `${siteOrigin}/`
    ogUrl = isDirectBotPreview ? redirectUrl : `${siteOrigin}/s/profil`
    themeColor = THEME_COLORS.profile
  }

  const safeTitle = escapeHtml(title)
  const safeDescription = escapeHtml(description)
  const safeImage = escapeHtml(imageUrl)
  const safeOgUrl = escapeHtml(ogUrl)
  const safeRedirectAttr = escapeHtml(redirectUrl)
  const safeRedirectJs = JSON.stringify(redirectUrl).replace(/</g, '\\u003c')
  const robotsMeta = isDirectBotPreview ? 'index, follow' : 'noindex, follow'
  const publishedMetaTag =
    ogType === 'article' && publishedTime
      ? `\n  <meta property="article:published_time" content="${escapeHtml(publishedTime)}" />`
      : ''
  const redirectTags = isDirectBotPreview
    ? ''
    : `\n  <script>window.location.replace(${safeRedirectJs});</script>\n  <noscript><meta http-equiv="refresh" content="0;url=${safeRedirectAttr}" /></noscript>`

  const html = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <meta name="robots" content="${robotsMeta}" />
  <meta name="theme-color" content="${themeColor}" />
  <meta name="description" content="${safeDescription}" />
  <meta itemprop="name" content="${safeTitle}" />
  <meta itemprop="description" content="${safeDescription}" />
  <meta itemprop="image" content="${safeImage}" />
  <link itemprop="thumbnailUrl" href="${safeImage}" />
  <meta property="og:type" content="${ogType}" />
  <meta property="og:site_name" content="Portfolio de Yao Jean Angoa (Angy)" />
  <meta property="og:locale" content="fr_FR" />
  <meta property="og:url" content="${safeOgUrl}" />
  <meta property="og:title" content="${safeTitle}" />
  <meta property="og:description" content="${safeDescription}" />${publishedMetaTag}
  <meta property="og:image" content="${safeImage}" />
  <meta property="og:image:url" content="${safeImage}" />
  <meta property="og:image:secure_url" content="${safeImage}" />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${safeTitle}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:site" content="@Angy656261" />
  <meta name="twitter:creator" content="@Angy656261" />
  <meta name="twitter:title" content="${safeTitle}" />
  <meta name="twitter:description" content="${safeDescription}" />
  <meta name="twitter:image" content="${safeImage}" />
  <meta name="twitter:image:alt" content="${safeTitle}" />
  <link rel="canonical" href="${safeRedirectAttr}" />${redirectTags}
</head>
<body style="font-family:system-ui,sans-serif;background:#0E1615;color:#E3E9E6;padding:24px;">
  <p>Ouverture de <a href="${safeRedirectAttr}" style="color:#8F9BFF;">${safeTitle}</a>…</p>
</body>
</html>`

  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  if (!isDirectBotPreview) {
    res.setHeader('X-Robots-Tag', 'noindex, follow')
  }
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600')
  res.status(200).send(html)
}
