import { useState, useMemo, type ReactElement } from 'react'
import { useCredentials } from '../hooks/usePortfolioData'
import CredentialCard from '../components/CredentialCard'
import CredentialDocumentModal from '../components/CredentialDocumentModal'
import EmptyState from '../components/EmptyState'
import Icon from '../components/Icon'
import ShareButton from '../components/ShareButton'
import type { DbCredential, CredentialKind } from '../types/database'

type FilterKind = 'all' | CredentialKind

const FILTERS: Array<{ key: FilterKind; label: string }> = [
  { key: 'all', label: 'Tous' },
  { key: 'degree', label: 'Diplômes' },
  { key: 'certification', label: 'Certifications' },
  { key: 'training', label: 'Formations' },
]

export default function CredentialsPage(): ReactElement {
  const { credentials, loading } = useCredentials()
  const [activeFilter, setActiveFilter] = useState<FilterKind>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCredential, setSelectedCredential] = useState<DbCredential | null>(null)

  const counts = useMemo(() => {
    return {
      all: credentials.length,
      degree: credentials.filter((c) => c.kind === 'degree').length,
      certification: credentials.filter((c) => c.kind === 'certification').length,
      training: credentials.filter((c) => c.kind === 'training').length,
    }
  }, [credentials])

  const filteredCredentials = useMemo(() => {
    return credentials.filter((item) => {
      if (activeFilter !== 'all' && item.kind !== activeFilter) return false
      if (!searchQuery.trim()) return true
      const q = searchQuery.toLowerCase()
      const matchTitle = item.title.toLowerCase().includes(q)
      const matchIssuer = item.issuer.toLowerCase().includes(q)
      const matchSkills = (item.skills || []).some((s) => s.toLowerCase().includes(q))
      const matchDescription = (item.description || '').toLowerCase().includes(q)
      return matchTitle || matchIssuer || matchSkills || matchDescription
    })
  }, [credentials, activeFilter, searchQuery])

  return (
    <div className="pt-24 pb-16 md:pt-36 md:pb-28">
      <div className="container-custom">
        {/* En-tête de la page */}
        <header className="max-w-[60ch] mb-10 md:mb-12">
          <div className="flex items-center justify-between gap-4 mb-3.5">
            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-surface border border-line text-xs font-medium text-indigo">
              <Icon name="graduationCap" className="size-3.5" />
              <span>Parcours & Certifications</span>
            </span>

            <ShareButton
              compact
              item={{
                kind: 'credentials',
                title: 'Diplômes & Certifications',
                subtitle: 'Formation académique & certifications vérifiées',
                description:
                  'Formation académique, certifications professionnelles délivrées par des organismes reconnus et apprentissage continu dans le développement logiciel.',
                badge:
                  credentials.length > 0
                    ? `${credentials.length} justificatifs`
                    : 'Parcours vérifié',
                credentialItems: credentials.slice(0, 3).map((cred) => ({
                  title: cred.title,
                  issuer: cred.issuer,
                  kindLabel:
                    cred.kind === 'degree'
                      ? 'Diplôme'
                      : cred.kind === 'certification'
                        ? 'Certification'
                        : 'Formation',
                })),
              }}
            />
          </div>

          <h1
            style={{ fontVariationSettings: "'opsz' 72" }}
            className="text-[38px] sm:text-[57px] font-bold leading-[1.04] tracking-[-0.03em] text-ink mb-3.5 sm:mb-4"
          >
            Diplômes & Certifications
          </h1>
          <p className="text-base sm:text-lg text-muted leading-[1.6]">
            Formation académique, certifications professionnelles délivrées par des organismes
            reconnus et apprentissage continu dans le développement logiciel.
          </p>
        </header>

        {/* Barre de contrôle : onglets soulignés + recherche */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 md:mb-14 border-b border-line pb-0 md:pb-0">
          <div
            role="tablist"
            aria-label="Filtrer les justificatifs"
            className="flex flex-nowrap overflow-x-auto no-scrollbar -mx-6 px-6 md:mx-0 md:px-0 items-center gap-6 sm:gap-8 border-b md:border-b-0 border-line"
          >
            {FILTERS.map((f) => {
              const isActive = activeFilter === f.key
              const count = counts[f.key]
              return (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveFilter(f.key)}
                  className={`relative shrink-0 inline-block text-center min-w-[44px] min-h-[44px] px-1 pb-3.5 pt-2 text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-indigo'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  <span>{f.label}</span>
                  <sup
                    className={`ml-1 text-[11px] font-normal ${
                      isActive ? 'text-indigo' : 'text-muted'
                    }`}
                  >
                    {count}
                  </sup>
                </button>
              )
            })}
          </div>

          {/* Recherche */}
          <div className="relative w-full md:w-72 pb-3 md:pb-2.5">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher (titre, organisme, outil)..."
              aria-label="Rechercher un diplôme ou une certification"
              className="w-full min-h-[44px] sm:min-h-0 rounded-md bg-surface border border-line px-3.5 py-2 pr-9 text-base sm:text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-indigo focus:ring-2 focus:ring-indigo/20 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="btn-tactile absolute right-2 top-1/2 -translate-y-1/2 mb-1.5 size-7 flex items-center justify-center rounded text-muted hover:text-ink cursor-pointer"
                aria-label="Effacer la recherche"
              >
                <Icon name="close" className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Contenu principal */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 rounded-xl bg-surface border border-line p-6 space-y-4">
                <div className="h-5 bg-line/60 rounded-full w-1/3" />
                <div className="h-6 bg-line/80 rounded w-3/4" />
                <div className="h-4 bg-line/50 rounded w-1/2" />
                <div className="h-12 bg-line/30 rounded w-full" />
              </div>
            ))}
          </div>
        ) : filteredCredentials.length === 0 ? (
          <EmptyState
            title="Aucun document trouvé"
            description={
              searchQuery
                ? `Aucun résultat ne correspond à la recherche "${searchQuery}".`
                : 'Aucun diplôme ou certification répertorié dans cette section pour le moment.'
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCredentials.map((cred) => (
              <CredentialCard
                key={cred.id}
                credential={cred}
                onViewDocument={setSelectedCredential}
              />
            ))}
          </div>
        )}

        {/* Modale de visualisation de justificatif */}
        <CredentialDocumentModal
          credential={selectedCredential}
          onClose={() => setSelectedCredential(null)}
        />
      </div>
    </div>
  )
}
