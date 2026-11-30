import type { ReactElement } from 'react'
import LegalPageLayout from '../../components/legal/LegalPageLayout'
import { LEGAL_CONFIG } from '../../config/legal'

export default function PrivacyPolicyPage(): ReactElement {
  return (
    <LegalPageLayout
      title="Politique de Confidentialité"
      subtitle="Explication transparente de la gestion sobre et respectueuse de vos données personnelles lors de votre navigation sur ce portfolio."
      iconName="shield"
    >
      {/* 1. Engagement de sobriété */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-ink flex items-center gap-2">
          <span className="text-indigo text-base font-mono font-bold">01.</span>
          Engagement de sobriété et de respect de la vie privée
        </h2>
        <p className="text-sm text-muted leading-relaxed">
          En tant que développeur attaché aux bonnes pratiques du web moderne, j’applique un principe strict de <strong className="text-ink">minimisation des données</strong> :
        </p>
        <ul className="list-disc pl-5 space-y-1 text-sm text-muted">
          <li><strong>Zéro régie publicitaire :</strong> Aucun traceur commercial (Facebook Pixel, Google Ads, etc.) n’est présent sur ce site.</li>
          <li><strong>Zéro revente :</strong> Vos données ne sont ni cédées, ni louées, ni commercialisées à des tiers.</li>
          <li><strong>Chiffrement de bout en bout :</strong> Tous les échanges transitent via le protocole HTTPS sécurisé par certificat TLS.</li>
        </ul>
      </section>

      {/* 2. Données collectées et finalités */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-ink flex items-center gap-2">
          <span className="text-indigo text-base font-mono font-bold">02.</span>
          Données traitées et finalités des traitements
        </h2>

        <div className="space-y-4 text-sm">
          {/* Formulaire de contact */}
          <div className="p-5 rounded-xl bg-surface border border-line space-y-2">
            <h3 className="font-semibold text-ink">A. Formulaire de contact</h3>
            <p className="text-muted leading-relaxed">
              <strong className="text-ink">Données :</strong> Nom ou pseudo, adresse email, contenu du message.
            </p>
            <p className="text-muted leading-relaxed">
              <strong className="text-ink">Finalité :</strong> Traiter votre demande professionnelle, établir un devis ou répondre à vos propositions de collaboration.
            </p>
            <p className="text-muted leading-relaxed">
              <strong className="text-ink">Base légale :</strong> Votre consentement explicite matérialisé par l’envoi volontaire du formulaire.
            </p>
          </div>

          {/* Mesure d'audience anonyme */}
          <div className="p-5 rounded-xl bg-surface border border-line space-y-2">
            <h3 className="font-semibold text-ink">B. Mesure d’audience et statistiques journalières</h3>
            <p className="text-muted leading-relaxed">
              <strong className="text-ink">Données :</strong> Identifiant aléatoire généré côté navigateur (`visitor_id` stocké dans le navigateur), page visitée et date du jour.
            </p>
            <p className="text-muted leading-relaxed">
              <strong className="text-ink">Finalité :</strong> Connaître le volume global de consultations quotidiennes afin d’optimiser les performances du site. Ces données sont anonymes, non croisées avec d’autres plateformes et automatiquement purgées après 365 jours.
            </p>
            <p className="text-muted leading-relaxed">
              <strong className="text-ink">Exemption de consentement intrusif :</strong> Ce système ne procède à aucun profilage individuel ni empreinte d’appareil invasive.
            </p>
          </div>

          {/* Commentaires et sondages */}
          <div className="p-5 rounded-xl bg-surface border border-line space-y-2">
            <h3 className="font-semibold text-ink">C. Sondages et commentaires communautaires</h3>
            <p className="text-muted leading-relaxed">
              <strong className="text-ink">Données :</strong> Empreinte cryptographique anonymisée (SHA-256) temporaire pour éviter les votes doubles ou le spam massif de commentaires.
            </p>
            <p className="text-muted leading-relaxed">
              <strong className="text-ink">Finalité :</strong> Assurer la modération et la sincérité des interactions publiques sur le portfolio.
            </p>
          </div>

          {/* Préférences locales */}
          <div className="p-5 rounded-xl bg-surface border border-line space-y-2">
            <h3 className="font-semibold text-ink">D. Préférences d’interface (Thème sombre / clair)</h3>
            <p className="text-muted leading-relaxed">
              Le choix du thème (clair ou sombre) est mémorisé exclusivement sur votre appareil via le stockage local (`localStorage`). Aucune donnée relative à cette préférence n’est transmise à un serveur.
            </p>
          </div>

          {/* Notifications Push PWA */}
          <div className="p-5 rounded-xl bg-surface border border-line space-y-2">
            <h3 className="font-semibold text-ink">E. Notifications Web Push (optionnelles)</h3>
            <p className="text-muted leading-relaxed">
              Si vous activez volontairement les alertes de publication, seuls les identifiants techniques chiffrés fournis par votre navigateur (`endpoint`, clés `p256dh` et `auth`) sont enregistrés afin de vous notifier des nouveaux projets ou annonces. Aucun nom, e-mail ni donnée personnelle n’y est associé, et vous pouvez révoquer cet abonnement à tout moment en un clic depuis la cloche de navigation.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Durée de conservation */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-ink flex items-center gap-2">
          <span className="text-indigo text-base font-mono font-bold">03.</span>
          Durée de conservation des données
        </h2>
        <div className="p-5 rounded-xl bg-surface border border-line text-sm text-muted space-y-2">
          <p>
            <strong className="text-ink">Messages de contact :</strong> Conservés pendant le temps nécessaire à la relation commerciale (maximum 2 ans à compter du dernier contact), ou supprimés immédiatement sur simple demande.
          </p>
          <p>
            <strong className="text-ink">Statistiques de visite :</strong> Purgées automatiquement après un an (365 jours).
          </p>
          <p>
            <strong className="text-ink">Votes de sondages clos :</strong> Anonymisés et purgés selon les règles de maintenance de la base.
          </p>
        </div>
      </section>

      {/* 4. Vos droits */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-ink flex items-center gap-2">
          <span className="text-indigo text-base font-mono font-bold">04.</span>
          Vos droits et comment les exercer
        </h2>
        <p className="text-sm text-muted leading-relaxed">
          Conformément aux normes en vigueur en matière de protection des données personnelles (notamment les principes généraux du RGPD), vous disposez à tout moment d’un droit :
        </p>
        <ul className="list-disc pl-5 space-y-1 text-sm text-muted">
          <li>D’accès aux informations vous concernant ;</li>
          <li>De rectification de vos informations en cas d’inexactitude ;</li>
          <li>D’effacement définitif de vos données (droit à l’oubli) ;</li>
          <li>D’opposition ou de limitation de leur traitement.</li>
        </ul>
        <p className="text-sm text-muted leading-relaxed pt-2">
          Pour exercer l’un de ces droits, il vous suffit d’adresser un email direct à{' '}
          <a
            href={`mailto:${LEGAL_CONFIG.contactEmail}?subject=Exercice%20droit%20donnees%20personnelles`}
            className="text-indigo font-medium hover:underline"
          >
            {LEGAL_CONFIG.contactEmail}
          </a>
          . Votre demande sera traitée dans un délai maximum de 30 jours.
        </p>
      </section>
    </LegalPageLayout>
  )
}
