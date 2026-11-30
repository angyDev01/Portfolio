export const OG_WIDTH = 1200
export const OG_HEIGHT = 630

export const OG_PALETTES = {
  dark: {
    paper: '#0E1615',
    paperAlt: '#111B1A',
    surface: '#16201F',
    surfaceSoft: '#1D2927',
    ink: '#E3E9E6',
    muted: '#9AA8A2',
    line: 'rgba(227, 233, 230, 0.14)',
    lineStrong: 'rgba(227, 233, 230, 0.24)',
    indigo: '#8F9BFF',
    indigoInk: '#0E1615',
    indigoSoft: 'rgba(143, 155, 255, 0.16)',
    mango: '#F2C445',
    mangoInk: '#0E1615',
    mangoSoft: 'rgba(242, 196, 69, 0.16)',
    emerald: '#34D399',
    emeraldInk: '#0E1615',
    emeraldSoft: 'rgba(52, 211, 153, 0.16)',
    dotRed: '#F87171',
    dotYellow: '#FBBF24',
    dotGreen: '#34D399',
  },
  light: {
    paper: '#F4F3EF',
    paperAlt: '#EAE8E1',
    surface: '#FFFFFF',
    surfaceSoft: '#F0EFEA',
    ink: '#131C1B',
    muted: '#55635E',
    line: 'rgba(19, 28, 27, 0.12)',
    lineStrong: 'rgba(19, 28, 27, 0.24)',
    indigo: '#4F5BD5',
    indigoInk: '#FFFFFF',
    indigoSoft: 'rgba(79, 91, 213, 0.12)',
    mango: '#B7791F',
    mangoInk: '#FFFFFF',
    mangoSoft: 'rgba(242, 196, 69, 0.24)',
    emerald: '#059669',
    emeraldInk: '#FFFFFF',
    emeraldSoft: 'rgba(5, 150, 105, 0.13)',
    dotRed: '#EF4444',
    dotYellow: '#F59E0B',
    dotGreen: '#10B981',
  },
}

export const OG_THEME_COLORS = {
  profile: '#8F9BFF',
  project: '#8F9BFF',
  announcement: '#F2C445',
  poll: '#34D399',
  credentials: '#8F9BFF',
}

const SUPPORTED_OG_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/gif',
  'image/webp',
])

/**
 * Helper Satori sans JSX : construit un noeud VDOM compatible @vercel/og.
 */
export function h(type, props, ...children) {
  const flatChildren = []
  for (const child of children) {
    if (Array.isArray(child)) {
      for (const nested of child) {
        if (nested !== null && nested !== undefined && nested !== false) {
          flatChildren.push(nested)
        }
      }
    } else if (child !== null && child !== undefined && child !== false) {
      flatChildren.push(child)
    }
  }

  const normalizedProps = { ...(props || {}) }
  if (flatChildren.length === 1) {
    normalizedProps.children = flatChildren[0]
  } else if (flatChildren.length > 1) {
    normalizedProps.children = flatChildren
  }

  return {
    type,
    props: normalizedProps,
  }
}

export function isOgCompatibleMime(mimeType) {
  if (!mimeType || typeof mimeType !== 'string') return false
  const normalized = mimeType.split(';')[0].trim().toLowerCase()
  return SUPPORTED_OG_MIMES.has(normalized)
}

export function truncateOgText(text, maxLen = 140) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim()
  if (!clean) return ''
  if (clean.length <= maxLen) return clean
  const slice = clean.slice(0, Math.max(0, maxLen - 1))
  const lastSpace = slice.lastIndexOf(' ')
  const cut = lastSpace > maxLen * 0.55 ? slice.slice(0, lastSpace) : slice
  return `${cut.trimEnd()}…`
}

function getAccentTokens(palette, kind) {
  if (kind === 'announcement') {
    return {
      color: palette.mango,
      soft: palette.mangoSoft,
      onColor: palette.mangoInk,
    }
  }
  if (kind === 'poll') {
    return {
      color: palette.emerald,
      soft: palette.emeraldSoft,
      onColor: palette.emeraldInk,
    }
  }
  return {
    color: palette.indigo,
    soft: palette.indigoSoft,
    onColor: palette.indigoInk,
  }
}

function getSectionMeta(kind) {
  switch (kind) {
    case 'project':
      return { code: 'PROJET // RÉALISATION', cta: 'Explorer le projet' }
    case 'announcement':
      return { code: 'ACTUALITÉ // ATELIER', cta: 'Lire la publication' }
    case 'poll':
      return { code: 'SONDAGE // COMMUNAUTÉ', cta: 'Voter en ligne' }
    case 'credentials':
      return { code: 'PARCOURS // JUSTIFICATIFS', cta: 'Consulter le parcours' }
    case 'profile':
    default:
      return { code: 'PORTFOLIO // FULL-STACK', cta: 'Découvrir le portfolio' }
  }
}

function renderPill(text, bg, color, borderColor) {
  return h(
    'div',
    {
      style: {
        display: 'flex',
        alignItems: 'center',
        padding: '7px 14px',
        borderRadius: '999px',
        backgroundColor: bg,
        color,
        border: `1px solid ${borderColor}`,
        fontSize: '15px',
        fontWeight: 600,
        letterSpacing: '0.02em',
      },
    },
    text
  )
}

function renderBrowserFrame(palette, imageDataUrl, urlText, fallbackTitle, accent) {
  return h(
    'div',
    {
      style: {
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        borderRadius: '18px',
        overflow: 'hidden',
        backgroundColor: palette.surface,
        border: `1.5px solid ${palette.lineStrong}`,
        boxShadow: '0 24px 48px rgba(0, 0, 0, 0.28)',
      },
    },
    // Barre fenêtre navigateur
    h(
      'div',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          backgroundColor: palette.surfaceSoft,
          borderBottom: `1px solid ${palette.line}`,
        },
      },
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          },
        },
        h('div', { style: { display: 'flex', width: '10px', height: '10px', borderRadius: '999px', backgroundColor: palette.dotRed } }),
        h('div', { style: { display: 'flex', width: '10px', height: '10px', borderRadius: '999px', backgroundColor: palette.dotYellow } }),
        h('div', { style: { display: 'flex', width: '10px', height: '10px', borderRadius: '999px', backgroundColor: palette.dotGreen } })
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            padding: '4px 14px',
            borderRadius: '999px',
            backgroundColor: palette.paper,
            border: `1px solid ${palette.line}`,
            fontSize: '13px',
            color: palette.muted,
          },
        },
        truncateOgText(urlText || 'portfolio-vs28.vercel.app', 36)
      ),
      h('div', { style: { display: 'flex', width: '30px' } })
    ),
    // Zone média
    imageDataUrl
      ? h(
          'div',
          {
            style: {
              display: 'flex',
              flex: 1,
              width: '100%',
              backgroundColor: palette.paperAlt,
            },
          },
          h('img', {
            src: imageDataUrl,
            style: {
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            },
          })
        )
      : h(
          'div',
          {
            style: {
              display: 'flex',
              flex: 1,
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '28px',
              backgroundColor: palette.paperAlt,
              gap: '14px',
            },
          },
          h(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '68px',
                height: '68px',
                borderRadius: '18px',
                backgroundColor: accent.soft,
                border: `1.5px solid ${accent.color}`,
                color: accent.color,
                fontSize: '30px',
                fontWeight: 800,
              },
            },
            'A.'
          ),
          h(
            'div',
            {
              style: {
                display: 'flex',
                fontSize: '18px',
                fontWeight: 600,
                color: palette.ink,
                textAlign: 'center',
              },
            },
            truncateOgText(fallbackTitle, 44)
          ),
          h(
            'div',
            {
              style: {
                display: 'flex',
                fontSize: '13px',
                color: palette.muted,
              },
            },
            'Aperçu d’atelier Full-Stack'
          )
        )
  )
}

function renderProfileBody(card, palette, accent) {
  const tags = (card.tags || ['React', 'TypeScript', 'Node.js', 'PostgreSQL']).slice(0, 4)
  const avatar = card.avatarDataUrl || card.imageDataUrl

  return h(
    'div',
    {
      style: {
        display: 'flex',
        flex: 1,
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '44px',
      },
    },
    // Colonne gauche
    h(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          justifyContent: 'center',
          gap: '18px',
        },
      },
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' } },
        renderPill(card.badge || 'Disponible · Full-Stack', accent.soft, accent.color, accent.color),
        card.secondaryBadge
          ? renderPill(card.secondaryBadge, palette.surfaceSoft, palette.muted, palette.line)
          : null
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            fontSize: '50px',
            fontWeight: 800,
            lineHeight: 1.06,
            letterSpacing: '-0.03em',
            color: palette.ink,
          },
        },
        truncateOgText(card.title || 'Yao Jean Angoa (Angy)', 48)
      ),
      card.subtitle
        ? h(
            'div',
            {
              style: {
                display: 'flex',
                fontSize: '23px',
                fontWeight: 600,
                color: accent.color,
              },
            },
            truncateOgText(card.subtitle, 60)
          )
        : null,
      h(
        'div',
        {
          style: {
            display: 'flex',
            fontSize: '20px',
            lineHeight: 1.45,
            color: palette.muted,
          },
        },
        truncateOgText(
          card.description ||
            'Conception d’applications web réactives, architectures TypeScript robustes et interfaces éditoriales soignées.',
          135
        )
      ),
      tags.length > 0
        ? h(
            'div',
            { style: { display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '4px' } },
            ...tags.map((tag) => renderPill(tag, palette.surface, palette.ink, palette.line))
          )
        : null
    ),
    // Colonne droite : Portrait atelier dans carte encadrée
    h(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: '320px',
          height: '360px',
          borderRadius: '24px',
          backgroundColor: palette.surface,
          border: `1.5px solid ${palette.lineStrong}`,
          padding: '28px',
          gap: '18px',
        },
      },
      avatar
        ? h(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '184px',
                height: '184px',
                borderRadius: '999px',
                padding: '6px',
                border: `2px solid ${accent.color}`,
                backgroundColor: palette.paper,
              },
            },
            h('img', {
              src: avatar,
              style: {
                width: '100%',
                height: '100%',
                borderRadius: '999px',
                objectFit: 'cover',
              },
            })
          )
        : h(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '150px',
                height: '150px',
                borderRadius: '999px',
                border: `2px solid ${accent.color}`,
                backgroundColor: accent.soft,
                color: accent.color,
                fontSize: '56px',
                fontWeight: 800,
              },
            },
            'A.'
          ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '4px',
          },
        },
        h(
          'div',
          { style: { display: 'flex', fontSize: '20px', fontWeight: 700, color: palette.ink } },
          'Yao Jean Angoa'
        ),
        h(
          'div',
          { style: { display: 'flex', fontSize: '14px', color: palette.muted } },
          truncateOgText(card.location || 'Full-Stack Web Studio', 34)
        )
      )
    )
  )
}

function renderProjectBody(card, palette, accent) {
  const tags = (card.tags || []).slice(0, 4)

  return h(
    'div',
    {
      style: {
        display: 'flex',
        flex: 1,
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '38px',
      },
    },
    h(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'column',
          width: '570px',
          justifyContent: 'center',
          gap: '18px',
        },
      },
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' } },
        renderPill(card.badge || 'Projet Web', accent.soft, accent.color, accent.color),
        card.secondaryBadge
          ? renderPill(card.secondaryBadge, palette.surfaceSoft, palette.muted, palette.line)
          : null
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            fontSize: '44px',
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: '-0.025em',
            color: palette.ink,
          },
        },
        truncateOgText(card.title || 'Étude de cas', 64)
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            fontSize: '20px',
            lineHeight: 1.45,
            color: palette.muted,
          },
        },
        truncateOgText(card.description || 'Architecture technique, choix d’interface et déploiement.', 135)
      ),
      tags.length > 0
        ? h(
            'div',
            { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' } },
            ...tags.map((tag) => renderPill(tag, palette.surface, palette.ink, palette.line))
          )
        : null
    ),
    h(
      'div',
      {
        style: {
          display: 'flex',
          flex: 1,
          height: '360px',
        },
      },
      renderBrowserFrame(
        palette,
        card.imageDataUrl,
        card.previewHost || 'portfolio-vs28.vercel.app/projets',
        card.title,
        accent
      )
    )
  )
}

function renderAnnouncementBody(card, palette, accent) {
  const hasImage = Boolean(card.imageDataUrl)

  return h(
    'div',
    {
      style: {
        display: 'flex',
        flex: 1,
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '38px',
      },
    },
    h(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          justifyContent: 'center',
          gap: '18px',
        },
      },
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' } },
        renderPill(card.badge || 'Actualité', accent.soft, accent.color, accent.color),
        card.dateLabel
          ? renderPill(card.dateLabel, palette.surfaceSoft, palette.ink, palette.line)
          : null
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            fontSize: '44px',
            fontWeight: 800,
            lineHeight: 1.1,
            letterSpacing: '-0.025em',
            color: palette.ink,
          },
        },
        truncateOgText(card.title || 'Publication d’atelier', 72)
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            fontSize: '21px',
            lineHeight: 1.48,
            color: palette.muted,
          },
        },
        truncateOgText(card.description || 'Nouvelle mise à jour publiée sur le portfolio.', 155)
      )
    ),
    hasImage
      ? h(
          'div',
          { style: { display: 'flex', width: '430px', height: '340px' } },
          renderBrowserFrame(
            palette,
            card.imageDataUrl,
            'portfolio-vs28.vercel.app/actualites',
            card.title,
            accent
          )
        )
      : h(
          'div',
          {
            style: {
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              width: '290px',
              height: '320px',
              borderRadius: '24px',
              backgroundColor: palette.surface,
              border: `1.5px solid ${palette.lineStrong}`,
              padding: '28px',
              gap: '12px',
            },
          },
          h(
            'div',
            {
              style: {
                display: 'flex',
                fontSize: '14px',
                fontWeight: 700,
                letterSpacing: '0.12em',
                color: accent.color,
              },
            },
            (card.eventMonth || 'ATELIER').toUpperCase()
          ),
          h(
            'div',
            {
              style: {
                display: 'flex',
                fontSize: '72px',
                fontWeight: 800,
                lineHeight: 1,
                color: palette.ink,
              },
            },
            card.eventDay || '01'
          ),
          h(
            'div',
            {
              style: {
                display: 'flex',
                fontSize: '18px',
                fontWeight: 600,
                color: palette.muted,
              },
            },
            card.eventYear || 'Angy Studio'
          ),
          renderPill(card.badge || 'Note technique', accent.soft, accent.color, accent.color)
        )
  )
}

function renderPollBody(card, palette, accent) {
  const options = (card.options || ['Option A', 'Option B', 'Option C']).slice(0, 4)
  const barWidths = ['76%', '54%', '38%', '24%']

  return h(
    'div',
    {
      style: {
        display: 'flex',
        flex: 1,
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '38px',
      },
    },
    h(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'column',
          width: '540px',
          justifyContent: 'center',
          gap: '18px',
        },
      },
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' } },
        renderPill(card.badge || 'Sondage en direct', accent.soft, accent.color, accent.color),
        card.secondaryBadge
          ? renderPill(card.secondaryBadge, palette.surfaceSoft, palette.muted, palette.line)
          : null
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            fontSize: '42px',
            fontWeight: 800,
            lineHeight: 1.1,
            letterSpacing: '-0.025em',
            color: palette.ink,
          },
        },
        truncateOgText(card.title || 'Votre avis compte', 74)
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            fontSize: '20px',
            lineHeight: 1.45,
            color: palette.muted,
          },
        },
        truncateOgText(
          card.description || 'Participez au sondage en cours et consultez les tendances en direct.',
          135
        )
      )
    ),
    h(
      'div',
      {
        style: {
          display: 'flex',
          flex: 1,
          flexDirection: 'column',
          justifyContent: 'center',
          gap: '14px',
          padding: '26px',
          borderRadius: '22px',
          backgroundColor: palette.surface,
          border: `1.5px solid ${palette.lineStrong}`,
        },
      },
      h(
        'div',
        {
          style: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '4px',
          },
        },
        h(
          'div',
          { style: { display: 'flex', fontSize: '14px', fontWeight: 700, color: palette.muted } },
          'PROPOSITIONS AU VOTE'
        ),
        h(
          'div',
          { style: { display: 'flex', fontSize: '14px', fontWeight: 700, color: accent.color } },
          `${options.length} choix`
        )
      ),
      ...options.map((label, idx) =>
        h(
          'div',
          {
            style: {
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              padding: '12px 16px',
              borderRadius: '14px',
              backgroundColor: palette.paperAlt,
              border: `1px solid ${idx === 0 ? accent.color : palette.line}`,
            },
          },
          h(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              },
            },
            h(
              'div',
              { style: { display: 'flex', fontSize: '17px', fontWeight: 600, color: palette.ink } },
              truncateOgText(label, 38)
            ),
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  width: '18px',
                  height: '18px',
                  borderRadius: '999px',
                  border: `2px solid ${idx === 0 ? accent.color : palette.lineStrong}`,
                  backgroundColor: idx === 0 ? accent.soft : 'transparent',
                },
              }
            )
          ),
          h(
            'div',
            {
              style: {
                display: 'flex',
                width: '100%',
                height: '6px',
                borderRadius: '999px',
                backgroundColor: palette.surfaceSoft,
              },
            },
            h('div', {
              style: {
                display: 'flex',
                width: barWidths[idx] || '30%',
                height: '6px',
                borderRadius: '999px',
                backgroundColor: idx === 0 ? accent.color : palette.muted,
              },
            })
          )
        )
      )
    )
  )
}

function renderCredentialsBody(card, palette, accent) {
  const entries = (card.items || []).slice(0, 3)

  return h(
    'div',
    {
      style: {
        display: 'flex',
        flex: 1,
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '38px',
      },
    },
    h(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'column',
          width: '530px',
          justifyContent: 'center',
          gap: '18px',
        },
      },
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' } },
        renderPill(card.badge || 'Diplômes & Certifications', accent.soft, accent.color, accent.color),
        card.secondaryBadge
          ? renderPill(card.secondaryBadge, palette.surfaceSoft, palette.muted, palette.line)
          : null
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            fontSize: '44px',
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: '-0.025em',
            color: palette.ink,
          },
        },
        truncateOgText(card.title || 'Parcours académique & certifications vérifiées', 64)
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            fontSize: '20px',
            lineHeight: 1.45,
            color: palette.muted,
          },
        },
        truncateOgText(
          card.description ||
            'Formation universitaire, certificats délivrés par des organismes reconnus et justificatifs consultables en ligne.',
          138
        )
      )
    ),
    h(
      'div',
      {
        style: {
          display: 'flex',
          flex: 1,
          flexDirection: 'column',
          justifyContent: 'center',
          gap: '12px',
          padding: '24px',
          borderRadius: '22px',
          backgroundColor: palette.surface,
          border: `1.5px solid ${palette.lineStrong}`,
        },
      },
      h(
        'div',
        { style: { display: 'flex', fontSize: '13px', fontWeight: 700, color: accent.color, letterSpacing: '0.08em' } },
        'JUSTIFICATIFS VÉRIFIÉS'
      ),
      ...(entries.length > 0
        ? entries.map((entry) =>
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '14px',
                  padding: '14px 16px',
                  borderRadius: '14px',
                  backgroundColor: palette.paperAlt,
                  border: `1px solid ${palette.line}`,
                },
              },
              h(
                'div',
                { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
                h(
                  'div',
                  { style: { display: 'flex', fontSize: '17px', fontWeight: 700, color: palette.ink } },
                  truncateOgText(entry.title, 36)
                ),
                h(
                  'div',
                  { style: { display: 'flex', fontSize: '14px', color: palette.muted } },
                  truncateOgText(entry.issuer, 34)
                )
              ),
              renderPill(entry.kindLabel || 'Vérifié', accent.soft, accent.color, accent.color)
            )
          )
        : [
            renderPill('Formation académique Full-Stack', palette.paperAlt, palette.ink, palette.line),
            renderPill('Certifications professionnelles Web & Cloud', palette.paperAlt, palette.ink, palette.line),
            renderPill('Attestations & justificatifs consultables', palette.paperAlt, palette.ink, palette.line),
          ])
    )
  )
}

/**
 * Génère l'arbre VDOM Satori complet (1200×630) pour @vercel/og.
 */
export function buildOgCardTree(card = {}, theme = 'dark') {
  const palette = OG_PALETTES[theme === 'light' ? 'light' : 'dark']
  const kind = ['project', 'announcement', 'poll', 'credentials', 'profile'].includes(card.kind)
    ? card.kind
    : 'profile'
  const accent = getAccentTokens(palette, kind)
  const meta = getSectionMeta(kind)

  let bodyNode
  if (kind === 'project') {
    bodyNode = renderProjectBody(card, palette, accent)
  } else if (kind === 'announcement') {
    bodyNode = renderAnnouncementBody(card, palette, accent)
  } else if (kind === 'poll') {
    bodyNode = renderPollBody(card, palette, accent)
  } else if (kind === 'credentials') {
    bodyNode = renderCredentialsBody(card, palette, accent)
  } else {
    bodyNode = renderProfileBody(card, palette, accent)
  }

  return h(
    'div',
    {
      style: {
        display: 'flex',
        flexDirection: 'column',
        width: `${OG_WIDTH}px`,
        height: `${OG_HEIGHT}px`,
        backgroundColor: palette.paper,
        color: palette.ink,
        padding: '40px 48px 34px 48px',
        justifyContent: 'space-between',
        fontFamily: 'Bricolage Grotesque, Inter, sans-serif',
      },
    },
    // Bande d'en-tête éditoriale
    h(
      'div',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: '18px',
          borderBottom: `1px solid ${palette.line}`,
        },
      },
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '14px' } },
        h(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              backgroundColor: accent.color,
              color: accent.onColor,
              fontSize: '20px',
              fontWeight: 800,
            },
          },
          'A.'
        ),
        h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: '2px' } },
          h(
            'div',
            { style: { display: 'flex', fontSize: '18px', fontWeight: 700, color: palette.ink } },
            card.authorName || 'Yao Jean Angoa · Angy'
          ),
          h(
            'div',
            { style: { display: 'flex', fontSize: '13px', color: palette.muted, letterSpacing: '0.06em' } },
            meta.code
          )
        )
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '7px 14px',
            borderRadius: '999px',
            backgroundColor: palette.surface,
            border: `1px solid ${palette.line}`,
            fontSize: '14px',
            fontWeight: 600,
            color: palette.muted,
          },
        },
        h('div', {
          style: {
            display: 'flex',
            width: '8px',
            height: '8px',
            borderRadius: '999px',
            backgroundColor: accent.color,
          },
        }),
        'Atelier Full-Stack'
      )
    ),
    // Corps central
    h(
      'div',
      {
        style: {
          display: 'flex',
          flex: 1,
          paddingTop: '24px',
          paddingBottom: '22px',
        },
      },
      bodyNode
    ),
    // Pied de carte signature
    h(
      'div',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: '16px',
          borderTop: `1px solid ${palette.line}`,
        },
      },
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '10px', fontSize: '16px', color: palette.muted } },
        h('div', {
          style: {
            display: 'flex',
            width: '8px',
            height: '8px',
            borderRadius: '999px',
            backgroundColor: accent.color,
          },
        }),
        card.siteHost || 'portfolio-vs28.vercel.app'
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            padding: '7px 16px',
            borderRadius: '999px',
            backgroundColor: accent.soft,
            border: `1px solid ${accent.color}`,
            color: accent.color,
            fontSize: '15px',
            fontWeight: 700,
          },
        },
        `→ ${meta.cta}`
      )
    )
  )
}
