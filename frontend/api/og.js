import { ImageResponse } from '@vercel/og'
import {
  OG_WIDTH,
  OG_HEIGHT,
  buildOgCardTree,
  isOgCompatibleMime,
  truncateOgText,
} from './_ogLayout.js'

export const config = {
  runtime: 'edge',
}

const DEFAULT_SITE_ORIGIN = 'https://portfolio-vs28.vercel.app'
const DEFAULT_SUPABASE_URL = 'https://bemwrrgnquvnuuxjghhm.supabase.co'
const DEFAULT_SUPABASE_KEY = 'sb_publishable_SpSllH6khfzhvjIceQPOZA_WPlckQAV'

const SLUG_RE = /^[a-z0-9][a-z0-9-_]{0,120}$/i
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_IMAGE_BYTES = 2_500_000
const IMAGE_FETCH_TIMEOUT_MS = 2500
const FONT_FETCH_TIMEOUT_MS = 1400

const ANNOUNCEMENT_KIND_LABELS = {
  project_wip: 'Projet en cours',
  event: 'Événement',
  news: 'Actualité',
}

const CREDENTIAL_KIND_LABELS = {
  degree: 'Diplôme',
  certification: 'Certification',
  training: 'Formation',
}

let cachedFontsPromise = null

function resolveSiteOrigin(req) {
  const configured = typeof process !== 'undefined' ? process.env?.SITE_URL?.trim() : ''
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '')
  }
  try {
    const rawProto = (req.headers.get('x-forwarded-proto') || 'https').split(',')[0].trim()
    const proto = rawProto === 'http' ? 'http' : 'https'
    const rawHost = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '')
      .split(',')[0]
      .trim()
    if (rawHost && /^[a-z0-9.-]+(?::\d+)?$/i.test(rawHost)) {
      return `${proto}://${rawHost}`
    }
  } catch {
    // Repli sur l'origine par défaut
  }
  return DEFAULT_SITE_ORIGIN
}

function stripMarkdownLinks(text) {
  return String(text || '')
    .replace(/\[([^\]]+)\]\(((?:\([^)\s]*\)|[^)\s])+)\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer)
  const chunkSize = 0x8000
  let binary = ''
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize)
    binary += String.fromCharCode.apply(null, chunk)
  }
  return btoa(binary)
}

function sanitizeRemoteUrl(rawUrl, siteOrigin) {
  if (!rawUrl || typeof rawUrl !== 'string') return null
  const clean = rawUrl.trim()
  if (!clean) return null
  if (clean.startsWith('/') && !clean.startsWith('//')) {
    return `${siteOrigin}${clean}`
  }
  try {
    const parsed = new URL(clean)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString()
    }
  } catch {
    return null
  }
  return null
}

async function fetchSafeImageDataUrl(rawUrl, siteOrigin) {
  const safeUrl = sanitizeRemoteUrl(rawUrl, siteOrigin)
  if (!safeUrl) return null

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), IMAGE_FETCH_TIMEOUT_MS)

  try {
    const response = await fetch(safeUrl, {
      signal: controller.signal,
      headers: { Accept: 'image/png,image/jpeg,image/webp,image/gif,*/*;q=0.5' },
    })
    if (!response.ok) return null

    const rawMime = response.headers.get('content-type') || ''
    if (!isOgCompatibleMime(rawMime)) return null

    const contentLength = Number(response.headers.get('content-length') || 0)
    if (contentLength > MAX_IMAGE_BYTES) return null

    const buffer = await response.arrayBuffer()
    if (!buffer || buffer.byteLength === 0 || buffer.byteLength > MAX_IMAGE_BYTES) {
      return null
    }

    const cleanMime = rawMime.split(';')[0].trim().toLowerCase()
    const base64 = arrayBufferToBase64(buffer)
    return `data:${cleanMime};base64,${base64}`
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}

async function fetchGoogleFontWeight(familyQuery, weight) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), FONT_FETCH_TIMEOUT_MS)
  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(familyQuery)}:wght@${weight}&display=swap`
    const cssRes = await fetch(cssUrl, {
      signal: controller.signal,
      // User-Agent Safari 5.0.5 pour recevoir un fichier TTF/OTF compatible Satori
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1',
      },
    })
    if (!cssRes.ok) return null
    const css = await cssRes.text()
    const match = css.match(/src:\s*url\(([^)]+)\)/i)
    if (!match?.[1]) return null

    const fontRes = await fetch(match[1].replace(/["']/g, ''), { signal: controller.signal })
    if (!fontRes.ok) return null
    return await fontRes.arrayBuffer()
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}

function getEditorialFonts() {
  if (!cachedFontsPromise) {
    cachedFontsPromise = Promise.all([
      fetchGoogleFontWeight('Bricolage Grotesque', 400),
      fetchGoogleFontWeight('Bricolage Grotesque', 700),
    ])
      .then(([regular, bold]) => {
        const loaded = []
        if (regular) {
          loaded.push({ name: 'Bricolage Grotesque', data: regular, weight: 400, style: 'normal' })
        }
        if (bold) {
          loaded.push({ name: 'Bricolage Grotesque', data: bold, weight: 700, style: 'normal' })
        }
        return loaded
      })
      .catch(() => [])
  }
  return cachedFontsPromise
}

async function querySupabase(supabaseUrl, supabaseKey, path) {
  if (!supabaseUrl || !supabaseKey) return null
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 3000)
  try {
    const response = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/rest/v1/${path}`, {
      signal: controller.signal,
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
  } finally {
    clearTimeout(timeout)
  }
}

function parseEventDateParts(isoDate) {
  if (!isoDate) return null
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return null
  const months = ['JAN', 'FÉV', 'MAR', 'AVR', 'MAI', 'JUIN', 'JUIL', 'AOÛ', 'SEP', 'OCT', 'NOV', 'DÉC']
  return {
    day: String(date.getUTCDate()).padStart(2, '0'),
    month: months[date.getUTCMonth()] || 'ATELIER',
    year: String(date.getUTCFullYear()),
    fullLabel: date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }),
  }
}

function resolveSiteHost(siteOrigin) {
  try {
    return new URL(siteOrigin).host
  } catch {
    return 'portfolio-vs28.vercel.app'
  }
}

async function buildCardData({ type, id, siteOrigin, supabaseUrl, supabaseKey }) {
  const siteHost = resolveSiteHost(siteOrigin)
  const profileRows = await querySupabase(
    supabaseUrl,
    supabaseKey,
    'profile?select=name,alias,role,short_bio,location,availability_status,status_label,avatar_url,banner_url&order=created_at.desc&limit=1'
  )
  const profile = profileRows?.[0]
  const authorName = profile
    ? `${profile.name || 'Yao Jean Angoa'} · ${profile.alias || 'Angy'}`
    : 'Yao Jean Angoa · Angy'

  if (type === 'project' && SLUG_RE.test(id)) {
    const rows = await querySupabase(
      supabaseUrl,
      supabaseKey,
      `projects?select=slug,title,tagline,category,status,summary,description,cover_image_url,images,is_featured,project_skills(skills(name))&slug=eq.${encodeURIComponent(id)}&limit=1`
    )
    const project = rows?.[0]
    if (project) {
      const coverUrl =
        project.cover_image_url || (Array.isArray(project.images) && project.images[0]) || null
      const imageDataUrl = await fetchSafeImageDataUrl(coverUrl, siteOrigin)
      const tags = Array.isArray(project.project_skills)
        ? project.project_skills.map((ps) => ps?.skills?.name).filter(Boolean)
        : []
      const statusLabel = project.status === 'in_progress' ? 'En cours' : 'Déployé'
      return {
        kind: 'project',
        authorName,
        siteHost,
        badge: project.category || 'Projet Web',
        secondaryBadge: project.is_featured ? `À la une · ${statusLabel}` : statusLabel,
        title: project.title,
        description: stripMarkdownLinks(
          project.summary || project.tagline || project.description || ''
        ),
        tags,
        imageDataUrl,
        previewHost: `${siteHost}/projets`,
      }
    }
  }

  if (type === 'announcement' && UUID_RE.test(id)) {
    const rows = await querySupabase(
      supabaseUrl,
      supabaseKey,
      `announcements?select=id,title,kind,content,cover_image_url,event_date&id=eq.${encodeURIComponent(id)}&is_published=eq.true&limit=1`
    )
    const ann = rows?.[0]
    if (ann) {
      const imageDataUrl = await fetchSafeImageDataUrl(ann.cover_image_url, siteOrigin)
      const eventParts = parseEventDateParts(ann.event_date)
      return {
        kind: 'announcement',
        authorName,
        siteHost,
        badge: ANNOUNCEMENT_KIND_LABELS[ann.kind] || 'Actualité',
        dateLabel: eventParts?.fullLabel || '',
        eventDay: eventParts?.day,
        eventMonth: eventParts?.month,
        eventYear: eventParts?.year,
        title: ann.title,
        description: stripMarkdownLinks(ann.content || ''),
        imageDataUrl,
      }
    }
  }

  if (type === 'poll' && UUID_RE.test(id)) {
    const [pollRows, optionRows] = await Promise.all([
      querySupabase(
        supabaseUrl,
        supabaseKey,
        `polls?select=id,question,description,is_active&id=eq.${encodeURIComponent(id)}&limit=1`
      ),
      querySupabase(
        supabaseUrl,
        supabaseKey,
        `poll_options?select=label,display_order&poll_id=eq.${encodeURIComponent(id)}&order=display_order.asc`
      ),
    ])
    const poll = pollRows?.[0]
    if (poll) {
      const options = Array.isArray(optionRows)
        ? optionRows.map((o) => o?.label).filter(Boolean)
        : []
      return {
        kind: 'poll',
        authorName,
        siteHost,
        badge: poll.is_active ? 'Sondage en direct' : 'Sondage clôturé',
        secondaryBadge: `${options.length || 2} propositions`,
        title: poll.question,
        description: stripMarkdownLinks(
          poll.description || 'Votez en un clic et consultez les résultats de la communauté.'
        ),
        options,
      }
    }
  }

  if (type === 'credentials') {
    let rows = null
    try {
      rows = await querySupabase(
        supabaseUrl,
        supabaseKey,
        'credentials?select=id,kind,title,issuer,issue_date,is_featured&order=is_featured.desc,display_order.asc,issue_date.desc&limit=12'
      )
    } catch {
      rows = null
    }
    const list = Array.isArray(rows) ? rows : []
    const items = list.slice(0, 3).map((cred) => ({
      title: cred.title,
      issuer: cred.issuer,
      kindLabel: CREDENTIAL_KIND_LABELS[cred.kind] || 'Vérifié',
    }))
    return {
      kind: 'credentials',
      authorName,
      siteHost,
      badge: 'Diplômes & Certifications',
      secondaryBadge: list.length > 0 ? `${list.length} justificatifs vérifiés` : 'Parcours vérifié',
      title: 'Diplômes, Certifications & Formations continues',
      description:
        'Parcours académique et attestations techniques délivrées par des organismes reconnus.',
      items,
    }
  }

  // Par défaut : Carte profil / page d'accueil
  const [skillRows, avatarDataUrl] = await Promise.all([
    querySupabase(
      supabaseUrl,
      supabaseKey,
      'skills?select=name&is_featured=eq.true&order=display_order.asc&limit=4'
    ),
    fetchSafeImageDataUrl(profile?.avatar_url, siteOrigin),
  ])

  const tags = Array.isArray(skillRows)
    ? skillRows.map((s) => s?.name).filter(Boolean)
    : ['React', 'TypeScript', 'Node.js', 'PostgreSQL']

  const availabilityBadge =
    profile?.status_label ||
    (profile?.availability_status === 'unavailable'
      ? 'Indisponible'
      : profile?.availability_status === 'employed'
        ? 'En poste'
        : 'Disponible · Freelance & CDI')

  return {
    kind: 'profile',
    authorName,
    siteHost,
    badge: truncateOgText(availabilityBadge, 34),
    secondaryBadge: profile?.location ? truncateOgText(profile.location, 28) : 'Remote · Web',
    title: profile
      ? `${profile.name || 'Yao Jean Angoa'} (${profile.alias || 'Angy'})`
      : 'Yao Jean Angoa (Angy)',
    subtitle: profile?.role || 'Développeur Full-Stack Web',
    description: stripMarkdownLinks(
      profile?.short_bio ||
        'Conception d’applications web réactives, architectures TypeScript robustes et interfaces éditoriales soignées.'
    ),
    location: profile?.location || 'Abidjan · Full-Stack Web',
    tags: tags.length > 0 ? tags : ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
    avatarDataUrl,
  }
}

export default async function handler(req) {
  try {
    const siteOrigin = resolveSiteOrigin(req)
    const url = new URL(req.url)
    const type = String(url.searchParams.get('type') || 'profile').trim()
    const id = String(url.searchParams.get('id') || '').trim()
    const theme = url.searchParams.get('theme') === 'light' ? 'light' : 'dark'

    const supabaseUrl =
      (typeof process !== 'undefined' && (process.env?.VITE_SUPABASE_URL || process.env?.SUPABASE_URL)) ||
      DEFAULT_SUPABASE_URL
    const supabaseKey =
      (typeof process !== 'undefined' &&
        (process.env?.VITE_SUPABASE_PUBLISHABLE_KEY ||
          process.env?.VITE_SUPABASE_ANON_KEY ||
          process.env?.SUPABASE_ANON_KEY)) ||
      DEFAULT_SUPABASE_KEY

    const [cardData, fonts] = await Promise.all([
      buildCardData({ type, id, siteOrigin, supabaseUrl, supabaseKey }),
      getEditorialFonts(),
    ])

    const tree = buildOgCardTree(cardData, theme)

    return new ImageResponse(tree, {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      fonts: fonts.length > 0 ? fonts : undefined,
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    })
  } catch {
    const fallbackTree = buildOgCardTree(
      {
        kind: 'profile',
        title: 'Yao Jean Angoa (Angy)',
        subtitle: 'Développeur Full-Stack Web',
        description:
          'Conception d’applications web réactives, robustes et centrées utilisateur.',
        tags: ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
      },
      'dark'
    )
    return new ImageResponse(fallbackTree, {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      headers: {
        'Cache-Control': 'public, s-maxage=300',
      },
    })
  }
}
