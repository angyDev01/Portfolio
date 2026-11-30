import { supabase } from '../lib/supabase'
import { invalidateCache } from './cache'
import { authService } from './authService'
import { analyticsService } from './analyticsService'
import { profileService } from './profileService'
import { projectService } from './projectService'
import { skillService } from './skillService'
import { contactService } from './contactService'
import { announcementService } from './announcementService'
import { pollService } from './pollService'
import { credentialService } from './credentialService'

export { supabase }

/**
 * Façade unifiée exposant l'ensemble des services Supabase du portfolio.
 * Permet aux composants d'importer un point d'accès unique (`portfolioService`)
 * tout en découplant la logique métier en sous-services modulaires.
 */
export const portfolioService = {
  ...authService,
  ...analyticsService,
  ...profileService,
  ...projectService,
  ...skillService,
  ...contactService,
  ...announcementService,
  ...pollService,
  ...credentialService,
  invalidateCache,

  /**
   * Précharge les données en tâche de fond (survol de lien, pré-chargement de route)
   * pour offrir une navigation instantanée sans état de chargement visible.
   */
  prefetch(
    target: 'profile' | 'projects' | 'skills' | 'announcements' | 'credentials' | 'all' = 'all'
  ): void {
    if (target === 'profile' || target === 'all') void profileService.getProfile()
    if (target === 'projects' || target === 'all') void projectService.getProjects()
    if (target === 'skills' || target === 'all') void skillService.getSkills()
    if (target === 'announcements' || target === 'all') void announcementService.getAnnouncements()
    if (target === 'credentials' || target === 'all') void credentialService.getCredentials()
  },
}
