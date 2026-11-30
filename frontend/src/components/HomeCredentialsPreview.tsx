import { useState, type ReactElement } from 'react'
import { useCredentials } from '../hooks/usePortfolioData'
import { portfolioService } from '../services/portfolioService'
import SectionHeader from './SectionHeader'
import CredentialCard from './CredentialCard'
import CredentialDocumentModal from './CredentialDocumentModal'
import type { DbCredential } from '../types/database'

export default function HomeCredentialsPreview(): ReactElement | null {
  const { credentials, loading } = useCredentials()
  const [selectedCredential, setSelectedCredential] = useState<DbCredential | null>(null)

  if (loading || credentials.length === 0) {
    return null
  }

  const previewItems = credentials.slice(0, 4)

  return (
    <section
      id="parcours"
      aria-labelledby="home-credentials-title"
      className="py-12 md:py-24 border-b border-line transition-colors"
    >
      <div className="container-custom">
        <div className="section-rail">
          <SectionHeader
            id="home-credentials-title"
            title="Diplômes & certificats"
            context="Cursus académique, certifications professionnelles et justificatifs vérifiés."
            link={{
              to: '/parcours',
              label: `Voir tout le parcours (${credentials.length})`,
              onMouseEnter: () => portfolioService.prefetch('credentials'),
            }}
          />

          <div className="min-w-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {previewItems.map((credential) => (
                <CredentialCard
                  key={credential.id}
                  credential={credential}
                  onViewDocument={setSelectedCredential}
                />
              ))}
            </div>
          </div>
        </div>

        <CredentialDocumentModal
          credential={selectedCredential}
          onClose={() => setSelectedCredential(null)}
        />
      </div>
    </section>
  )
}
