import type { ReactNode, ReactElement } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LEGAL_CONFIG, LEGAL_NAV_LINKS } from '../../config/legal'
import Icon from '../Icon'

interface LegalPageLayoutProps {
  title: string
  subtitle: string
  iconName?: 'scale' | 'shield' | 'fileText'
  children: ReactNode
}

export default function LegalPageLayout({
  title,
  subtitle,
  iconName = 'fileText',
  children,
}: LegalPageLayoutProps): ReactElement {
  const location = useLocation()

  return (
    <div className="pt-24 pb-16 md:pt-36 md:pb-28">
      <div className="container-custom max-w-4xl">
        {/* Fil d'Ariane & Date de mise à jour */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/"
            className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink transition-colors"
          >
            <span aria-hidden="true">&larr;</span>
            <span>Retour au portfolio</span>
          </Link>

          <span className="inline-flex items-center gap-1.5 text-xs text-muted bg-surface border border-line px-3 py-1 rounded-full">
            <Icon name="calendar" className="size-3.5 text-indigo shrink-0" />
            <span>Mis à jour le {LEGAL_CONFIG.lastUpdated}</span>
          </span>
        </div>

        {/* En-tête */}
        <header className="mb-10">
          <div className="flex items-center gap-2.5 mb-3.5">
            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-surface border border-line text-xs font-medium text-indigo">
              <Icon name={iconName} className="size-3.5" />
              <span>Cadre Juridique & Déontologique</span>
            </span>
          </div>

          <h1
            style={{ fontVariationSettings: "'opsz' 72" }}
            className="text-[34px] sm:text-[48px] font-bold leading-[1.06] tracking-[-0.03em] text-ink mb-3.5"
          >
            {title}
          </h1>
          <p className="text-base sm:text-lg text-muted max-w-[60ch] leading-[1.6]">
            {subtitle}
          </p>

          {/* Navigation en onglets soulignés alignée sur les pages Projets / Actualités */}
          <nav
            aria-label="Documents juridiques"
            className="mt-8 flex flex-nowrap overflow-x-auto no-scrollbar -mx-6 px-6 md:mx-0 md:px-0 items-center gap-6 sm:gap-8 border-b border-line"
          >
            {LEGAL_NAV_LINKS.map((link) => {
              const isActive = location.pathname === link.href
              return (
                <Link
                  key={link.href}
                  to={link.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative shrink-0 inline-flex items-center min-h-[44px] px-1 pb-3.5 pt-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-indigo'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {link.label}
                </Link>
              )
            })}
          </nav>
        </header>

        {/* Corps textuel structuré */}
        <div className="space-y-10 text-ink leading-relaxed">{children}</div>

        {/* Encadré d'assistance et contact direct */}
        <section
          aria-labelledby="legal-contact-heading"
          className="mt-14 p-6 sm:p-8 rounded-xl bg-surface border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-6"
        >
          <div>
            <h2 id="legal-contact-heading" className="text-base font-semibold text-ink mb-1">
              Une question ou une demande concernant ces mentions ?
            </h2>
            <p className="text-sm text-muted">
              Je vous réponds sous 48h ouvrées pour toute question relative à la protection de vos
              données ou à la propriété intellectuelle.
            </p>
          </div>
          <a
            href={`mailto:${LEGAL_CONFIG.contactEmail}?subject=Question%20cadre%20juridique%20portfolio`}
            className="btn-tactile min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-indigo hover:bg-indigo-hover text-indigo-fg font-medium text-sm transition-colors whitespace-nowrap shrink-0"
          >
            <Icon name="mail" className="size-4" />
            <span>Contacter l’éditeur</span>
          </a>
        </section>
      </div>
    </div>
  )
}
