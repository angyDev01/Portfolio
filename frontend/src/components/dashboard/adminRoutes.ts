import type { IconName } from '../Icon'

export type AdminTab =
  | 'analytics'
  | 'projects'
  | 'skills'
  | 'credentials'
  | 'community'
  | 'profile'

export type AdminSectionGroup = 'pilotage' | 'contenu' | 'compte'

export interface AdminSectionMeta {
  id: AdminTab
  path: string
  label: string
  shortLabel: string
  description: string
  icon: IconName
  group: AdminSectionGroup
}

export const ADMIN_GROUP_LABELS: Record<AdminSectionGroup, string> = {
  pilotage: 'Pilotage',
  contenu: 'Contenu',
  compte: 'Compte',
}

const DEFAULT_ADMIN_SECTION: AdminSectionMeta = {
  id: 'analytics',
  path: '/admin',
  label: "Vue d'ensemble",
  shortLabel: 'Aperçu',
  description: 'Audience, messages récents et état global du portfolio.',
  icon: 'analytics',
  group: 'pilotage',
}

export const ADMIN_SECTIONS: readonly AdminSectionMeta[] = [
  DEFAULT_ADMIN_SECTION,
  {
    id: 'projects',
    path: '/admin/projets',
    label: 'Projets',
    shortLabel: 'Projets',
    description: 'Réalisations, captures 16:9, dépôts et démonstrations.',
    icon: 'projects',
    group: 'contenu',
  },
  {
    id: 'skills',
    path: '/admin/competences',
    label: 'Compétences',
    shortLabel: 'Compétences',
    description: 'Stack technique et technologies mises en avant.',
    icon: 'skills',
    group: 'contenu',
  },
  {
    id: 'credentials',
    path: '/admin/parcours',
    label: 'Parcours',
    shortLabel: 'Parcours',
    description: 'Diplômes, certifications professionnelles et formations.',
    icon: 'graduationCap',
    group: 'contenu',
  },
  {
    id: 'community',
    path: '/admin/communaute',
    label: 'Communauté',
    shortLabel: 'Communauté',
    description: 'Annonces, modération des commentaires et sondages.',
    icon: 'megaphone',
    group: 'contenu',
  },
  {
    id: 'profile',
    path: '/admin/profil',
    label: 'Profil & Statut',
    shortLabel: 'Profil',
    description: 'Identité publique, disponibilité, médias et coordonnées.',
    icon: 'user',
    group: 'compte',
  },
] as const

const PATH_TO_TAB: Record<string, AdminTab> = {
  '/admin': 'analytics',
  '/admin/projets': 'projects',
  '/admin/competences': 'skills',
  '/admin/parcours': 'credentials',
  '/admin/communaute': 'community',
  '/admin/profil': 'profile',
}

/**
 * Normalise un chemin et retourne l'onglet admin correspondant (repli sur `analytics`).
 */
export function resolveAdminTabFromPath(pathname: string): AdminTab {
  const clean = pathname.toLowerCase().replace(/\/+$/, '') || '/'
  return PATH_TO_TAB[clean] ?? 'analytics'
}

/**
 * Retourne l'URL canonique d'un onglet d'administration.
 */
export function getAdminTabPath(tab: AdminTab): string {
  const found = ADMIN_SECTIONS.find((s) => s.id === tab)
  return found ? found.path : '/admin'
}

/**
 * Retourne les métadonnées descriptives d'une section d'administration.
 */
export function getAdminSectionMeta(tab: AdminTab): AdminSectionMeta {
  return ADMIN_SECTIONS.find((s) => s.id === tab) ?? DEFAULT_ADMIN_SECTION
}
