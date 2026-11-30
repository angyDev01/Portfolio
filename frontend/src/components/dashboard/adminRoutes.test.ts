import { describe, it, expect } from 'vitest'
import {
  ADMIN_SECTIONS,
  getAdminSectionMeta,
  getAdminTabPath,
  resolveAdminTabFromPath,
} from './adminRoutes'

describe('adminRoutes helpers', () => {
  it('résout les URLs d’administration vers le bon onglet', () => {
    expect(resolveAdminTabFromPath('/admin')).toBe('analytics')
    expect(resolveAdminTabFromPath('/admin/')).toBe('analytics')
    expect(resolveAdminTabFromPath('/admin/projets')).toBe('projects')
    expect(resolveAdminTabFromPath('/admin/projets/')).toBe('projects')
    expect(resolveAdminTabFromPath('/admin/competences')).toBe('skills')
    expect(resolveAdminTabFromPath('/admin/parcours')).toBe('credentials')
    expect(resolveAdminTabFromPath('/admin/communaute')).toBe('community')
    expect(resolveAdminTabFromPath('/admin/profil')).toBe('profile')
    expect(resolveAdminTabFromPath('/ADMIN/PROJETS')).toBe('projects')
  })

  it('retombe sur "analytics" pour toute sous-route inconnue', () => {
    expect(resolveAdminTabFromPath('/admin/inconnu')).toBe('analytics')
    expect(resolveAdminTabFromPath('/dashboard')).toBe('analytics')
  })

  it('retourne des chemins et métadonnées uniques pour chaque onglet', () => {
    const paths = new Set(ADMIN_SECTIONS.map((s) => s.path))
    expect(paths.size).toBe(ADMIN_SECTIONS.length)

    for (const section of ADMIN_SECTIONS) {
      expect(getAdminTabPath(section.id)).toBe(section.path)
      expect(getAdminSectionMeta(section.id).label).toBe(section.label)
      expect(resolveAdminTabFromPath(section.path)).toBe(section.id)
    }
  })
})
