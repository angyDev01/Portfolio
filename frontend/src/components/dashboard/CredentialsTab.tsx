import { useState, useMemo, type ReactElement } from 'react'
import Icon from '../Icon'
import CredentialModal from './CredentialModal'
import CredentialDocumentModal from '../CredentialDocumentModal'
import type { DbCredential, CredentialKind } from '../../types/database'
import {
  formatCredentialPeriod,
  isCredentialExpired,
  getDocumentType,
} from '../../services/credentialService'
import {
  ADMIN_BTN_PRIMARY_CLS,
  ADMIN_CARD_CLS,
  ADMIN_ICON_BTN_CLS,
  ADMIN_ICON_DANGER_BTN_CLS,
  AdminEmptyState,
  AdminSectionHeader,
  AdminToolbar,
} from './AdminPrimitives'

interface CredentialsTabProps {
  credentials: DbCredential[]
  onSaveCredential: (
    credentialData: Omit<DbCredential, 'id' | 'created_at' | 'updated_at'>,
    editingId?: string
  ) => Promise<boolean>
  onDeleteCredential: (cred: DbCredential) => void
}

const KIND_FILTERS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'Tous' },
  { id: 'degree', label: 'Diplômes' },
  { id: 'certification', label: 'Certifications' },
  { id: 'training', label: 'Formations' },
]

export default function CredentialsTab({
  credentials,
  onSaveCredential,
  onDeleteCredential,
}: CredentialsTabProps): ReactElement {
  const [modalOpen, setModalOpen] = useState<boolean>(false)
  const [editingCredential, setEditingCredential] = useState<DbCredential | null>(null)
  const [previewCredential, setPreviewCredential] = useState<DbCredential | null>(null)
  const [search, setSearch] = useState<string>('')
  const [selectedKind, setSelectedKind] = useState<string>('all')

  const openCreate = (): void => {
    setEditingCredential(null)
    setModalOpen(true)
  }

  const openEdit = (cred: DbCredential): void => {
    setEditingCredential(cred)
    setModalOpen(true)
  }

  const counts = useMemo(
    () => ({
      all: credentials.length,
      degree: credentials.filter((c) => c.kind === 'degree').length,
      certification: credentials.filter((c) => c.kind === 'certification').length,
      training: credentials.filter((c) => c.kind === 'training').length,
    }),
    [credentials]
  )

  const filteredCredentials = useMemo(() => {
    return credentials.filter((c) => {
      if (selectedKind !== 'all' && c.kind !== selectedKind) return false
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (
        c.title.toLowerCase().includes(q) ||
        c.issuer.toLowerCase().includes(q) ||
        (c.credential_id && c.credential_id.toLowerCase().includes(q)) ||
        (c.skills && c.skills.some((s) => s.toLowerCase().includes(q)))
      )
    })
  }, [credentials, selectedKind, search])

  const getKindBadge = (kind: CredentialKind) => {
    switch (kind) {
      case 'degree':
        return (
          <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo/10 text-indigo border border-indigo/25">
            Diplôme
          </span>
        )
      case 'certification':
        return (
          <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
            Certification
          </span>
        )
      case 'training':
        return (
          <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25">
            Formation
          </span>
        )
    }
  }

  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="Parcours, diplômes & certifications"
        description="Gérez vos diplômes académiques, certifications professionnelles et formations continues."
        actions={
          <button type="button" onClick={openCreate} className={ADMIN_BTN_PRIMARY_CLS}>
            <Icon name="plus" className="size-4" />
            <span>Ajouter un document</span>
          </button>
        }
      />

      <AdminToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Rechercher titre, organisme, techno..."
      >
        {KIND_FILTERS.map((f) => {
          const active = selectedKind === f.id
          const count = counts[f.id as keyof typeof counts] ?? 0
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setSelectedKind(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                active
                  ? 'bg-indigo border-indigo text-indigo-fg'
                  : 'bg-paper border-line text-muted hover:text-ink hover:bg-surface-elevated'
              }`}
            >
              <span>{f.label}</span>
              <span
                className={`ml-1.5 font-mono tabular-nums text-[11px] ${
                  active ? 'opacity-90' : 'text-muted'
                }`}
              >
                {count}
              </span>
            </button>
          )
        })}
      </AdminToolbar>

      {filteredCredentials.length === 0 ? (
        <AdminEmptyState
          icon="graduationCap"
          title="Aucun document trouvé"
          description={
            search || selectedKind !== 'all'
              ? 'Aucun résultat ne correspond à votre recherche.'
              : 'Ajoutez votre premier diplôme ou certification pour l’afficher sur le portfolio.'
          }
          actionLabel={credentials.length === 0 ? 'Ajouter un document' : undefined}
          onAction={credentials.length === 0 ? openCreate : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCredentials.map((cred) => {
            const isExpired = isCredentialExpired(cred.expiry_date)
            const docType = getDocumentType(cred.document_url)

            return (
              <article
                key={cred.id}
                className={`${ADMIN_CARD_CLS} p-5 flex flex-col justify-between hover:border-ink/25`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {getKindBadge(cred.kind)}
                      {cred.is_featured && (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-mango/15 text-mango-text dark:text-mango border border-mango/30">
                          Accueil
                        </span>
                      )}
                      {isExpired && (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-paper border border-line text-muted">
                          Expiré
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-muted">
                      #{cred.display_order}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-ink mb-0.5">{cred.title}</h3>
                  <p className="text-xs font-medium text-muted mb-1">{cred.issuer}</p>

                  <p className="text-xs font-mono text-muted mb-3">
                    {formatCredentialPeriod(cred.issue_date, cred.expiry_date)}
                  </p>

                  {cred.skills && cred.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {cred.skills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-paper border border-line text-[11px] text-muted"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 mt-3 border-t border-line">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    {cred.document_url && (
                      <button
                        type="button"
                        onClick={() => setPreviewCredential(cred)}
                        className="inline-flex items-center gap-1.5 text-indigo hover:underline font-medium cursor-pointer"
                      >
                        <Icon
                          name={docType === 'pdf' ? 'fileText' : 'image'}
                          className="size-3.5"
                        />
                        <span>Aperçu ({docType.toUpperCase()})</span>
                      </button>
                    )}
                    {cred.verification_url && (
                      <a
                        href={cred.verification_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-muted hover:text-ink"
                      >
                        <Icon name="external" className="size-3.5" />
                        <span>Vérifier</span>
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(cred)}
                      className={ADMIN_ICON_BTN_CLS}
                      title="Modifier le document"
                      aria-label={`Modifier ${cred.title}`}
                    >
                      <Icon name="pencil" className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCredential(cred)}
                      className={ADMIN_ICON_DANGER_BTN_CLS}
                      title="Supprimer le document"
                      aria-label={`Supprimer ${cred.title}`}
                    >
                      <Icon name="trash" className="size-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <CredentialModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        editingCredential={editingCredential}
        onSave={onSaveCredential}
      />

      <CredentialDocumentModal
        credential={previewCredential}
        onClose={() => setPreviewCredential(null)}
      />
    </div>
  )
}
