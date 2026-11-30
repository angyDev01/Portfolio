import { describe, expect, it } from 'vitest'
import {
  buildNotificationFeed,
  formatRelativeNotificationDate,
  isNotificationUnread,
} from './notificationFeed'
import type { AnnouncementListItem, DbProject } from '../types/database'

const makeProject = (overrides: Partial<DbProject> = {}): DbProject => ({
  id: 'p1',
  slug: 'mon-projet',
  title: 'Mon Projet',
  tagline: 'Accroche [site](https://example.com)',
  category: 'Full-Stack',
  status: 'completed',
  summary: 'Résumé',
  description: 'Description',
  cover_image_url: null,
  images: [],
  demo_url: null,
  repo_url: null,
  is_featured: false,
  display_order: 0,
  skills: [],
  created_at: '2026-11-29T10:00:00.000Z',
  updated_at: '2026-11-29T10:00:00.000Z',
  ...overrides,
})

const makeAnnouncement = (overrides: Partial<AnnouncementListItem> = {}): AnnouncementListItem => ({
  id: 'a1',
  title: 'Nouvelle annonce',
  kind: 'news',
  content: 'Texte avec [un lien](https://example.com) important.',
  cover_image_url: null,
  event_date: null,
  action_url: null,
  action_label: null,
  allow_comments: true,
  comments_moderated: false,
  is_pinned: false,
  is_published: true,
  created_at: '2026-11-30T12:00:00.000Z',
  updated_at: '2026-11-30T12:00:00.000Z',
  comments_count: 0,
  ...overrides,
})

describe('notificationFeed', () => {
  it('fusionne et trie projets et annonces du plus récent au plus ancien en nettoyant les liens markdown', () => {
    const feed = buildNotificationFeed([makeProject()], [makeAnnouncement()], 10)
    expect(feed).toHaveLength(2)
    expect(feed[0]?.id).toBe('announcement:a1')
    expect(feed[0]?.url).toBe('/actualites?annonce=a1')
    expect(feed[0]?.summary).toBe('Texte avec un lien important.')
    expect(feed[1]?.id).toBe('project:p1')
    expect(feed[1]?.url).toBe('/projets?projet=mon-projet')
    expect(feed[1]?.summary).toBe('Accroche site')
  })

  it('évalue correctement le statut non lu selon readIds et readBefore', () => {
    const [item] = buildNotificationFeed([], [makeAnnouncement()])
    expect(item).toBeDefined()
    if (!item) return

    expect(isNotificationUnread(item, { readIds: [], readBefore: 0 })).toBe(true)
    expect(isNotificationUnread(item, { readIds: [item.id], readBefore: 0 })).toBe(false)
    expect(isNotificationUnread(item, { readIds: [], readBefore: item.timestamp })).toBe(false)
    expect(isNotificationUnread(item, { readIds: [], readBefore: item.timestamp - 1000 })).toBe(true)
  })

  it('formate les dates relatives en français', () => {
    const now = Date.parse('2026-11-30T14:00:00.000Z')
    expect(formatRelativeNotificationDate('2026-11-30T13:59:40.000Z', now)).toBe('À l’instant')
    expect(formatRelativeNotificationDate('2026-11-30T13:45:00.000Z', now)).toBe('Il y a 15 min')
    expect(formatRelativeNotificationDate('2026-11-30T11:00:00.000Z', now)).toBe('Il y a 3 h')
    expect(formatRelativeNotificationDate('2026-11-29T12:00:00.000Z', now)).toBe('Hier')
  })
})
