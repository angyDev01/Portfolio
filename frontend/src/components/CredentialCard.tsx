import type { ReactElement } from 'react'
import Icon from './Icon'
import RichText from './RichText'
import { formatCredentialPeriod, isCredentialExpired } from '../services/credentialService'
import type { DbCredential } from '../types/database'

interface CredentialCardProps {
  credential: DbCredential
  onViewDocument?: (credential: DbCredential) => void
}

const KIND_LABELS: Record<
  DbCredential['kind'],
  { label: string; badgeCls: string; icon: 'graduationCap' | 'award' | 'fileText' }
> = {
  degree: {
    label: 'Diplôme',
    badgeCls: 'bg-indigo/10 text-indigo border-indigo/25',
    icon: 'graduationCap',
  },
  certification: {
    label: 'Certification',
    badgeCls: 'bg-mango/15 text-mango-text border-mango/40',
    icon: 'award',
  },
  training: {
    label: 'Formation',
    badgeCls: 'bg-surface-elevated text-muted border-line',
    icon: 'fileText',
  },
}

export default function CredentialCard({
  credential,
  onViewDocument,
}: CredentialCardProps): ReactElement {
  const expired = isCredentialExpired(credential.expiry_date)
  const meta = KIND_LABELS[credential.kind] || KIND_LABELS.certification
  const periodText = formatCredentialPeriod(credential.issue_date, credential.expiry_date)

  return (
    <article className="group relative flex flex-col justify-between rounded-xl bg-surface border border-line hover:border-indigo/40 p-5 sm:p-6 transition-colors">
      <div>
        {/* En-tête : Badges & Statut */}
        <div className="flex items-center justify-between gap-2 mb-3.5 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.badgeCls}`}
            >
              <Icon name={meta.icon} className="size-3.5" />
              <span>{meta.label}</span>
            </span>

            {credential.is_featured && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-mango/15 text-mango-text border border-mango/35">
                <Icon name="sparkles" className="size-3" />
                <span>Mise en avant</span>
              </span>
            )}
          </div>

          {expired && (
            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/25">
              Expirée
            </span>
          )}
        </div>

        {/* Titre & Émetteur */}
        <h3 className="text-lg font-semibold text-ink group-hover:text-indigo transition-colors tracking-[-0.015em] mb-1">
          {credential.title}
        </h3>
        <p className="text-sm font-medium text-ink/85 mb-2">{credential.issuer}</p>

        {/* Période / Dates */}
        <p className="text-xs text-muted mb-3 flex items-center gap-1.5">
          <Icon name="calendar" className="size-3.5 text-indigo shrink-0" />
          <span>{periodText}</span>
        </p>

        {/* Identifiant de certificat */}
        {credential.credential_id && (
          <p className="text-[11px] text-muted mb-3 font-mono bg-paper px-2.5 py-1 rounded-md border border-line inline-block">
            ID : <span className="text-ink font-semibold">{credential.credential_id}</span>
          </p>
        )}

        {/* Description avec liens sécurisés */}
        {credential.description && (
          <div className="text-xs text-muted leading-relaxed mb-4">
            <RichText text={credential.description} openExternalInNewTab showExternalIcon />
          </div>
        )}

        {/* Compétences associées */}
        {credential.skills && credential.skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-5">
            {credential.skills.map((skill, index) => (
              <span
                key={index}
                className="text-[11px] font-medium text-muted bg-paper px-2.5 py-0.5 rounded-full border border-line"
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Actions au bas de la carte */}
      <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3 text-xs">
        {credential.document_url ? (
          <button
            type="button"
            onClick={() => onViewDocument?.(credential)}
            className="btn-tactile min-h-[36px] inline-flex items-center gap-1.5 font-medium text-indigo hover:text-indigo-hover transition-colors cursor-pointer"
          >
            <Icon name="fileText" className="size-3.5" />
            <span>Voir le justificatif</span>
          </button>
        ) : (
          <span className="text-muted/70 text-[11px] italic">Aucun document joint</span>
        )}

        {credential.verification_url && (
          <a
            href={credential.verification_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-indigo hover:underline underline-offset-4 transition-colors ml-auto"
          >
            <span>Vérifier en ligne</span>
            <Icon name="external" className="size-3" />
          </a>
        )}
      </div>
    </article>
  )
}
