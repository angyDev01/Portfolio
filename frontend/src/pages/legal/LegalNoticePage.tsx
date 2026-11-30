import type { ReactElement } from 'react'
import LegalPageLayout from '../../components/legal/LegalPageLayout'
import { LEGAL_CONFIG } from '../../config/legal'

export default function LegalNoticePage(): ReactElement {
  return (
    <LegalPageLayout
      title="Mentions Légales"
      subtitle="Informations obligatoires relatives à l’éditeur, l’hébergement et la propriété intellectuelle du portfolio."
      iconName="fileText"
    >
      {/* 1. Éditeur du site */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-ink flex items-center gap-2">
          <span className="text-indigo text-base font-mono font-bold">01.</span>
          Éditeur du site et responsable de publication
        </h2>
        <div className="p-5 rounded-xl bg-surface border border-line text-sm text-muted space-y-2">
          <p>
            <strong className="text-ink">Nom & prénom :</strong> {LEGAL_CONFIG.editorName}
          </p>
          <p>
            <strong className="text-ink">Activité & statut :</strong> {LEGAL_CONFIG.status}
          </p>
          <p>
            <strong className="text-ink">Localisation :</strong> {LEGAL_CONFIG.location}
          </p>
          <p>
            <strong className="text-ink">Adresse de contact électronique :</strong>{' '}
            <a
              href={`mailto:${LEGAL_CONFIG.contactEmail}`}
              className="text-indigo hover:underline font-medium"
            >
              {LEGAL_CONFIG.contactEmail}
            </a>
          </p>
          <p>
            <strong className="text-ink">Directeur de la publication :</strong> {LEGAL_CONFIG.editorName}
          </p>
        </div>
      </section>

      {/* 2. Hébergement */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-ink flex items-center gap-2">
          <span className="text-indigo text-base font-mono font-bold">02.</span>
          Prestataires d’hébergement et d’infrastructure
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="p-5 rounded-xl bg-surface border border-line space-y-2">
            <h3 className="font-semibold text-ink">Hébergement Frontend & CDN</h3>
            <p className="text-muted">
              Le site web et son interface utilisateur sont hébergés et distribués mondialement par :
            </p>
            <p className="font-medium text-ink">{LEGAL_CONFIG.hosting.frontend.name}</p>
            <p className="text-xs text-muted">{LEGAL_CONFIG.hosting.frontend.address}</p>
            <p className="text-xs">
              Site web :{' '}
              <a
                href={LEGAL_CONFIG.hosting.frontend.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo hover:underline"
              >
                {LEGAL_CONFIG.hosting.frontend.website}
              </a>
            </p>
          </div>

          <div className="p-5 rounded-xl bg-surface border border-line space-y-2">
            <h3 className="font-semibold text-ink">Base de données & Stockage Média</h3>
            <p className="text-muted">
              Les données dynamiques et les justificatifs sont stockés et sécurisés par :
            </p>
            <p className="font-medium text-ink">{LEGAL_CONFIG.hosting.backend.name}</p>
            <p className="text-xs text-muted">{LEGAL_CONFIG.hosting.backend.address}</p>
            <p className="text-xs">
              Site web :{' '}
              <a
                href={LEGAL_CONFIG.hosting.backend.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo hover:underline"
              >
                {LEGAL_CONFIG.hosting.backend.website}
              </a>
            </p>
          </div>
        </div>
      </section>

      {/* 3. Propriété intellectuelle */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-ink flex items-center gap-2">
          <span className="text-indigo text-base font-mono font-bold">03.</span>
          Propriété intellectuelle et licences
        </h2>
        <p className="text-sm text-muted leading-relaxed">
          L’ensemble des contenus originaux figurant sur ce portfolio (textes, visuels, captures de projets, logiques applicatives et éléments graphiques) est la propriété exclusive de <strong className="text-ink">{LEGAL_CONFIG.editorName}</strong>, sauf mention contraire explicite.
        </p>
        <p className="text-sm text-muted leading-relaxed">
          Toute reproduction, distribution, modification, adaptation ou publication, même partielle, de ces différents éléments est strictement interdite sans accord écrit préalable de l’auteur. Les marques, logos ou contenus appartenant à d’autres sociétés partenaires ou clientes restent leur propriété respective.
        </p>
        <p className="text-sm text-muted leading-relaxed">
          Les extraits de code source partagés publiquement sur le profil GitHub de l’éditeur sont régis par les licences open-source (notamment MIT) stipulées dans leurs dépôts correspondants.
        </p>
      </section>

      {/* 4. Crédits et technologies */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-ink flex items-center gap-2">
          <span className="text-indigo text-base font-mono font-bold">04.</span>
          Crédits et technologies employées
        </h2>
        <p className="text-sm text-muted leading-relaxed">
          Ce site a été conçu et développé sur mesure sans modèle générique clé en main :
        </p>
        <ul className="list-disc pl-5 space-y-1 text-sm text-muted">
          <li>Architecture Frontend : React 18, TypeScript, Vite.js</li>
          <li>Design System & Typographie : Tailwind CSS v4, polices Google Fonts (Bricolage Grotesque, JetBrains Mono)</li>
          <li>Icônes : bibliothèque vectorielle Lucide Icons</li>
          <li>Persistance des données & Sécurité RLS : PostgreSQL hébergé par Supabase</li>
        </ul>
      </section>
    </LegalPageLayout>
  )
}
