import type { AnnouncementKind, AnnouncementListItem, DbProject } from '../types/database'
import { stripRichLinks } from './richText'

export interface NotificationFeedItem {
  id: string
  kind: 'project' | 'announcement'
  badge: string
  title: string
  summary: string
  url: string
  publishedAt: string
  timestamp: number
}

export interface NotificationReadState {
  readIds: string[]
  readBefore: number
}

const STORAGE_READ_IDS_KEY = 'angy_notif_read_ids'
const STORAGE_READ_BEFORE_KEY = 'angy_notif_read_before'
const MAX_STORED_READ_IDS = 120

const ANNOUNCEMENT_BADGES: Record<AnnouncementKind, string> = {
  project_wip: 'Projet en cours',
  event: 'Événement',
  news: 'Actualité',
}

function parseTimestamp(iso?: string | null): number {
  if (!iso) return 0
  const ms = Date.parse(iso)
  return Number.isNaN(ms) ? 0 : ms
}

function truncateText(text: string, maxLen = 115): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= maxLen) return clean
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`
}

export function buildNotificationFeed(
  projects: DbProject[],
  announcements: AnnouncementListItem[],
  limit = 10
): NotificationFeedItem[] {
  const projectItems: NotificationFeedItem[] = projects.map((project) => {
    const publishedAt = project.created_at || project.updated_at || new Date(0).toISOString()
    const rawSummary = project.tagline || project.summary || project.description || ''
    return {
      id: `project:${project.id}`,
      kind: 'project',
      badge: project.status === 'in_progress' ? 'Projet en cours' : 'Nouveau projet',
      title: project.title,
      summary: truncateText(stripRichLinks(rawSummary)),
      url: `/projets?projet=${encodeURIComponent(project.slug)}`,
      publishedAt,
      timestamp: parseTimestamp(publishedAt),
    }
  })

  const announcementItems: NotificationFeedItem[] = announcements
    .filter((ann) => ann.is_published !== false)
    .map((ann) => {
      const publishedAt = ann.created_at || ann.updated_at || new Date(0).toISOString()
      return {
        id: `announcement:${ann.id}`,
        kind: 'announcement',
        badge: ANNOUNCEMENT_BADGES[ann.kind] || 'Annonce',
        title: ann.title,
        summary: truncateText(stripRichLinks(ann.content || '')),
        url: `/actualites?annonce=${encodeURIComponent(ann.id)}`,
        publishedAt,
        timestamp: parseTimestamp(publishedAt),
      }
    })

  return [...projectItems, ...announcementItems]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, Math.max(1, limit))
}

export function formatRelativeNotificationDate(isoDate: string, nowMs = Date.now()): string {
  const ts = parseTimestamp(isoDate)
  if (ts <= 0) return ''

  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000))
  if (diffSec < 60) return 'À l’instant'

  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `Il y a ${diffMin} min`

  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return `Il y a ${diffHours} h`

  const diffDays = Math.floor(diffHours / 24)
  if (diffDays === 1) return 'Hier'
  if (diffDays < 7) return `Il y a ${diffDays} j`

  try {
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(new Date(ts))
  } catch {
    return ''
  }
}

export function loadNotificationReadState(): NotificationReadState {
  if (typeof window === 'undefined') return { readIds: [], readBefore: 0 }
  try {
    const rawIds = window.localStorage.getItem(STORAGE_READ_IDS_KEY)
    const parsedIds = rawIds ? (JSON.parse(rawIds) as unknown) : []
    const readIds = Array.isArray(parsedIds)
      ? parsedIds.filter((id): id is string => typeof id === 'string')
      : []
    const rawBefore = window.localStorage.getItem(STORAGE_READ_BEFORE_KEY)
    const readBefore = rawBefore ? Number(rawBefore) || 0 : 0
    return { readIds, readBefore }
  } catch {
    return { readIds: [], readBefore: 0 }
  }
}

export function saveNotificationReadState(state: NotificationReadState): void {
  if (typeof window === 'undefined') return
  try {
    const trimmedIds = state.readIds.slice(-MAX_STORED_READ_IDS)
    window.localStorage.setItem(STORAGE_READ_IDS_KEY, JSON.stringify(trimmedIds))
    window.localStorage.setItem(STORAGE_READ_BEFORE_KEY, String(state.readBefore))
  } catch {
    // Stockage local indisponible
  }
}

export function isNotificationUnread(
  item: NotificationFeedItem,
  state: NotificationReadState
): boolean {
  if (state.readIds.includes(item.id)) return false
  if (state.readBefore > 0 && item.timestamp <= state.readBefore) return false
  return true
}
