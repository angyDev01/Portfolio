import { supabase } from '../lib/supabase'
import type { DbCredential } from '../types/database'
import { portfolioCache, invalidateCache } from './cache'
import { isMissingSchemaError, formatSupabaseError } from './errors'

/**
 * Trie les diplômes et certifications :
 * 1. Les éléments mis en avant (`is_featured`) en premier
 * 2. Tri croissant par `display_order`
 * 3. Tri décroissant par `issue_date`
 */
export function sortCredentials(items: DbCredential[]): DbCredential[] {
  return [...items].sort((a, b) => {
    if (a.is_featured !== b.is_featured) {
      return a.is_featured ? -1 : 1
    }
    if (a.display_order !== b.display_order) {
      return a.display_order - b.display_order
    }
    return new Date(b.issue_date).getTime() - new Date(a.issue_date).getTime()
  })
}

/**
 * Détermine si une certification est expirée par rapport à la date du jour.
 */
export function isCredentialExpired(expiryDate?: string | null): boolean {
  if (!expiryDate) return false
  const expiry = new Date(expiryDate)
  if (Number.isNaN(expiry.getTime())) return false
  const now = new Date()
  return expiry.getTime() < now.getTime()
}

/**
 * Formate la période d'obtention / validité pour un affichage lisible en français.
 */
export function formatCredentialPeriod(issueDate: string, expiryDate?: string | null): string {
  const parseDate = (d: string) => {
    const [year, month] = d.split('-')
    if (!year) return ''
    const dateObj = new Date(Number(year), month ? Number(month) - 1 : 0)
    return dateObj.toLocaleDateString('fr-FR', {
      month: month ? 'short' : undefined,
      year: 'numeric',
    })
  }

  const issued = parseDate(issueDate)
  if (!expiryDate) {
    return `Délivré en ${issued}`
  }

  const expired = isCredentialExpired(expiryDate)
  const expires = parseDate(expiryDate)

  if (expired) {
    return `${issued} • Expiré en ${expires}`
  }
  return `${issued} • Valide jusqu'en ${expires}`
}

/**
 * Détecte si le document joint est un PDF ou une image.
 */
export function getDocumentType(url?: string | null): 'pdf' | 'image' | 'none' {
  if (!url) return 'none'
  const withoutQuery = url.split('?')[0] || ''
  const cleanUrl = (withoutQuery.split('#')[0] || '').toLowerCase()
  if (cleanUrl.endsWith('.pdf')) return 'pdf'
  if (
    cleanUrl.endsWith('.jpg') ||
    cleanUrl.endsWith('.jpeg') ||
    cleanUrl.endsWith('.png') ||
    cleanUrl.endsWith('.webp') ||
    cleanUrl.endsWith('.avif')
  ) {
    return 'image'
  }
  return 'none'
}

export const credentialService = {
  /**
   * Récupère la liste des diplômes et certifications.
   * En cas de table non encore migrée en base, renvoie un tableau vide
   * sans bloquer ni planter la page publique.
   */
  async getCredentials(): Promise<DbCredential[]> {
    if (portfolioCache.credentials) return portfolioCache.credentials

    portfolioCache.credentials = (async () => {
      try {
        const { data, error } = await supabase
          .from('credentials')
          .select('*')
          .order('display_order', { ascending: true })
          .order('issue_date', { ascending: false })

        if (error) {
          if (isMissingSchemaError(error)) {
            return []
          }
          console.error('Error fetching credentials:', error)
          return []
        }

        if (Array.isArray(data)) {
          return sortCredentials(data as DbCredential[])
        }
      } catch (err) {
        if (!isMissingSchemaError(err as { message?: string })) {
          console.error('Error fetching credentials:', err)
        }
      }

      return []
    })()

    return portfolioCache.credentials
  },

  /**
   * Crée un nouveau diplôme ou certification.
   */
  async createCredential(
    credential: Omit<DbCredential, 'id' | 'created_at' | 'updated_at'>
  ): Promise<{ ok: boolean; data?: DbCredential; error?: string }> {
    try {
      invalidateCache('credentials')
      const payload = {
        ...credential,
        skills: credential.skills || [],
        updated_at: new Date().toISOString(),
      }

      const { data, error } = await supabase
        .from('credentials')
        .insert([payload])
        .select()
        .single()

      if (error) {
        return { ok: false, error: formatSupabaseError(error, 'Impossible de créer ce document.') }
      }

      invalidateCache('credentials')
      return { ok: true, data: data as DbCredential }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erreur création diplôme'
      return { ok: false, error: msg }
    }
  },

  /**
   * Met à jour un diplôme ou une certification existante.
   */
  async updateCredential(
    id: string,
    updates: Partial<DbCredential>
  ): Promise<{ ok: boolean; data?: DbCredential; error?: string }> {
    try {
      invalidateCache('credentials')
      const payload = {
        ...updates,
        updated_at: new Date().toISOString(),
      }

      const { data, error } = await supabase
        .from('credentials')
        .update(payload)
        .eq('id', id)
        .select()
        .single()

      if (error) {
        return { ok: false, error: formatSupabaseError(error, 'Impossible de mettre à jour ce document.') }
      }

      invalidateCache('credentials')
      return { ok: true, data: data as DbCredential }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erreur modification diplôme'
      return { ok: false, error: msg }
    }
  },

  /**
   * Supprime un diplôme ou une certification.
   */
  async deleteCredential(id: string): Promise<{ ok: boolean; error?: string }> {
    try {
      invalidateCache('credentials')
      const { error } = await supabase.from('credentials').delete().eq('id', id)
      if (error) {
        return { ok: false, error: formatSupabaseError(error, 'Impossible de supprimer ce document.') }
      }
      invalidateCache('credentials')
      return { ok: true }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erreur suppression diplôme'
      return { ok: false, error: msg }
    }
  },
}
