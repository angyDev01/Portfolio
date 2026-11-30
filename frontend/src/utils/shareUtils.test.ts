import { describe, it, expect, afterEach } from 'vitest'
import {
  DEFAULT_PUBLIC_ORIGIN,
  PWA_ICON_PATH,
  resolveShareImage,
  buildShareUrl,
  buildOgImageUrl,
  buildWhatsAppText,
  buildPlatformShareText,
  buildWhatsAppChatUrl,
  buildLinkedInShareUrl,
  buildXShareUrl,
  buildFacebookShareUrl,
  buildTelegramShareUrl,
  buildShareFilename,
  truncateShareExcerpt,
  stripUrlHash,
  type ShareItem,
} from './shareUtils'

describe('shareUtils', () => {
  const originalWindow = globalThis.window

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: Window }).window
    } else {
      ;(globalThis as { window?: Window }).window = originalWindow
    }
  })

  it('sélectionne la photo liée à chaque élément ou retombe sur l’icône PWA', () => {
    const projectWithCover: ShareItem = {
      kind: 'project',
      slug: 'omnipulse',
      title: 'OmniPulse',
      imageUrl: 'https://cdn.example.com/project.png#pos=top',
    }
    expect(resolveShareImage(projectWithCover, 'https://cdn.example.com/avatar.png')).toEqual({
      url: 'https://cdn.example.com/project.png',
      isFallbackIcon: false,
    })

    const projectWithoutCover: ShareItem = {
      kind: 'project',
      slug: 'api-core',
      title: 'API Core',
      imageUrl: null,
    }
    expect(resolveShareImage(projectWithoutCover, 'https://cdn.example.com/avatar.png')).toEqual({
      url: PWA_ICON_PATH,
      isFallbackIcon: true,
    })

    const announcementWithoutCover: ShareItem = {
      kind: 'announcement',
      id: '11111111-1111-1111-1111-111111111111',
      title: 'Nouvelle annonce',
    }
    expect(
      resolveShareImage(announcementWithoutCover, 'https://cdn.example.com/avatar.png')
    ).toEqual({
      url: PWA_ICON_PATH,
      isFallbackIcon: true,
    })

    const announcementUnsafeUrl: ShareItem = {
      kind: 'announcement',
      id: '11111111-1111-1111-1111-111111111111',
      title: 'XSS test',
      imageUrl: 'javascript:alert(1)',
    }
    expect(resolveShareImage(announcementUnsafeUrl)).toEqual({
      url: PWA_ICON_PATH,
      isFallbackIcon: true,
    })

    const profileWithAvatar: ShareItem = {
      kind: 'profile',
      title: 'Yao Jean Angoa',
      avatarUrl: 'https://cdn.example.com/avatar.webp',
      bannerUrl: 'https://cdn.example.com/banner.webp#pos=bottom',
    }
    expect(resolveShareImage(profileWithAvatar)).toEqual({
      url: 'https://cdn.example.com/avatar.webp',
      isFallbackIcon: false,
    })

    const profileBannerOnly: ShareItem = {
      kind: 'profile',
      title: 'Yao Jean Angoa',
      bannerUrl: 'https://cdn.example.com/banner.webp#pos=top',
    }
    expect(resolveShareImage(profileBannerOnly)).toEqual({
      url: 'https://cdn.example.com/banner.webp',
      isFallbackIcon: false,
    })

    const pollWithProfileAvatar: ShareItem = {
      kind: 'poll',
      id: '22222222-2222-2222-2222-222222222222',
      title: 'Quel framework ?',
    }
    expect(
      resolveShareImage(pollWithProfileAvatar, 'https://cdn.example.com/avatar.webp')
    ).toEqual({
      url: 'https://cdn.example.com/avatar.webp',
      isFallbackIcon: false,
    })
    expect(resolveShareImage(pollWithProfileAvatar, null)).toEqual({
      url: PWA_ICON_PATH,
      isFallbackIcon: true,
    })
  })

  it('construit les URLs publiques même depuis localhost et formate le message WhatsApp', () => {
    expect(stripUrlHash('https://example.com/a.jpg?t=1#pos=top')).toBe(
      'https://example.com/a.jpg?t=1'
    )

    ;(globalThis as unknown as { window?: { location: { hostname: string; origin: string } } }).window = {
      location: { hostname: '127.0.0.1', origin: 'http://127.0.0.1:5173' },
    }
    expect(buildShareUrl({ kind: 'project', slug: 'mon-projet', title: 'Mon Projet' })).toBe(
      `${DEFAULT_PUBLIC_ORIGIN}/s/projet/mon-projet`
    )
    ;(globalThis as unknown as { window?: { location: { hostname: string; origin: string } } }).window = {
      location: { hostname: 'preview.portfolio-vs28.vercel.app', origin: 'https://preview.portfolio-vs28.vercel.app' },
    }
    expect(buildShareUrl({ kind: 'profile', title: 'Profil' })).toBe(
      'https://preview.portfolio-vs28.vercel.app/s/profil'
    )

    expect(
      buildShareUrl({ kind: 'project', slug: 'mon-projet', title: 'Mon Projet' }, 'https://portfolio-vs28.vercel.app/')
    ).toBe('https://portfolio-vs28.vercel.app/s/projet/mon-projet')

    expect(
      buildShareUrl(
        { kind: 'announcement', id: 'abc-123', title: 'Annonce' },
        'https://portfolio-vs28.vercel.app'
      )
    ).toBe('https://portfolio-vs28.vercel.app/s/actualite/abc-123')

    expect(
      buildShareUrl({ kind: 'poll', id: 'poll-1', title: 'Sondage' }, 'https://portfolio-vs28.vercel.app')
    ).toBe('https://portfolio-vs28.vercel.app/s/sondage/poll-1')

    expect(buildShareUrl({ kind: 'profile', title: 'Profil' }, 'https://portfolio-vs28.vercel.app')).toBe(
      'https://portfolio-vs28.vercel.app/s/profil'
    )

    const text = buildWhatsAppText(
      {
        kind: 'project',
        title: 'OmniPulse',
        badge: 'À la une',
        secondaryBadge: 'En cours',
        description: 'Une description concise du projet.',
      },
      'https://portfolio-vs28.vercel.app/s/projet/omnipulse'
    )
    expect(text).toContain('*OmniPulse* (À la une · En cours)')
    expect(text.endsWith('https://portfolio-vs28.vercel.app/s/projet/omnipulse')).toBe(true)

    expect(buildWhatsAppChatUrl('Salut test')).toBe(
      'https://api.whatsapp.com/send?text=Salut%20test'
    )

    expect(
      buildShareFilename({ kind: 'project', slug: 'Réseau Éclair', title: 'Réseau Éclair' }, 'status')
    ).toBe('reseau-eclair-whatsapp-statut.png')
    expect(
      buildShareFilename({ kind: 'profile', title: 'Yao Jean Angoa' }, 'card')
    ).toBe('yao-jean-angoa-carte.png')

    expect(
      truncateShareExcerpt('Consultez [Voir la démo](https://example.com) et [les projets](/projets).')
    ).toBe('Consultez Voir la démo et les projets.')

    const richWhatsApp = buildWhatsAppText(
      {
        kind: 'announcement',
        title: 'Mise à jour',
        description: 'Accès direct sur [Voir la démo](https://example.com).',
      },
      'https://portfolio-vs28.vercel.app/s/actualite/123'
    )
    expect(richWhatsApp).toContain('Accès direct sur Voir la démo.')
    expect(richWhatsApp).not.toContain('[Voir la démo]')
  })

  it('gère /s/parcours, /api/og, le format carré et les liens multi-plateformes', () => {
    const origin = 'https://portfolio-vs28.vercel.app'
    const credentialsItem: ShareItem = {
      kind: 'credentials',
      title: 'Diplômes & Certifications',
      badge: '4 justificatifs',
      description: 'Parcours académique et certifications délivrées par des organismes reconnus.',
    }

    expect(buildShareUrl(credentialsItem, origin)).toBe(`${origin}/s/parcours`)
    expect(buildOgImageUrl(credentialsItem, origin)).toBe(`${origin}/api/og?type=credentials`)
    expect(buildOgImageUrl(credentialsItem, origin, 'light')).toBe(
      `${origin}/api/og?type=credentials&theme=light`
    )

    expect(
      buildOgImageUrl({ kind: 'project', slug: 'omnipulse', title: 'OmniPulse' }, origin)
    ).toBe(`${origin}/api/og?type=project&id=omnipulse`)

    expect(
      buildOgImageUrl(
        { kind: 'announcement', id: 'abc-123', title: 'Sortie v2' },
        origin
      )
    ).toBe(`${origin}/api/og?type=announcement&id=abc-123`)

    expect(buildOgImageUrl({ kind: 'poll', id: 'poll-42', title: 'Sondage' }, origin)).toBe(
      `${origin}/api/og?type=poll&id=poll-42`
    )

    expect(buildOgImageUrl({ kind: 'profile', title: 'Angy' }, origin)).toBe(
      `${origin}/api/og?type=profile`
    )

    expect(buildOgImageUrl({ kind: 'profile', title: 'Angy' }, origin, 'dark', '2')).toBe(
      `${origin}/api/og?type=profile&v=2`
    )

    const shareUrl = buildShareUrl(credentialsItem, origin)
    const linkedinText = buildPlatformShareText(credentialsItem, 'linkedin', shareUrl)
    expect(linkedinText).toContain('Diplômes & Certifications')
    expect(linkedinText).toContain('#FullStack')
    expect(linkedinText).toContain(shareUrl)

    const xText = buildPlatformShareText(credentialsItem, 'x', shareUrl)
    expect(xText).toContain(shareUrl)
    expect(xText).toContain('[4 justificatifs]')

    const discordText = buildPlatformShareText(credentialsItem, 'discord', shareUrl)
    expect(discordText).toContain('**Diplômes & Certifications**')

    expect(buildLinkedInShareUrl(shareUrl)).toBe(
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`
    )
    expect(buildXShareUrl('Mon post', shareUrl)).toBe(
      `https://twitter.com/intent/tweet?text=Mon%20post&url=${encodeURIComponent(shareUrl)}`
    )
    expect(buildFacebookShareUrl(shareUrl)).toBe(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`
    )
    expect(buildTelegramShareUrl(shareUrl, 'Mon résumé')).toBe(
      `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=Mon%20r%C3%A9sum%C3%A9`
    )

    expect(buildShareFilename(credentialsItem, 'square')).toBe('diplomes-certifications-carre.png')
  })
})
