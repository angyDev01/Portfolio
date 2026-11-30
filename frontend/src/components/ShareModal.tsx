import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { createPortal } from 'react-dom'
import Icon from './Icon'
import { useProfile } from '../hooks/usePortfolioData'
import { useFocusTrap, FocusGuard } from '../hooks/useFocusTrap'
import { copyTextToClipboard } from '../utils/clipboard'
import {
  buildFacebookShareUrl,
  buildLinkedInShareUrl,
  buildPlatformShareText,
  buildShareFilename,
  buildShareUrl,
  buildTelegramShareUrl,
  buildWhatsAppChatUrl,
  buildXShareUrl,
  resolveShareImage,
  truncateShareExcerpt,
  type ShareItem,
  type SharePlatform,
} from '../utils/shareUtils'
import type { ShareCardFormat, ShareCardTheme } from '../utils/shareCardCanvas'

type PreviewPlatform = Extract<SharePlatform, 'whatsapp' | 'linkedin' | 'x' | 'discord'>

interface ShareModalProps {
  item: ShareItem | null
  isOpen: boolean
  onClose: () => void
}

const PREVIEW_TABS: Array<{ key: PreviewPlatform; label: string }> = [
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'x', label: 'X' },
  { key: 'discord', label: 'Discord' },
]

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function getSectionBreadcrumb(kind: ShareItem['kind']): { code: string; cta: string } {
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

function getKindAccentHex(kind: ShareItem['kind']): string {
  if (kind === 'announcement') return '#F2C445'
  if (kind === 'poll') return '#34D399'
  return '#8F9BFF'
}

function AtelierOgMiniPreview({
  item,
  displayDomain,
  effectiveImageUrl,
  isFallbackIcon,
  onImageError,
}: {
  item: ShareItem
  displayDomain: string
  effectiveImageUrl: string
  isFallbackIcon: boolean
  onImageError: () => void
}): ReactElement {
  const section = getSectionBreadcrumb(item.kind)
  const accentHex = getKindAccentHex(item.kind)
  const excerpt = truncateShareExcerpt(item.description || item.subtitle, 96)
  const tags = (item.tags || (item.kind !== 'poll' ? item.metaItems : []) || []).slice(0, 3)
  const pollOptions = (item.options || item.metaItems || ['Proposition A', 'Proposition B']).slice(
    0,
    3
  )
  const credEntries = (
    item.credentialItems && item.credentialItems.length > 0
      ? item.credentialItems
      : [
          { title: 'Formation académique Full-Stack', issuer: 'Université', kindLabel: 'Diplôme' },
          { title: 'Certifications professionnelles Web', issuer: 'Organismes reconnus', kindLabel: 'Certifié' },
        ]
  ).slice(0, 2)

  return (
    <div
      className="aspect-[1200/630] w-full bg-[#0E1615] text-[#E3E9E6] p-3 sm:p-4 flex flex-col justify-between select-none overflow-hidden"
      aria-label={`Aperçu carte 1200 par 630 pour ${item.title}`}
    >
      {/* En-tête carte Atelier */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="size-5 rounded-md flex items-center justify-center text-[10px] font-extrabold text-[#0E1615] shrink-0"
            style={{ backgroundColor: accentHex }}
          >
            A.
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-bold leading-tight truncate text-[#E3E9E6]">
              {item.authorName || 'Yao Jean Angoa · Angy'}
            </p>
            <p className="text-[8px] tracking-wider text-[#9AA8A2] truncate">{section.code}</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#16201F] border border-white/10 text-[8px] font-medium text-[#9AA8A2] shrink-0">
          <span className="size-1.5 rounded-full" style={{ backgroundColor: accentHex }} />
          Atelier
        </span>
      </div>

      {/* Corps asymétrique */}
      <div className="flex-1 grid grid-cols-12 gap-3 py-2 min-h-0 items-center">
        <div className="col-span-7 flex flex-col justify-center gap-1.5 min-w-0">
          {(item.badge || item.secondaryBadge) && (
            <div className="flex items-center gap-1 flex-wrap">
              {item.badge && (
                <span
                  className="px-1.5 py-0.5 rounded-full text-[8px] font-semibold border truncate max-w-full"
                  style={{
                    color: accentHex,
                    borderColor: accentHex,
                    backgroundColor: 'rgba(143, 155, 255, 0.12)',
                  }}
                >
                  {item.badge}
                </span>
              )}
              {item.secondaryBadge && (
                <span className="px-1.5 py-0.5 rounded-full text-[8px] text-[#9AA8A2] bg-[#1D2927] border border-white/10 truncate max-w-full">
                  {item.secondaryBadge}
                </span>
              )}
            </div>
          )}

          <p className="text-xs sm:text-sm font-bold leading-snug text-[#E3E9E6] line-clamp-2">
            {item.title}
          </p>

          {excerpt && excerpt !== item.title && (
            <p className="text-[9px] sm:text-[10px] leading-snug text-[#9AA8A2] line-clamp-2">
              {excerpt}
            </p>
          )}

          {tags.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap pt-0.5">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="px-1.5 py-0.5 rounded-full bg-[#16201F] border border-white/10 text-[8px] text-[#E3E9E6]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Colonne visuelle adaptée au type */}
        <div className="col-span-5 h-full flex items-center justify-center min-h-0">
          {item.kind === 'poll' ? (
            <div className="w-full rounded-lg bg-[#16201F] border border-white/15 p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[7px] font-bold tracking-wider text-[#34D399]">
                <span>AU VOTE</span>
                <span className="text-[#9AA8A2]">{pollOptions.length} choix</span>
              </div>
              {pollOptions.map((opt, idx) => (
                <div
                  key={`${opt}-${idx}`}
                  className="rounded bg-[#111B1A] border border-white/10 px-1.5 py-1 space-y-0.5"
                >
                  <p className="text-[8px] text-[#E3E9E6] truncate">{opt}</p>
                  <div className="h-1 w-full rounded-full bg-[#1D2927] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: idx === 0 ? '74%' : idx === 1 ? '48%' : '30%',
                        backgroundColor: idx === 0 ? '#34D399' : '#5B6B67',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : item.kind === 'credentials' ? (
            <div className="w-full rounded-lg bg-[#16201F] border border-white/15 p-2 space-y-1.5">
              <p className="text-[7px] font-bold tracking-wider text-[#8F9BFF]">JUSTIFICATIFS</p>
              {credEntries.map((cred, idx) => (
                <div
                  key={`${cred.title}-${idx}`}
                  className="rounded bg-[#111B1A] border border-white/10 px-1.5 py-1 flex items-center justify-between gap-1"
                >
                  <div className="min-w-0">
                    <p className="text-[8px] font-semibold text-[#E3E9E6] truncate">{cred.title}</p>
                    <p className="text-[7px] text-[#9AA8A2] truncate">{cred.issuer}</p>
                  </div>
                  <span className="text-[7px] px-1 py-0.5 rounded bg-[#1D2927] text-[#8F9BFF] shrink-0">
                    {cred.kindLabel || 'Vérifié'}
                  </span>
                </div>
              ))}
            </div>
          ) : item.kind === 'profile' ? (
            <div className="w-full h-full rounded-xl bg-[#16201F] border border-white/15 flex flex-col items-center justify-center p-2 gap-1.5">
              <div
                className="size-14 sm:size-16 rounded-full p-0.5 border-2 flex items-center justify-center bg-[#0E1615]"
                style={{ borderColor: accentHex }}
              >
                {!isFallbackIcon ? (
                  <img
                    src={effectiveImageUrl}
                    alt={item.title}
                    onError={onImageError}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <span className="text-lg font-extrabold" style={{ color: accentHex }}>
                    A.
                  </span>
                )}
              </div>
              <p className="text-[8px] font-semibold text-[#E3E9E6] truncate max-w-full">
                Yao Jean Angoa
              </p>
            </div>
          ) : (
            <div className="w-full h-full rounded-lg bg-[#16201F] border border-white/15 overflow-hidden flex flex-col">
              <div className="px-2 py-1 bg-[#1D2927] border-b border-white/10 flex items-center justify-between gap-1 shrink-0">
                <div className="flex items-center gap-1">
                  <span className="size-1.5 rounded-full bg-red-400" />
                  <span className="size-1.5 rounded-full bg-amber-400" />
                  <span className="size-1.5 rounded-full bg-emerald-400" />
                </div>
                <span className="text-[7px] text-[#9AA8A2] bg-[#0E1615] px-1.5 py-0.5 rounded-full truncate">
                  {displayDomain}
                </span>
              </div>
              <div className="flex-1 min-h-0 bg-[#111B1A] flex items-center justify-center">
                {!isFallbackIcon ? (
                  <img
                    src={effectiveImageUrl}
                    alt={item.title}
                    onError={onImageError}
                    className="w-full h-full object-cover block"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-1 p-2 text-center">
                    <span
                      className="size-7 rounded-lg flex items-center justify-center text-xs font-extrabold border"
                      style={{ color: accentHex, borderColor: accentHex }}
                    >
                      A.
                    </span>
                    <span className="text-[8px] text-[#9AA8A2] line-clamp-1">{item.title}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Pied de carte */}
      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10 shrink-0">
        <span className="flex items-center gap-1.5 text-[8px] text-[#9AA8A2] truncate">
          <span className="size-1.5 rounded-full" style={{ backgroundColor: accentHex }} />
          {displayDomain}
        </span>
        <span
          className="px-2 py-0.5 rounded-full text-[8px] font-bold border shrink-0"
          style={{
            color: accentHex,
            borderColor: accentHex,
            backgroundColor: 'rgba(143, 155, 255, 0.12)',
          }}
        >
          → {section.cta}
        </span>
      </div>
    </div>
  )
}

export default function ShareModal({
  item,
  isOpen,
  onClose,
}: ShareModalProps): ReactElement | null {
  const { profile } = useProfile()
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)

  const [activePlatform, setActivePlatform] = useState<PreviewPlatform>('whatsapp')
  const [copiedMode, setCopiedMode] = useState<'link' | 'text' | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [sharingOther, setSharingOther] = useState(false)

  // Export PNG multi-formats à la demande
  const [exportOpen, setExportOpen] = useState(false)
  const [format, setFormat] = useState<ShareCardFormat>('card')
  const [cardTheme, setCardTheme] = useState<ShareCardTheme>('dark')
  const [pngBlob, setPngBlob] = useState<Blob | null>(null)
  const [pngPreviewUrl, setPngPreviewUrl] = useState<string | null>(null)
  const [generatingPng, setGeneratingPng] = useState(false)

  const { focusFirst, focusLast } = useFocusTrap(dialogRef, isOpen && Boolean(item), onClose, {
    initialFocusRef: closeBtnRef,
  })

  const shareUrl = useMemo(() => (item ? buildShareUrl(item) : ''), [item])
  const waText = useMemo(
    () => (item && shareUrl ? buildPlatformShareText(item, 'whatsapp', shareUrl) : ''),
    [item, shareUrl]
  )
  const activePostText = useMemo(
    () => (item && shareUrl ? buildPlatformShareText(item, activePlatform, shareUrl) : ''),
    [item, activePlatform, shareUrl]
  )

  const channelUrls = useMemo(() => {
    if (!item || !shareUrl) {
      return { whatsapp: '#', linkedin: '#', x: '#', facebook: '#', telegram: '#' }
    }
    const shortExcerpt = truncateShareExcerpt(item.description || item.subtitle, 100)
    const xCaption =
      shortExcerpt && shortExcerpt !== item.title
        ? `${item.title} — ${shortExcerpt} #FullStack #WebDev`
        : `${item.title} #FullStack #WebDev`
    const tgCaption =
      shortExcerpt && shortExcerpt !== item.title ? `${item.title}\n\n${shortExcerpt}` : item.title

    return {
      whatsapp: buildWhatsAppChatUrl(waText),
      linkedin: buildLinkedInShareUrl(shareUrl),
      x: buildXShareUrl(truncateShareExcerpt(xCaption, 200), shareUrl),
      facebook: buildFacebookShareUrl(shareUrl),
      telegram: buildTelegramShareUrl(shareUrl, tgCaption),
    }
  }, [item, shareUrl, waText])

  const resolvedVisual = useMemo(
    () =>
      item
        ? resolveShareImage(item, profile?.avatar_url, profile?.banner_url)
        : { url: '/pwa-512x512.png', isFallbackIcon: true },
    [item, profile?.avatar_url, profile?.banner_url]
  )

  const [visualFailed, setVisualFailed] = useState(false)
  useEffect(() => {
    setVisualFailed(false)
  }, [resolvedVisual.url, isOpen])

  useEffect(() => {
    if (!isOpen) {
      setFeedback(null)
      setCopiedMode(null)
      setExportOpen(false)
      setPngBlob(null)
      setPngPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return null
      })
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || !exportOpen || !item || !shareUrl) return

    let cancelled = false
    setGeneratingPng(true)

    import('../utils/shareCardCanvas')
      .then(({ generateShareCardBlob }) =>
        generateShareCardBlob({
          item,
          format,
          theme: cardTheme,
          shareUrl,
          profileAvatar: profile?.avatar_url,
          profileBanner: profile?.banner_url,
          authorName: profile?.name,
        })
      )
      .then((nextBlob) => {
        if (cancelled) return
        const nextUrl = URL.createObjectURL(nextBlob)
        setPngBlob(nextBlob)
        setPngPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev)
          return nextUrl
        })
      })
      .catch(() => {
        if (!cancelled) {
          setPngBlob(null)
          setPngPreviewUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev)
            return null
          })
          setFeedback('Export image indisponible sur ce navigateur.')
        }
      })
      .finally(() => {
        if (!cancelled) setGeneratingPng(false)
      })

    return () => {
      cancelled = true
    }
  }, [
    isOpen,
    exportOpen,
    item,
    format,
    cardTheme,
    shareUrl,
    profile?.avatar_url,
    profile?.banner_url,
    profile?.name,
  ])

  useEffect(() => {
    return () => {
      if (pngPreviewUrl) URL.revokeObjectURL(pngPreviewUrl)
    }
  }, [pngPreviewUrl])

  useEffect(() => {
    if (!copiedMode) return
    const timer = window.setTimeout(() => setCopiedMode(null), 2200)
    return () => window.clearTimeout(timer)
  }, [copiedMode])

  if (!isOpen || !item) return null

  const supportsWebShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
  const displayDomain =
    shareUrl.replace(/^https?:\/\//i, '').split('/')[0] || 'portfolio-vs28.vercel.app'
  const previewExcerpt = truncateShareExcerpt(item.description || item.subtitle, 130)
  const effectiveImageUrl = visualFailed ? '/pwa-512x512.png' : resolvedVisual.url
  const isFallbackIcon = visualFailed || resolvedVisual.isFallbackIcon
  const accentHex = getKindAccentHex(item.kind)
  const activePlatformLabel =
    PREVIEW_TABS.find((t) => t.key === activePlatform)?.label || activePlatform

  const handleCopyLink = async (): Promise<void> => {
    const ok = await copyTextToClipboard(shareUrl)
    if (ok) {
      setCopiedMode('link')
      setFeedback('Lien court copié — la carte Open Graph 1200×630 s’affiche automatiquement.')
    }
  }

  const handleCopyPlatformPost = async (): Promise<void> => {
    const ok = await copyTextToClipboard(activePostText)
    if (ok) {
      setCopiedMode('text')
      setFeedback(`Publication formatée pour ${activePlatformLabel} copiée avec le lien.`)
    }
  }

  const handleShareViaOtherApp = async (): Promise<void> => {
    if (!supportsWebShare) return
    setSharingOther(true)
    try {
      await navigator.share({
        title: item.title,
        text: activePostText,
        url: shareUrl,
      })
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      await handleCopyLink()
    } finally {
      setSharingOther(false)
    }
  }

  const handleDownloadPng = (): void => {
    if (!pngBlob) return
    const filename = buildShareFilename(item, format)
    triggerBlobDownload(pngBlob, filename)
    setFeedback('Image PNG enregistrée sur votre appareil.')
  }

  const handleSharePngFile = async (): Promise<void> => {
    if (!pngBlob) return
    const filename = buildShareFilename(item, format)
    const file = new File([pngBlob], filename, { type: 'image/png' })
    const nav = typeof navigator !== 'undefined' ? navigator : undefined
    if (
      typeof nav?.share === 'function' &&
      typeof nav?.canShare === 'function' &&
      nav.canShare({ files: [file] })
    ) {
      try {
        await nav.share({ files: [file], title: item.title, text: activePostText })
        return
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') return
      }
    }
    triggerBlobDownload(pngBlob, filename)
    setFeedback('Image PNG téléchargée.')
  }

  const miniCard = (
    <AtelierOgMiniPreview
      item={item}
      displayDomain={displayDomain}
      effectiveImageUrl={effectiveImageUrl}
      isFallbackIcon={isFallbackIcon}
      onImageError={() => setVisualFailed(true)}
    />
  )

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-md modal-backdrop-animate"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="bg-surface border-t sm:border border-line rounded-t-2xl sm:rounded-xl max-h-[92dvh] sm:max-h-[90vh] w-full sm:max-w-[600px] flex flex-col overflow-hidden text-muted shadow-2xl sheet-dialog-animate focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <FocusGuard onFocus={focusLast} />

        {/* Poignée mobile */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-line" />
        </div>

        {/* En-tête */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-3.5 border-b border-line shrink-0 bg-surface">
          <div className="min-w-0">
            <h2 id="share-modal-title" className="text-base sm:text-lg font-semibold text-ink truncate">
              Studio de partage
            </h2>
            <p className="text-xs text-muted truncate">{item.title}</p>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="btn-tactile shrink-0 size-11 sm:size-9 rounded-md border border-line bg-paper text-muted hover:text-ink hover:border-ink/30 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Fermer la fenêtre de partage"
          >
            <Icon name="close" className="size-4" />
          </button>
        </div>

        {/* Corps scrollable */}
        <div className="overflow-y-auto px-5 sm:px-6 pt-4 pb-safe space-y-4">
          {/* Sélecteur d'aperçu multi-plateformes */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
              Aperçu du rendu social
            </span>
            <div
              role="tablist"
              aria-label="Plateforme de prévisualisation"
              className="inline-flex rounded-lg border border-line bg-paper p-0.5 gap-0.5"
            >
              {PREVIEW_TABS.map((tab) => {
                const selected = activePlatform === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActivePlatform(tab.key)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'bg-indigo text-indigo-fg shadow-xs'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Cadre de prévisualisation authentique par plateforme */}
          {activePlatform === 'whatsapp' && (
            <div className="rounded-xl border border-line bg-paper overflow-hidden">
              <div className="border-b border-line">{miniCard}</div>
              <div className="p-3 sm:p-3.5 space-y-1">
                <p className="text-xs sm:text-sm font-semibold text-ink leading-snug line-clamp-2">
                  {item.title}
                </p>
                {previewExcerpt && previewExcerpt !== item.title && (
                  <p className="text-[11px] text-muted leading-relaxed line-clamp-2">
                    {previewExcerpt}
                  </p>
                )}
                <p className="text-[11px] font-mono text-indigo/90 truncate pt-0.5">
                  {displayDomain}
                </p>
              </div>
            </div>
          )}

          {activePlatform === 'linkedin' && (
            <div className="rounded-xl border border-line bg-paper overflow-hidden shadow-xs">
              <div className="border-b border-line">{miniCard}</div>
              <div className="px-3.5 py-2.5 bg-surface flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-ink truncate">{item.title}</p>
                  <p className="text-[11px] text-muted truncate">{displayDomain}</p>
                </div>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full border border-line text-muted shrink-0">
                  1200×630
                </span>
              </div>
            </div>
          )}

          {activePlatform === 'x' && (
            <div className="space-y-1.5">
              <div className="relative rounded-2xl border border-line overflow-hidden shadow-xs">
                {miniCard}
                <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded bg-black/80 text-white text-[10px] font-medium">
                  {displayDomain}
                </span>
              </div>
              <p className="text-[11px] text-muted px-1 truncate">
                Summary Large Card · {item.title}
              </p>
            </div>
          )}

          {activePlatform === 'discord' && (
            <div
              className="rounded-lg border border-line bg-paper p-3.5 space-y-2.5 border-l-4"
              style={{ borderLeftColor: accentHex }}
            >
              <div className="space-y-1">
                <p className="text-[10px] font-medium text-muted">
                  Portfolio de Yao Jean Angoa (Angy)
                </p>
                <p className="text-xs sm:text-sm font-semibold text-indigo leading-snug">
                  {item.title}
                </p>
                {previewExcerpt && (
                  <p className="text-[11px] text-muted leading-relaxed line-clamp-2">
                    {previewExcerpt}
                  </p>
                )}
              </div>
              <div className="rounded-lg overflow-hidden border border-line">{miniCard}</div>
            </div>
          )}

          {/* Boutons directs multi-réseaux */}
          <div className="space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
              Partager directement
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <a
                href={channelUrls.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile col-span-2 sm:col-span-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-indigo hover:bg-indigo-hover text-indigo-fg text-xs font-semibold transition-colors"
              >
                <Icon name="messageSquare" className="size-3.5" />
                <span>WhatsApp</span>
              </a>
              <a
                href={channelUrls.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-line bg-paper hover:border-indigo/50 hover:text-ink text-ink text-xs font-medium transition-colors"
              >
                <Icon name="external" className="size-3.5 text-indigo" />
                <span>LinkedIn</span>
              </a>
              <a
                href={channelUrls.x}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-line bg-paper hover:border-indigo/50 hover:text-ink text-ink text-xs font-medium transition-colors"
              >
                <Icon name="send" className="size-3.5 text-indigo" />
                <span>X</span>
              </a>
              <a
                href={channelUrls.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-line bg-paper hover:border-indigo/50 hover:text-ink text-ink text-xs font-medium transition-colors"
              >
                <Icon name="external" className="size-3.5 text-indigo" />
                <span>Facebook</span>
              </a>
              <a
                href={channelUrls.telegram}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-line bg-paper hover:border-indigo/50 hover:text-ink text-ink text-xs font-medium transition-colors"
              >
                <Icon name="send" className="size-3.5 text-indigo" />
                <span>Telegram</span>
              </a>
            </div>
          </div>

          {/* Raccourcis copie & partage OS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="btn-tactile min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-line bg-paper hover:border-ink/30 text-ink text-xs sm:text-sm font-medium transition-colors cursor-pointer"
            >
              <Icon
                name={copiedMode === 'link' ? 'check' : 'copy'}
                className="size-4 text-indigo"
              />
              <span>{copiedMode === 'link' ? 'Lien copié !' : 'Copier le lien'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyPlatformPost()}
              className="btn-tactile min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-line bg-paper hover:border-ink/30 text-ink text-xs sm:text-sm font-medium transition-colors cursor-pointer"
            >
              <Icon
                name={copiedMode === 'text' ? 'check' : 'copy'}
                className="size-4 text-indigo"
              />
              <span>
                {copiedMode === 'text' ? 'Post copié !' : `Copier le post ${activePlatformLabel}`}
              </span>
            </button>
          </div>

          {supportsWebShare && (
            <button
              type="button"
              disabled={sharingOther}
              onClick={() => void handleShareViaOtherApp()}
              className="btn-tactile w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md border border-line bg-paper hover:border-indigo/50 hover:text-indigo text-ink text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
            >
              <Icon name="share" className="size-4" />
              <span>{sharingOther ? 'Ouverture…' : 'Partager via une autre app'}</span>
            </button>
          )}

          {feedback && (
            <p role="status" className="text-xs text-indigo text-center">
              {feedback}
            </p>
          )}

          {/* Optionnel replié : exporter une carte image PNG multi-formats */}
          <details
            open={exportOpen}
            onToggle={(e) => setExportOpen((e.currentTarget as HTMLDetailsElement).open)}
            className="rounded-lg border border-line bg-paper/60 px-3.5 py-2.5 text-xs"
          >
            <summary className="cursor-pointer select-none font-medium text-muted hover:text-ink transition-colors py-1">
              Optionnel : exporter un visuel PNG haute définition
            </summary>

            {exportOpen && (
              <div className="pt-3 space-y-3 border-t border-line mt-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    role="group"
                    aria-label="Format de la carte PNG"
                    className="inline-flex rounded-md border border-line bg-surface p-0.5 gap-0.5 flex-wrap"
                  >
                    <button
                      type="button"
                      aria-pressed={format === 'card'}
                      onClick={() => setFormat('card')}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                        format === 'card' ? 'bg-indigo text-indigo-fg' : 'text-muted hover:text-ink'
                      }`}
                    >
                      Paysage 1200×630
                    </button>
                    <button
                      type="button"
                      aria-pressed={format === 'square'}
                      onClick={() => setFormat('square')}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                        format === 'square'
                          ? 'bg-indigo text-indigo-fg'
                          : 'text-muted hover:text-ink'
                      }`}
                    >
                      Carré 1:1
                    </button>
                    <button
                      type="button"
                      aria-pressed={format === 'status'}
                      onClick={() => setFormat('status')}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                        format === 'status'
                          ? 'bg-indigo text-indigo-fg'
                          : 'text-muted hover:text-ink'
                      }`}
                    >
                      Story 9:16
                    </button>
                  </div>

                  <div
                    role="group"
                    aria-label="Thème de la carte PNG"
                    className="inline-flex rounded-md border border-line bg-surface p-0.5 gap-0.5"
                  >
                    <button
                      type="button"
                      aria-pressed={cardTheme === 'dark'}
                      onClick={() => setCardTheme('dark')}
                      className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                        cardTheme === 'dark' ? 'bg-ink text-paper' : 'text-muted hover:text-ink'
                      }`}
                    >
                      Sombre
                    </button>
                    <button
                      type="button"
                      aria-pressed={cardTheme === 'light'}
                      onClick={() => setCardTheme('light')}
                      className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                        cardTheme === 'light' ? 'bg-ink text-paper' : 'text-muted hover:text-ink'
                      }`}
                    >
                      Clair
                    </button>
                  </div>
                </div>

                <div className="rounded-lg border border-line bg-surface p-2 flex items-center justify-center min-h-[140px]">
                  {generatingPng && !pngPreviewUrl ? (
                    <span className="text-muted">Génération de la carte PNG…</span>
                  ) : pngPreviewUrl ? (
                    <img
                      src={pngPreviewUrl}
                      alt={`Carte PNG pour ${item.title}`}
                      className="max-h-52 w-auto max-w-full rounded object-contain block"
                    />
                  ) : (
                    <span className="text-muted">Impossible de générer l&apos;image PNG.</span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!pngBlob || generatingPng}
                    onClick={handleDownloadPng}
                    className="btn-tactile flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md border border-line bg-surface hover:border-ink/30 text-ink font-medium cursor-pointer disabled:opacity-50"
                  >
                    <Icon name="download" className="size-3.5" />
                    <span>Télécharger PNG</span>
                  </button>

                  {supportsWebShare && (
                    <button
                      type="button"
                      disabled={!pngBlob || generatingPng}
                      onClick={() => void handleSharePngFile()}
                      className="btn-tactile flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-mango text-mango-fg font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Icon name="share" className="size-3.5" />
                      <span>Envoyer l&apos;image</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </details>
        </div>

        <FocusGuard onFocus={focusFirst} />
      </div>
    </div>,
    document.body
  )
}
