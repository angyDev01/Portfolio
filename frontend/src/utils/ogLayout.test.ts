import { describe, it, expect } from 'vitest'
import {
  OG_WIDTH,
  OG_HEIGHT,
  OG_PALETTES,
  OG_THEME_COLORS,
  buildOgCardTree,
  isOgCompatibleMime,
  truncateOgText,
  type OgCardInput,
  type OgVNode,
} from '../../api/_ogLayout.js'

function isVNode(value: unknown): value is OgVNode {
  return typeof value === 'object' && value !== null && 'type' in value && 'props' in value
}

/**
 * Satori exige `display: 'flex'` sur tout conteneur contenant plusieurs enfants.
 */
function assertSatoriFlexStrict(node: OgVNode, path = 'root'): void {
  const children = node.props?.children
  if (Array.isArray(children) && children.length > 1 && node.type === 'div') {
    expect(node.props?.style?.display, `${path} doit déclarer display: flex`).toBe('flex')
  }

  if (Array.isArray(children)) {
    children.forEach((child, idx) => {
      if (isVNode(child)) {
        assertSatoriFlexStrict(child, `${path}>${child.type}[${idx}]`)
      }
    })
  } else if (isVNode(children)) {
    assertSatoriFlexStrict(children, `${path}>${children.type}`)
  }
}

describe('_ogLayout (1200x630 Satori OG Engine)', () => {
  it('expose les dimensions standards 1200x630 et la palette par type', () => {
    expect(OG_WIDTH).toBe(1200)
    expect(OG_HEIGHT).toBe(630)
    expect(OG_THEME_COLORS.project).toBe('#8F9BFF')
    expect(OG_THEME_COLORS.announcement).toBe('#F2C445')
    expect(OG_THEME_COLORS.poll).toBe('#34D399')
  })

  it('filtre les types MIME incompatibles avec Satori (AVIF, SVG, HTML)', () => {
    expect(isOgCompatibleMime('image/png')).toBe(true)
    expect(isOgCompatibleMime('IMAGE/JPEG; charset=utf-8')).toBe(true)
    expect(isOgCompatibleMime('image/webp')).toBe(true)
    expect(isOgCompatibleMime('image/gif')).toBe(true)

    expect(isOgCompatibleMime('image/avif')).toBe(false)
    expect(isOgCompatibleMime('image/svg+xml')).toBe(false)
    expect(isOgCompatibleMime('text/html')).toBe(false)
    expect(isOgCompatibleMime('')).toBe(false)
    expect(isOgCompatibleMime(null)).toBe(false)
  })

  it('tronque proprement les textes longs et normalise les espaces', () => {
    expect(truncateOgText('  Bonjour   le   monde  ', 40)).toBe('Bonjour le monde')
    const trimmed = truncateOgText(
      'Architecture TypeScript complète avec React, Supabase et Edge Functions Vercel',
      36
    )
    expect(trimmed.endsWith('…')).toBe(true)
    expect(trimmed.length).toBeLessThanOrEqual(36)
  })

  it('génère des arbres VDOM conformes Satori Flex pour les 5 types et 2 thèmes', () => {
    const cases: OgCardInput[] = [
      {
        kind: 'profile',
        title: 'Yao Jean Angoa (Angy)',
        subtitle: 'Développeur Full-Stack Web',
        description: 'Applications réactives & architecture web.',
        tags: ['React', 'TypeScript', 'Node.js'],
        avatarDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
      },
      {
        kind: 'profile',
        title: 'Sans photo',
      },
      {
        kind: 'project',
        title: 'OmniPulse Analytics',
        badge: 'Full-Stack',
        secondaryBadge: 'À la une',
        description: 'Tableau de bord temps réel.',
        tags: ['React', 'Postgres'],
        imageDataUrl: 'data:image/jpeg;base64,/9j/4AAQ',
      },
      {
        kind: 'project',
        title: 'API Sans Capture',
      },
      {
        kind: 'announcement',
        title: 'Conférence Architecture Web',
        badge: 'Événement',
        dateLabel: '14 décembre 2026',
        eventDay: '14',
        eventMonth: 'DÉC',
        eventYear: '2026',
        description: 'Présentation de retours d’expérience.',
      },
      {
        kind: 'poll',
        title: 'Prochain article technique ?',
        badge: 'Sondage en direct',
        options: ['RLS PostgreSQL', 'Satori Edge OG', 'React 19'],
      },
      {
        kind: 'credentials',
        title: 'Diplômes & Certifications',
        badge: '4 justificatifs',
        items: [
          { title: 'Licence Informatique', issuer: 'Université', kindLabel: 'Diplôme' },
          { title: 'AWS Cloud', issuer: 'Amazon', kindLabel: 'Certifié' },
        ],
      },
    ]

    for (const theme of ['dark', 'light'] as const) {
      for (const input of cases) {
        const tree = buildOgCardTree(input, theme)
        expect(tree.type).toBe('div')
        expect(tree.props.style?.width).toBe('1200px')
        expect(tree.props.style?.height).toBe('630px')
        expect(tree.props.style?.backgroundColor).toBe(OG_PALETTES[theme].paper)
        assertSatoriFlexStrict(tree, `${theme}:${input.kind}`)
      }
    }
  })
})
