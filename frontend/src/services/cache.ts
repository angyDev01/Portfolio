import type { AnnouncementListItem, DbCredential, DbProfile, DbProject, DbSkill } from '../types/database'

/**
 * Cache mémoire en promesses :
 * - Déduplique les requêtes simultanées (évite le fetch en cascade au montage).
 * - Garantit une transition de page instantanée sans spinner intrusif.
 * - Réinitialisé de manière ciblée via `invalidateCache` lors d'une mutation admin.
 */
export interface PortfolioCacheStore {
  profile: Promise<DbProfile | null> | null
  projects: Promise<DbProject[]> | null
  skills: Promise<DbSkill[]> | null
  announcements: Promise<AnnouncementListItem[]> | null
  credentials: Promise<DbCredential[]> | null
}

export type CacheKey = keyof PortfolioCacheStore

/** Instance singleton du cache mémoire de session */
export const portfolioCache: PortfolioCacheStore = {
  profile: null,
  projects: null,
  skills: null,
  announcements: null,
  credentials: null,
}

/**
 * Invalide une clé spécifique du cache ou l'intégralité du store.
 * À appeler systématiquement après une création, mise à jour ou suppression.
 */
export function invalidateCache(key?: CacheKey): void {
  if (key) {
    portfolioCache[key] = null
  } else {
    portfolioCache.profile = null
    portfolioCache.projects = null
    portfolioCache.skills = null
    portfolioCache.announcements = null
    portfolioCache.credentials = null
  }
}
