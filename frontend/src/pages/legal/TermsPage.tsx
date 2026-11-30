import type { ReactElement } from 'react'
import LegalPageLayout from '../../components/legal/LegalPageLayout'
import { LEGAL_CONFIG } from '../../config/legal'

export default function TermsPage(): ReactElement {
  return (
    <LegalPageLayout
      title="Conditions Générales d’Utilisation"
      subtitle="Modalités d’accès, règles de courtoisie et conditions applicables lors de la consultation et de l’utilisation de ce portfolio."
      iconName="scale"
    >
      {/* 1. Objet du service */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-ink flex items-center gap-2">
          <span className="text-indigo text-base font-mono font-bold">01.</span>
          Objet et présentation du site
        </h2>
        <p className="text-sm text-muted leading-relaxed">
          Le présent site accessible à l’adresse{' '}
          <a
            href={LEGAL_CONFIG.productionUrl}
            className="text-indigo font-medium hover:underline"
          >
            {LEGAL_CONFIG.productionUrl}
          </a>{' '}
          constitue le portfolio professionnel personnel de <strong className="text-ink">{LEGAL_CONFIG.editorName}</strong>. Il a pour vocation de présenter ses compétences techniques, ses projets informatiques, ses diplômes et certifications, ainsi que de permettre une prise de contact en vue de missions freelance, collaborations ou opportunités de recrutement.
        </p>
      </section>

      {/* 2. Accès et disponibilité */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-ink flex items-center gap-2">
          <span className="text-indigo text-base font-mono font-bold">02.</span>
          Accès au service et disponibilité
        </h2>
        <p className="text-sm text-muted leading-relaxed">
          L’accès au portfolio est gratuit et ouvert à tout internaute. L’éditeur met en œuvre tous les moyens raisonnables pour assurer une disponibilité continue et sécurisée du service, 24h/24 et 7j/7. Toutefois, l’accès peut être ponctuellement suspendu ou restreint sans préavis pour des raisons de maintenance technique, de mise à jour ou de contraintes d’hébergement.
        </p>
      </section>

      {/* 3. Règles d'utilisation des espaces interactifs */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-ink flex items-center gap-2">
          <span className="text-indigo text-base font-mono font-bold">03.</span>
          Règles de bonne conduite sur les espaces interactifs
        </h2>
        <p className="text-sm text-muted leading-relaxed">
          Les utilisateurs disposent d’outils d’interaction (formulaire de contact, sondages, commentaires sur les actualités). En utilisant ces modules, tout visiteur s’engage à respecter les règles élémentaires suivantes :
        </p>
        <div className="p-5 rounded-xl bg-surface border border-line text-sm text-muted space-y-2">
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Ne pas publier de messages à caractère injurieux, diffamatoire, discriminatoire, haineux ou incitant à la violence.</li>
            <li>Ne pas injecter de code malveillant, de liens trompeurs ou de contenu publicitaire non sollicité (spam).</li>
            <li>Ne pas tenter de contourner les mesures de sécurité ou les restrictions anti-spam mises en place.</li>
            <li>Utiliser une identité ou un pseudonyme convenable dans les messages publics.</li>
          </ul>
        </div>
        <p className="text-sm text-muted leading-relaxed">
          L’éditeur se réserve le droit de modérer, refuser ou supprimer sans préavis tout message ou commentaire qui ne respecterait pas ces conditions.
        </p>
      </section>

      {/* 4. Liens sortants */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-ink flex items-center gap-2">
          <span className="text-indigo text-base font-mono font-bold">04.</span>
          Liens hypertextes externes et ressources tierces
        </h2>
        <p className="text-sm text-muted leading-relaxed">
          Le site contient des liens vers des services externes (dépôts GitHub, démonstrations en ligne de projets déployés sur des serveurs tiers, plateformes de vérification de certificats). L’éditeur décline toute responsabilité quant au contenu, à la disponibilité ou aux politiques de confidentialité de ces sites tiers.
        </p>
      </section>

      {/* 5. Limitation de responsabilité */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-ink flex items-center gap-2">
          <span className="text-indigo text-base font-mono font-bold">05.</span>
          Limitation de responsabilité
        </h2>
        <p className="text-sm text-muted leading-relaxed">
          Les informations, présentations de projets et codes d’exemple partagés sur ce portfolio sont fournis à titre informatif et démonstratif. Malgré le soin apporté à leur exactitude, l’éditeur ne saurait être tenu responsable d’éventuelles omissions, erreurs typographiques ou de l’incompatibilité des extraits de code lorsqu’ils sont réutilisés dans un contexte applicatif tiers.
        </p>
      </section>

      {/* 6. Modification des conditions */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-ink flex items-center gap-2">
          <span className="text-indigo text-base font-mono font-bold">06.</span>
          Évolution des conditions et droit applicable
        </h2>
        <p className="text-sm text-muted leading-relaxed">
          L’éditeur se réserve la faculté de modifier à tout moment les présentes conditions afin de les adapter aux évolutions du site ou de la législation. La date de dernière mise à jour est mentionnée en haut de la page.
        </p>
        <p className="text-sm text-muted leading-relaxed">
          Tout litige relatif à l’utilisation du présent portfolio est soumis à une tentative de résolution amiable préalable avant tout recours juridictionnel.
        </p>
      </section>
    </LegalPageLayout>
  )
}
