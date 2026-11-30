import {
  PWA_ICON_PATH,
  resolveShareImage,
  stripUrlHash,
  type ShareItem,
} from './shareUtils'
import { stripRichLinks } from './richText'
import { isSafeUrl } from './urlSecurity'

export type ShareCardFormat = 'status' | 'card' | 'square'
export type ShareCardTheme = 'dark' | 'light'

interface CardPalette {
  paper: string
  paperAlt: string
  surface: string
  surfaceSoft: string
  ink: string
  muted: string
  line: string
  lineStrong: string
  indigo: string
  indigoFg: string
  mango: string
  mangoFg: string
  emerald: string
  emeraldFg: string
  dotRed: string
  dotYellow: string
  dotGreen: string
}

const PALETTES: Record<ShareCardTheme, CardPalette> = {
  dark: {
    paper: '#0E1615',
    paperAlt: '#111B1A',
    surface: '#16201F',
    surfaceSoft: '#1D2927',
    ink: '#E3E9E6',
    muted: '#93A39F',
    line: '#24302E',
    lineStrong: '#344542',
    indigo: '#8F9BFF',
    indigoFg: '#0E1615',
    mango: '#F2C445',
    mangoFg: '#16211F',
    emerald: '#34D399',
    emeraldFg: '#0E1615',
    dotRed: '#F87171',
    dotYellow: '#FBBF24',
    dotGreen: '#34D399',
  },
  light: {
    paper: '#F4F3EF',
    paperAlt: '#ECEAE3',
    surface: '#FFFFFF',
    surfaceSoft: '#EFECE4',
    ink: '#16211F',
    muted: '#5B6B67',
    line: '#D9E0DC',
    lineStrong: '#BFC9C4',
    indigo: '#4F5BD5',
    indigoFg: '#FFFFFF',
    mango: '#E9B323',
    mangoFg: '#16211F',
    emerald: '#059669',
    emeraldFg: '#FFFFFF',
    dotRed: '#EF4444',
    dotYellow: '#F59E0B',
    dotGreen: '#10B981',
  },
}

const FONT_STACK =
  "'Bricolage Grotesque', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"

function withCorsParam(url: string): string {
  if (!/^https?:\/\//i.test(url)) return url
  try {
    const parsed = new URL(url)
    if (!parsed.searchParams.has('cors')) {
      parsed.searchParams.set('cors', '1')
    }
    return parsed.toString()
  } catch {
    return url
  }
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    if (/^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous'
    }
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = withCorsParam(src)
  })
}

async function loadImageWithFallback(
  primaryUrl: string,
  fallbackUrl: string = PWA_ICON_PATH
): Promise<{ img: HTMLImageElement | null; isFallback: boolean }> {
  const cleanPrimary = stripUrlHash(primaryUrl)
  if (cleanPrimary && isSafeUrl(cleanPrimary)) {
    const loaded = await loadImageElement(cleanPrimary)
    if (loaded) {
      return { img: loaded, isFallback: cleanPrimary === fallbackUrl }
    }
  }
  const fallbackImg = await loadImageElement(fallbackUrl)
  return { img: fallbackImg, isFallback: true }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const ratio = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const drawW = img.naturalWidth * ratio
  const drawH = img.naturalHeight * ratio
  const offsetX = x + (w - drawW) / 2
  const offsetY = y + (h - drawH) / 2
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH)
}

function drawCircularImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  radius: number,
  borderColor?: string,
  borderWidth = 4
): void {
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.closePath()
  ctx.clip()
  drawImageCover(ctx, img, cx - radius, cy - radius, radius * 2, radius * 2)
  ctx.restore()

  if (borderColor && borderWidth > 0) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.lineWidth = borderWidth
    ctx.strokeStyle = borderColor
    ctx.stroke()
    ctx.restore()
  }
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return []
  const words = clean.split(' ')
  const lines: string[] = []
  let current = ''

  for (let i = 0; i < words.length; i++) {
    const word = words[i] ?? ''
    const candidate = current ? `${current} ${word}` : word
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate
    } else {
      if (current) {
        lines.push(current)
        current = word
      } else {
        let sliced = word
        while (sliced.length > 1 && ctx.measureText(`${sliced}…`).width > maxWidth) {
          sliced = sliced.slice(0, -1)
        }
        lines.push(`${sliced}…`)
        current = ''
      }
      if (lines.length === maxLines) {
        const last = lines[maxLines - 1] ?? ''
        let trimmed = last.replace(/…$/, '')
        while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
          trimmed = trimmed.slice(0, -1)
        }
        lines[maxLines - 1] = `${trimmed}…`
        return lines
      }
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current)
  } else if (current && lines.length === maxLines) {
    const last = lines[maxLines - 1] ?? ''
    let trimmed = last.replace(/…$/, '')
    while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
      trimmed = trimmed.slice(0, -1)
    }
    lines[maxLines - 1] = `${trimmed}…`
  }

  return lines
}

function drawBadge(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  bg: string,
  fg: string,
  fontSize: number
): number {
  ctx.save()
  ctx.font = `600 ${fontSize}px ${FONT_STACK}`
  const padX = Math.round(fontSize * 0.85)
  const height = Math.round(fontSize * 1.95)
  const textWidth = ctx.measureText(label).width
  const width = textWidth + padX * 2

  drawRoundedRect(ctx, x, y, width, height, height / 2)
  ctx.fillStyle = bg
  ctx.fill()

  ctx.fillStyle = fg
  ctx.textBaseline = 'middle'
  ctx.fillText(label, x + padX, y + height / 2 + 1)
  ctx.restore()
  return width
}

function formatDisplayUrl(shareUrl: string): string {
  return shareUrl.replace(/^https?:\/\//i, '').replace(/\/+$/, '')
}

function getKindAccent(palette: CardPalette, kind: ShareItem['kind']): { color: string; fg: string } {
  if (kind === 'announcement') return { color: palette.mango, fg: palette.mangoFg }
  if (kind === 'poll') return { color: palette.emerald, fg: palette.emeraldFg }
  return { color: palette.indigo, fg: palette.indigoFg }
}

/**
 * Quadrillage architectural discret en arrière-plan de la carte Atelier.
 */
function drawAtelierGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: CardPalette
): void {
  const step = 48
  ctx.save()
  ctx.strokeStyle = palette.line
  ctx.globalAlpha = 0.28
  ctx.lineWidth = 1

  for (let x = step; x < width; x += step) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, height)
    ctx.stroke()
  }
  for (let y = step; y < height; y += step) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }
  ctx.restore()
}

/**
 * Cadre fenêtre navigateur réaliste pour captures de projets & actualités.
 */
function drawBrowserWindowFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  palette: CardPalette,
  urlText: string,
  img: HTMLImageElement | null,
  isFallback: boolean,
  fallbackTitle: string
): void {
  const barH = 38
  ctx.save()
  drawRoundedRect(ctx, x, y, w, h, 20)
  ctx.fillStyle = palette.surface
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = palette.lineStrong
  ctx.stroke()
  ctx.clip()

  // Barre titre fenêtre
  ctx.fillStyle = palette.surfaceSoft
  ctx.fillRect(x, y, w, barH)

  ctx.strokeStyle = palette.line
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(x, y + barH)
  ctx.lineTo(x + w, y + barH)
  ctx.stroke()

  const dots = [palette.dotRed, palette.dotYellow, palette.dotGreen]
  dots.forEach((dotColor, idx) => {
    ctx.beginPath()
    ctx.arc(x + 20 + idx * 18, y + barH / 2, 5.5, 0, Math.PI * 2)
    ctx.fillStyle = dotColor
    ctx.fill()
  })

  // Capsule URL centrée
  const pillW = Math.min(w - 130, 260)
  const pillX = x + (w - pillW) / 2
  const pillY = y + 8
  drawRoundedRect(ctx, pillX, pillY, pillW, barH - 16, 11)
  ctx.fillStyle = palette.paper
  ctx.fill()

  ctx.font = `500 12px ${FONT_STACK}`
  ctx.fillStyle = palette.muted
  ctx.textBaseline = 'middle'
  const cleanHost = wrapTextLines(ctx, urlText, pillW - 18, 1)[0] || urlText
  const hostW = ctx.measureText(cleanHost).width
  ctx.fillText(cleanHost, pillX + (pillW - hostW) / 2, y + barH / 2 + 0.5)

  // Zone média sous la barre
  const mediaY = y + barH
  const mediaH = h - barH

  if (img && !isFallback) {
    drawImageCover(ctx, img, x, mediaY, w, mediaH)
  } else {
    ctx.fillStyle = palette.paperAlt
    ctx.fillRect(x, mediaY, w, mediaH)

    const monogramBox = Math.min(92, Math.round(mediaH * 0.34))
    const mx = x + (w - monogramBox) / 2
    const my = mediaY + mediaH * 0.32 - monogramBox / 2
    drawRoundedRect(ctx, mx, my, monogramBox, monogramBox, 22)
    ctx.fillStyle = palette.surfaceSoft
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = palette.indigo
    ctx.stroke()

    ctx.font = `800 ${Math.round(monogramBox * 0.44)}px ${FONT_STACK}`
    ctx.fillStyle = palette.indigo
    ctx.textBaseline = 'middle'
    const mw = ctx.measureText('A.').width
    ctx.fillText('A.', mx + (monogramBox - mw) / 2, my + monogramBox / 2 + 2)

    ctx.font = `600 20px ${FONT_STACK}`
    ctx.fillStyle = palette.ink
    const titleLines = wrapTextLines(ctx, fallbackTitle, w - 48, 2)
    let ty = my + monogramBox + 28
    titleLines.forEach((line) => {
      const lw = ctx.measureText(line).width
      ctx.fillText(line, x + (w - lw) / 2, ty)
      ty += 28
    })
  }

  ctx.restore()
}

/**
 * Panneau visuel Sondage avec barres de propositions et anneaux de choix.
 */
function drawPollOptionsPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  palette: CardPalette,
  options: string[]
): void {
  const safeOptions = (options.length > 0 ? options : ['Option A', 'Option B', 'Option C']).slice(
    0,
    4
  )
  const ratios = [0.76, 0.54, 0.38, 0.24]

  ctx.save()
  drawRoundedRect(ctx, x, y, w, h, 22)
  ctx.fillStyle = palette.surface
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = palette.lineStrong
  ctx.stroke()

  const pad = 26
  ctx.font = `700 15px ${FONT_STACK}`
  ctx.fillStyle = palette.emerald
  ctx.textBaseline = 'top'
  ctx.fillText('PROPOSITIONS AU VOTE', x + pad, y + pad)

  const countText = `${safeOptions.length} choix`
  const cw = ctx.measureText(countText).width
  ctx.fillStyle = palette.muted
  ctx.fillText(countText, x + w - pad - cw, y + pad)

  const startY = y + pad + 34
  const availH = h - pad * 2 - 34
  const rowGap = 12
  const rowH = Math.min(72, Math.floor((availH - rowGap * (safeOptions.length - 1)) / safeOptions.length))

  safeOptions.forEach((opt, idx) => {
    const ry = startY + idx * (rowH + rowGap)
    drawRoundedRect(ctx, x + pad, ry, w - pad * 2, rowH, 14)
    ctx.fillStyle = palette.paperAlt
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = idx === 0 ? palette.emerald : palette.line
    ctx.stroke()

    // Anneau radio à droite
    const rx = x + w - pad - 22
    const rcy = ry + rowH * 0.42
    ctx.beginPath()
    ctx.arc(rx, rcy, 9, 0, Math.PI * 2)
    ctx.lineWidth = 2
    ctx.strokeStyle = idx === 0 ? palette.emerald : palette.lineStrong
    ctx.stroke()

    ctx.font = `600 18px ${FONT_STACK}`
    ctx.fillStyle = palette.ink
    ctx.textBaseline = 'middle'
    const labelLine = wrapTextLines(ctx, opt, w - pad * 2 - 58, 1)[0] || opt
    ctx.fillText(labelLine, x + pad + 16, ry + rowH * 0.4)

    // Barre de tendance
    const barW = w - pad * 2 - 32
    const barY = ry + rowH - 16
    drawRoundedRect(ctx, x + pad + 16, barY, barW, 6, 3)
    ctx.fillStyle = palette.surfaceSoft
    ctx.fill()

    drawRoundedRect(ctx, x + pad + 16, barY, Math.round(barW * (ratios[idx] ?? 0.3)), 6, 3)
    ctx.fillStyle = idx === 0 ? palette.emerald : palette.muted
    ctx.fill()
  })

  ctx.restore()
}

/**
 * Panneau visuel Diplômes & Certifications vérifiées.
 */
function drawCredentialsPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  palette: CardPalette,
  item: ShareItem
): void {
  const entries = (
    item.credentialItems && item.credentialItems.length > 0
      ? item.credentialItems
      : [
          { title: 'Formation académique Full-Stack', issuer: 'Parcours universitaire', kindLabel: 'Diplôme' },
          { title: 'Certifications professionnelles Web', issuer: 'Organismes reconnus', kindLabel: 'Certifié' },
          { title: 'Justificatifs & attestations vérifiés', issuer: 'Consultation en ligne', kindLabel: 'Vérifié' },
        ]
  ).slice(0, 3)

  ctx.save()
  drawRoundedRect(ctx, x, y, w, h, 22)
  ctx.fillStyle = palette.surface
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = palette.lineStrong
  ctx.stroke()

  const pad = 26
  ctx.font = `700 15px ${FONT_STACK}`
  ctx.fillStyle = palette.indigo
  ctx.textBaseline = 'top'
  ctx.fillText('JUSTIFICATIFS VÉRIFIÉS', x + pad, y + pad)

  const startY = y + pad + 34
  const availH = h - pad * 2 - 34
  const rowGap = 14
  const rowH = Math.min(84, Math.floor((availH - rowGap * (entries.length - 1)) / entries.length))

  entries.forEach((entry, idx) => {
    const ry = startY + idx * (rowH + rowGap)
    drawRoundedRect(ctx, x + pad, ry, w - pad * 2, rowH, 14)
    ctx.fillStyle = palette.paperAlt
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = idx === 0 ? palette.indigo : palette.line
    ctx.stroke()

    ctx.font = `700 18px ${FONT_STACK}`
    ctx.fillStyle = palette.ink
    ctx.textBaseline = 'top'
    const lineTitle = wrapTextLines(ctx, entry.title, w - pad * 2 - 120, 1)[0] || entry.title
    ctx.fillText(lineTitle, x + pad + 16, ry + 16)

    ctx.font = `400 15px ${FONT_STACK}`
    ctx.fillStyle = palette.muted
    const lineIssuer = wrapTextLines(ctx, entry.issuer, w - pad * 2 - 120, 1)[0] || entry.issuer
    ctx.fillText(lineIssuer, x + pad + 16, ry + 44)

    const pillLabel = entry.kindLabel || 'Vérifié'
    ctx.font = `600 13px ${FONT_STACK}`
    const pw = ctx.measureText(pillLabel).width + 20
    drawRoundedRect(ctx, x + w - pad - pw - 14, ry + (rowH - 28) / 2, pw, 28, 14)
    ctx.fillStyle = palette.surfaceSoft
    ctx.fill()
    ctx.fillStyle = palette.indigo
    ctx.textBaseline = 'middle'
    ctx.fillText(pillLabel, x + w - pad - pw - 4, ry + rowH / 2 + 0.5)
  })

  ctx.restore()
}

/**
 * Rendu unifié de la zone visuelle (profil double anneau, poll, credentials ou navigateur).
 */
function drawAtelierShowcase(params: {
  ctx: CanvasRenderingContext2D
  x: number
  y: number
  w: number
  h: number
  palette: CardPalette
  item: ShareItem
  mainResult: { img: HTMLImageElement | null; isFallback: boolean }
  bannerImg: HTMLImageElement | null
  displayUrl: string
}): void {
  const { ctx, x, y, w, h, palette, item, mainResult, bannerImg, displayUrl } = params

  if (item.kind === 'poll') {
    const opts = item.options || item.metaItems || []
    drawPollOptionsPanel(ctx, x, y, w, h, palette, opts)
    return
  }

  if (item.kind === 'credentials') {
    drawCredentialsPanel(ctx, x, y, w, h, palette, item)
    return
  }

  if (item.kind === 'profile') {
    ctx.save()
    drawRoundedRect(ctx, x, y, w, h, 24)
    ctx.fillStyle = palette.surface
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = palette.lineStrong
    ctx.stroke()
    ctx.clip()

    const bannerH = Math.round(h * 0.45)
    if (bannerImg) {
      drawImageCover(ctx, bannerImg, x, y, w, bannerH)
    } else {
      ctx.fillStyle = palette.surfaceSoft
      ctx.fillRect(x, y, w, bannerH)
    }
    ctx.restore()

    if (mainResult.img) {
      const r = Math.min(108, Math.round(Math.min(w, h) * 0.25))
      const cx = x + w / 2
      const cy = y + Math.round(h * 0.46)
      // Anneau extérieur Indigo + anneau papier
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, r + 9, 0, Math.PI * 2)
      ctx.lineWidth = 3
      ctx.strokeStyle = palette.indigo
      ctx.stroke()
      ctx.restore()

      drawCircularImage(ctx, mainResult.img, cx, cy, r, palette.paper, 6)

      ctx.font = `700 22px ${FONT_STACK}`
      ctx.fillStyle = palette.ink
      ctx.textBaseline = 'top'
      const label = item.authorName || 'Yao Jean Angoa'
      const lw = ctx.measureText(label).width
      ctx.fillText(label, cx - lw / 2, cy + r + 24)
    }
    return
  }

  drawBrowserWindowFrame(
    ctx,
    x,
    y,
    w,
    h,
    palette,
    item.previewHost || displayUrl,
    mainResult.img,
    mainResult.isFallback,
    item.title
  )
}

export interface GenerateShareCardOptions {
  item: ShareItem
  format: ShareCardFormat
  theme: ShareCardTheme
  shareUrl: string
  profileAvatar?: string | null
  profileBanner?: string | null
  authorName?: string
}

export async function generateShareCardBlob(options: GenerateShareCardOptions): Promise<Blob> {
  const { item, format, theme, shareUrl, profileAvatar, profileBanner, authorName } = options
  const palette = PALETTES[theme]
  const width = format === 'card' ? 1200 : 1080
  const height = format === 'status' ? 1920 : format === 'square' ? 1080 : 630

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready.catch(() => undefined)
  }

  const resolvedMain = resolveShareImage(item, profileAvatar, profileBanner)
  const footerAvatarTarget = stripUrlHash(item.avatarUrl || profileAvatar) || PWA_ICON_PATH
  const bannerTarget = item.kind === 'profile' ? stripUrlHash(item.bannerUrl || profileBanner) : ''

  const [mainResult, footerAvatarResult, bannerResult] = await Promise.all([
    loadImageWithFallback(resolvedMain.url, PWA_ICON_PATH),
    loadImageWithFallback(footerAvatarTarget, PWA_ICON_PATH),
    bannerTarget ? loadImageElement(bannerTarget) : Promise.resolve(null),
  ])

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Contexte Canvas 2D indisponible.')
  }

  ctx.fillStyle = palette.paper
  ctx.fillRect(0, 0, width, height)
  drawAtelierGrid(ctx, width, height, palette)

  // Liseré signature en tête de carte
  const accent = getKindAccent(palette, item.kind)
  ctx.fillStyle = accent.color
  ctx.fillRect(0, 0, Math.round(width * 0.72), 10)
  ctx.fillStyle = palette.mango
  ctx.fillRect(Math.round(width * 0.72), 0, width - Math.round(width * 0.72), 10)

  const displayAuthor = authorName || item.authorName || 'Yao Jean Angoa'
  const displayUrl = formatDisplayUrl(shareUrl)

  if (format === 'status') {
    await renderStatusCard({
      ctx,
      width,
      height,
      palette,
      item,
      mainResult,
      footerAvatarResult,
      bannerImg: bannerResult,
      displayAuthor,
      displayUrl,
    })
  } else if (format === 'square') {
    await renderSquareCard({
      ctx,
      width,
      height,
      palette,
      item,
      mainResult,
      footerAvatarResult,
      bannerImg: bannerResult,
      displayAuthor,
      displayUrl,
    })
  } else {
    await renderHorizontalCard({
      ctx,
      width,
      height,
      palette,
      item,
      mainResult,
      footerAvatarResult,
      bannerImg: bannerResult,
      displayAuthor,
      displayUrl,
    })
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)
        } else {
          reject(new Error('Impossible de générer l’image de partage.'))
        }
      },
      'image/png',
      0.96
    )
  })
}

async function renderStatusCard(params: {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  palette: CardPalette
  item: ShareItem
  mainResult: { img: HTMLImageElement | null; isFallback: boolean }
  footerAvatarResult: { img: HTMLImageElement | null; isFallback: boolean }
  bannerImg: HTMLImageElement | null
  displayAuthor: string
  displayUrl: string
}): Promise<void> {
  const {
    ctx,
    width,
    height,
    palette,
    item,
    mainResult,
    footerAvatarResult,
    bannerImg,
    displayAuthor,
    displayUrl,
  } = params
  const padX = 76
  const contentW = width - padX * 2
  const accent = getKindAccent(palette, item.kind)

  let cursorY = 84
  ctx.font = `800 44px ${FONT_STACK}`
  ctx.textBaseline = 'top'
  ctx.fillStyle = palette.ink
  ctx.fillText('Angy', padX, cursorY)
  const brandW = ctx.measureText('Angy').width
  ctx.fillStyle = accent.color
  ctx.fillText('.', padX + brandW, cursorY)

  const badges: Array<{ label: string; bg: string; fg: string }> = []
  if (item.badge) badges.push({ label: item.badge, bg: accent.color, fg: accent.fg })
  if (item.secondaryBadge) {
    badges.push({ label: item.secondaryBadge, bg: palette.mango, fg: palette.mangoFg })
  }

  if (badges.length > 0) {
    ctx.font = `600 22px ${FONT_STACK}`
    const badgeWidths = badges.map((b) => ctx.measureText(b.label).width + Math.round(22 * 0.85) * 2)
    const gap = 12
    const totalW = badgeWidths.reduce((acc, w) => acc + w, 0) + gap * (badges.length - 1)
    let bx = width - padX - totalW
    badges.forEach((b) => {
      bx += drawBadge(ctx, b.label, bx, cursorY + 2, b.bg, b.fg, 22) + gap
    })
  }

  cursorY = 186
  const showcaseH = item.kind === 'project' || item.kind === 'announcement' ? 520 : 450

  drawAtelierShowcase({
    ctx,
    x: padX,
    y: cursorY,
    w: contentW,
    h: showcaseH,
    palette,
    item,
    mainResult,
    bannerImg,
    displayUrl,
  })

  cursorY += showcaseH + 60

  ctx.font = `800 60px ${FONT_STACK}`
  ctx.fillStyle = palette.ink
  ctx.textBaseline = 'top'
  const titleLines = wrapTextLines(ctx, item.title, contentW, 3)
  titleLines.forEach((line) => {
    ctx.fillText(line, padX, cursorY)
    cursorY += 72
  })

  const cleanSubtitle = stripRichLinks(item.subtitle)
  if (cleanSubtitle && cleanSubtitle.trim() !== item.title.trim()) {
    cursorY += 12
    ctx.font = `600 30px ${FONT_STACK}`
    ctx.fillStyle = accent.color
    const subLines = wrapTextLines(ctx, cleanSubtitle, contentW, 2)
    subLines.forEach((line) => {
      ctx.fillText(line, padX, cursorY)
      cursorY += 42
    })
  }

  const bodySource = stripRichLinks(item.description)
  if (bodySource && bodySource.trim() !== cleanSubtitle.trim()) {
    cursorY += 20
    ctx.font = `400 28px ${FONT_STACK}`
    ctx.fillStyle = palette.muted
    const descLines = wrapTextLines(ctx, bodySource, contentW, 5)
    descLines.forEach((line) => {
      ctx.fillText(line, padX, cursorY)
      cursorY += 42
    })
  }

  const chipItems = item.tags || (item.kind !== 'poll' ? item.metaItems : []) || []
  if (chipItems.length > 0 && cursorY < height - 340) {
    cursorY += 32
    let chipX = padX
    ctx.font = `500 24px ${FONT_STACK}`
    for (const tech of chipItems.slice(0, 4)) {
      const chipW = ctx.measureText(tech).width + 38
      if (chipX + chipW > width - padX) break
      drawRoundedRect(ctx, chipX, cursorY, chipW, 50, 12)
      ctx.fillStyle = palette.surface
      ctx.fill()
      ctx.lineWidth = 1.5
      ctx.strokeStyle = palette.line
      ctx.stroke()

      ctx.fillStyle = palette.ink
      ctx.textBaseline = 'middle'
      ctx.fillText(tech, chipX + 19, cursorY + 26)
      chipX += chipW + 14
    }
  }

  const footerY = height - 210
  ctx.strokeStyle = palette.line
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(padX, footerY)
  ctx.lineTo(width - padX, footerY)
  ctx.stroke()

  if (footerAvatarResult.img) {
    drawCircularImage(ctx, footerAvatarResult.img, padX + 42, footerY + 84, 42, palette.line, 2)
  }

  ctx.textBaseline = 'top'
  ctx.font = `600 30px ${FONT_STACK}`
  ctx.fillStyle = palette.ink
  ctx.fillText(displayAuthor, padX + 106, footerY + 52)

  ctx.font = `500 24px ${FONT_STACK}`
  ctx.fillStyle = accent.color
  const truncatedUrl = wrapTextLines(ctx, displayUrl, contentW - 120, 1)[0] || displayUrl
  ctx.fillText(truncatedUrl, padX + 106, footerY + 94)
}

async function renderSquareCard(params: {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  palette: CardPalette
  item: ShareItem
  mainResult: { img: HTMLImageElement | null; isFallback: boolean }
  footerAvatarResult: { img: HTMLImageElement | null; isFallback: boolean }
  bannerImg: HTMLImageElement | null
  displayAuthor: string
  displayUrl: string
}): Promise<void> {
  const {
    ctx,
    width,
    height,
    palette,
    item,
    mainResult,
    footerAvatarResult,
    bannerImg,
    displayAuthor,
    displayUrl,
  } = params
  const padX = 64
  const contentW = width - padX * 2
  const accent = getKindAccent(palette, item.kind)

  let cursorY = 58
  ctx.font = `800 36px ${FONT_STACK}`
  ctx.textBaseline = 'top'
  ctx.fillStyle = palette.ink
  ctx.fillText('Angy', padX, cursorY)
  const brandW = ctx.measureText('Angy').width
  ctx.fillStyle = accent.color
  ctx.fillText('.', padX + brandW, cursorY)

  const badges: Array<{ label: string; bg: string; fg: string }> = []
  if (item.badge) badges.push({ label: item.badge, bg: accent.color, fg: accent.fg })
  if (item.secondaryBadge) {
    badges.push({ label: item.secondaryBadge, bg: palette.mango, fg: palette.mangoFg })
  }

  if (badges.length > 0) {
    ctx.font = `600 20px ${FONT_STACK}`
    const badgeWidths = badges.map((b) => ctx.measureText(b.label).width + Math.round(20 * 0.85) * 2)
    const gap = 10
    const totalW = badgeWidths.reduce((acc, w) => acc + w, 0) + gap * (badges.length - 1)
    let bx = width - padX - totalW
    badges.forEach((b) => {
      bx += drawBadge(ctx, b.label, bx, cursorY, b.bg, b.fg, 20) + gap
    })
  }

  cursorY = 132
  const showcaseH = 440

  drawAtelierShowcase({
    ctx,
    x: padX,
    y: cursorY,
    w: contentW,
    h: showcaseH,
    palette,
    item,
    mainResult,
    bannerImg,
    displayUrl,
  })

  cursorY += showcaseH + 36

  ctx.font = `800 44px ${FONT_STACK}`
  ctx.fillStyle = palette.ink
  ctx.textBaseline = 'top'
  const titleLines = wrapTextLines(ctx, item.title, contentW, 2)
  titleLines.forEach((line) => {
    ctx.fillText(line, padX, cursorY)
    cursorY += 52
  })

  const descSource = stripRichLinks(item.description || item.subtitle)
  if (descSource && descSource.trim() !== item.title.trim()) {
    cursorY += 10
    ctx.font = `400 24px ${FONT_STACK}`
    ctx.fillStyle = palette.muted
    const descLines = wrapTextLines(ctx, descSource, contentW, 2)
    descLines.forEach((line) => {
      ctx.fillText(line, padX, cursorY)
      cursorY += 34
    })
  }

  const chipItems = item.tags || (item.kind !== 'poll' ? item.metaItems : []) || []
  if (chipItems.length > 0 && cursorY < height - 170) {
    cursorY += 20
    let chipX = padX
    ctx.font = `500 19px ${FONT_STACK}`
    for (const tech of chipItems.slice(0, 4)) {
      const chipW = ctx.measureText(tech).width + 32
      if (chipX + chipW > width - padX) break
      drawRoundedRect(ctx, chipX, cursorY, chipW, 40, 20)
      ctx.fillStyle = palette.surface
      ctx.fill()
      ctx.lineWidth = 1.5
      ctx.strokeStyle = palette.line
      ctx.stroke()

      ctx.fillStyle = palette.ink
      ctx.textBaseline = 'middle'
      ctx.fillText(tech, chipX + 16, cursorY + 21)
      chipX += chipW + 10
    }
  }

  const footerY = height - 116
  ctx.strokeStyle = palette.line
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(padX, footerY)
  ctx.lineTo(width - padX, footerY)
  ctx.stroke()

  if (footerAvatarResult.img) {
    drawCircularImage(ctx, footerAvatarResult.img, padX + 28, footerY + 52, 28, palette.line, 2)
  }

  ctx.textBaseline = 'top'
  ctx.font = `600 24px ${FONT_STACK}`
  ctx.fillStyle = palette.ink
  ctx.fillText(displayAuthor, padX + 72, footerY + 26)

  ctx.font = `500 20px ${FONT_STACK}`
  ctx.fillStyle = accent.color
  const truncatedUrl = wrapTextLines(ctx, displayUrl, contentW - 86, 1)[0] || displayUrl
  ctx.fillText(truncatedUrl, padX + 72, footerY + 58)
}

async function renderHorizontalCard(params: {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  palette: CardPalette
  item: ShareItem
  mainResult: { img: HTMLImageElement | null; isFallback: boolean }
  footerAvatarResult: { img: HTMLImageElement | null; isFallback: boolean }
  bannerImg: HTMLImageElement | null
  displayAuthor: string
  displayUrl: string
}): Promise<void> {
  const {
    ctx,
    width,
    height,
    palette,
    item,
    mainResult,
    footerAvatarResult,
    bannerImg,
    displayAuthor,
    displayUrl,
  } = params
  const padX = 54
  const padY = 50
  const accent = getKindAccent(palette, item.kind)

  const leftW = 560
  const rightX = padX + leftW + 40
  const rightW = width - rightX - padX

  let cursorY = padY
  ctx.font = `800 28px ${FONT_STACK}`
  ctx.textBaseline = 'top'
  ctx.fillStyle = palette.ink
  ctx.fillText('Angy', padX, cursorY)
  const brandW = ctx.measureText('Angy').width
  ctx.fillStyle = accent.color
  ctx.fillText('.', padX + brandW, cursorY)

  let badgeX = padX + brandW + 26
  if (item.badge) {
    const bw = drawBadge(ctx, item.badge, badgeX, cursorY - 2, accent.color, accent.fg, 17)
    badgeX += bw + 10
  }
  if (item.secondaryBadge) {
    drawBadge(ctx, item.secondaryBadge, badgeX, cursorY - 2, palette.mango, palette.mangoFg, 17)
  }

  cursorY += 68

  ctx.font = `800 42px ${FONT_STACK}`
  ctx.fillStyle = palette.ink
  ctx.textBaseline = 'top'
  const titleLines = wrapTextLines(ctx, item.title, leftW, 3)
  titleLines.forEach((line) => {
    ctx.fillText(line, padX, cursorY)
    cursorY += 50
  })

  const cleanCardSubtitle = stripRichLinks(item.subtitle)
  if (cleanCardSubtitle && cleanCardSubtitle.trim() !== item.title.trim()) {
    cursorY += 8
    ctx.font = `600 22px ${FONT_STACK}`
    ctx.fillStyle = accent.color
    const subLines = wrapTextLines(ctx, cleanCardSubtitle, leftW, 2)
    subLines.forEach((line) => {
      ctx.fillText(line, padX, cursorY)
      cursorY += 30
    })
  }

  const cleanCardDesc = stripRichLinks(item.description)
  if (cleanCardDesc && cleanCardDesc.trim() !== cleanCardSubtitle.trim()) {
    cursorY += 12
    ctx.font = `400 20px ${FONT_STACK}`
    ctx.fillStyle = palette.muted
    const descLines = wrapTextLines(ctx, cleanCardDesc, leftW, 4)
    descLines.forEach((line) => {
      ctx.fillText(line, padX, cursorY)
      cursorY += 28
    })
  }

  const chipItems = item.tags || (item.kind !== 'poll' ? item.metaItems : []) || []
  if (chipItems.length > 0 && cursorY < height - 160) {
    cursorY += 18
    let chipX = padX
    ctx.font = `500 16px ${FONT_STACK}`
    for (const tech of chipItems.slice(0, 4)) {
      const chipW = ctx.measureText(tech).width + 26
      if (chipX + chipW > padX + leftW) break
      drawRoundedRect(ctx, chipX, cursorY, chipW, 32, 16)
      ctx.fillStyle = palette.surface
      ctx.fill()
      ctx.lineWidth = 1
      ctx.strokeStyle = palette.line
      ctx.stroke()

      ctx.fillStyle = palette.ink
      ctx.textBaseline = 'middle'
      ctx.fillText(tech, chipX + 13, cursorY + 17)
      chipX += chipW + 8
    }
  }

  const footerY = height - 92
  ctx.strokeStyle = palette.line
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(padX, footerY - 14)
  ctx.lineTo(padX + leftW, footerY - 14)
  ctx.stroke()

  if (footerAvatarResult.img) {
    drawCircularImage(ctx, footerAvatarResult.img, padX + 24, footerY + 24, 24, palette.line, 2)
  }
  ctx.font = `600 20px ${FONT_STACK}`
  ctx.fillStyle = palette.ink
  ctx.textBaseline = 'top'
  ctx.fillText(displayAuthor, padX + 62, footerY + 2)

  ctx.font = `500 17px ${FONT_STACK}`
  ctx.fillStyle = accent.color
  const shortUrl = wrapTextLines(ctx, displayUrl, leftW - 70, 1)[0] || displayUrl
  ctx.fillText(shortUrl, padX + 62, footerY + 28)

  drawAtelierShowcase({
    ctx,
    x: rightX,
    y: padY,
    w: rightW,
    h: height - padY * 2,
    palette,
    item,
    mainResult,
    bannerImg,
    displayUrl,
  })
}
