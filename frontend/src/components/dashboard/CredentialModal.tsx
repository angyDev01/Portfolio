import { useState, useEffect, useRef, type FormEvent, type ReactElement } from 'react'
import Icon from '../Icon'
import LinkInsertControl from './LinkInsertControl'
import type { DbCredential, CredentialKind } from '../../types/database'
import { portfolioService } from '../../services/portfolioService'
import { getDocumentType } from '../../services/credentialService'
import { FocusGuard, useFocusTrap } from '../../hooks/useFocusTrap'
import {
  ADMIN_BTN_PRIMARY_CLS,
  ADMIN_BTN_SECONDARY_CLS,
  ADMIN_INPUT_CLS,
  ADMIN_LABEL_CLS,
} from './AdminPrimitives'

interface CredentialModalProps {
  isOpen: boolean
  onClose: () => void
  editingCredential: DbCredential | null
  onSave: (
    credentialData: Omit<DbCredential, 'id' | 'created_at' | 'updated_at'>,
    editingId?: string
  ) => Promise<boolean>
}

const KIND_OPTIONS: Array<{ value: CredentialKind; label: string }> = [
  { value: 'degree', label: 'Diplôme académique' },
  { value: 'certification', label: 'Certification professionnelle' },
  { value: 'training', label: 'Formation continue' },
]

export default function CredentialModal({
  isOpen,
  onClose,
  editingCredential,
  onSave,
}: CredentialModalProps): ReactElement | null {
  const [form, setForm] = useState<{
    kind: CredentialKind
    title: string
    issuer: string
    issue_date: string
    expiry_date: string
    credential_id: string
    verification_url: string
    document_url: string
    skillsInput: string
    description: string
    display_order: number
    is_featured: boolean
  }>({
    kind: 'certification',
    title: '',
    issuer: '',
    issue_date: '',
    expiry_date: '',
    credential_id: '',
    verification_url: '',
    document_url: '',
    skillsInput: '',
    description: '',
    display_order: 0,
    is_featured: false,
  })

  const [documentFile, setDocumentFile] = useState<File | null>(null)
  const [filePreviewName, setFilePreviewName] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState<boolean>(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const modalRef = useRef<HTMLDivElement | null>(null)
  const descriptionRef = useRef<HTMLTextAreaElement | null>(null)

  const handleClose = (): void => {
    if (!isUploading) onClose()
  }

  const { focusFirst, focusLast } = useFocusTrap(modalRef, isOpen, handleClose)

  useEffect(() => {
    if (editingCredential) {
      setForm({
        kind: editingCredential.kind,
        title: editingCredential.title,
        issuer: editingCredential.issuer,
        issue_date: editingCredential.issue_date,
        expiry_date: editingCredential.expiry_date || '',
        credential_id: editingCredential.credential_id || '',
        verification_url: editingCredential.verification_url || '',
        document_url: editingCredential.document_url || '',
        skillsInput: Array.isArray(editingCredential.skills)
          ? editingCredential.skills.join(', ')
          : '',
        description: editingCredential.description || '',
        display_order: editingCredential.display_order ?? 0,
        is_featured: editingCredential.is_featured ?? false,
      })
      setDocumentFile(null)
      setFilePreviewName(null)
      setErrorMsg(null)
    } else {
      setForm({
        kind: 'certification',
        title: '',
        issuer: '',
        issue_date: '',
        expiry_date: '',
        credential_id: '',
        verification_url: '',
        document_url: '',
        skillsInput: '',
        description: '',
        display_order: 0,
        is_featured: false,
      })
      setDocumentFile(null)
      setFilePreviewName(null)
      setErrorMsg(null)
    }
  }, [editingCredential, isOpen])

  if (!isOpen) return null

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0]
    if (!file) return

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    const isImg = file.type.startsWith('image/')
    if (!isPdf && !isImg) {
      setErrorMsg('Veuillez sélectionner un fichier PDF ou une image (JPEG, PNG, WebP).')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Le fichier ne doit pas dépasser 5 Mo.')
      return
    }

    setErrorMsg(null)
    setDocumentFile(file)
    setFilePreviewName(file.name)
  }

  const handleRemoveExistingDocument = (): void => {
    setForm((prev) => ({ ...prev, document_url: '' }))
    setDocumentFile(null)
    setFilePreviewName(null)
  }

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    setErrorMsg(null)

    if (!form.title.trim()) {
      setErrorMsg('Le titre est requis.')
      return
    }
    if (!form.issuer.trim()) {
      setErrorMsg('L’organisme émetteur est requis.')
      return
    }
    if (!form.issue_date) {
      setErrorMsg('La date d’obtention est requise.')
      return
    }

    if (form.expiry_date && form.expiry_date < form.issue_date) {
      setErrorMsg('La date d’expiration ne peut pas être antérieure à la date d’obtention.')
      return
    }

    let finalDocumentUrl = form.document_url

    if (documentFile) {
      setIsUploading(true)
      const uploadRes = await portfolioService.uploadMedia(documentFile, 'credentials')
      setIsUploading(false)

      if (!uploadRes.ok || !uploadRes.url) {
        setErrorMsg(uploadRes.error || 'Erreur lors du téléversement du justificatif.')
        return
      }
      finalDocumentUrl = uploadRes.url
    }

    const skillsArray = form.skillsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const payload: Omit<DbCredential, 'id' | 'created_at' | 'updated_at'> = {
      kind: form.kind,
      title: form.title.trim(),
      issuer: form.issuer.trim(),
      issue_date: form.issue_date,
      expiry_date: form.expiry_date || null,
      credential_id: form.credential_id.trim() || null,
      verification_url: form.verification_url.trim() || null,
      document_url: finalDocumentUrl || null,
      skills: skillsArray,
      description: form.description.trim() || null,
      display_order: Number(form.display_order) || 0,
      is_featured: form.is_featured,
    }

    const success = await onSave(payload, editingCredential?.id)
    if (success) {
      onClose()
    }
  }

  const docType = getDocumentType(form.document_url)

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/75 backdrop-blur-sm modal-backdrop-animate"
      role="dialog"
      aria-modal="true"
      aria-labelledby="credential-modal-title"
      onClick={handleClose}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-t-2xl sm:rounded-2xl border border-line bg-surface shadow-2xl max-h-[92vh] sm:max-h-[90vh] flex flex-col overflow-hidden sheet-dialog-animate focus:outline-none"
      >
        <FocusGuard onFocus={focusLast} />

        {/* En-tête */}
        <div className="px-5 sm:px-6 py-4 border-b border-line flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-lg bg-indigo/10 text-indigo shrink-0">
              <Icon name="graduationCap" className="size-4" />
            </div>
            <div className="min-w-0">
              <h3 id="credential-modal-title" className="text-base sm:text-lg font-semibold text-ink truncate">
                {editingCredential ? 'Modifier le document' : 'Ajouter un diplôme ou une certification'}
              </h3>
              <p className="text-xs text-muted truncate">
                Diplômes académiques, certifications professionnelles et formations.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isUploading}
            onClick={handleClose}
            aria-label="Fermer la fenêtre"
            className="btn-tactile size-9 rounded-lg flex items-center justify-center text-muted hover:text-ink hover:bg-surface-elevated transition-colors cursor-pointer disabled:opacity-50"
          >
            <Icon name="close" className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-600 dark:text-rose-400">
                {errorMsg}
              </div>
            )}

            {/* Type de document */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {KIND_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={`flex items-center justify-center gap-2 p-2.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                    form.kind === opt.value
                      ? 'border-indigo bg-indigo/10 text-indigo'
                      : 'border-line bg-paper text-muted hover:text-ink'
                  }`}
                >
                  <input
                    type="radio"
                    name="kind"
                    value={opt.value}
                    checked={form.kind === opt.value}
                    onChange={() => setForm((p) => ({ ...p, kind: opt.value }))}
                    className="sr-only"
                  />
                  <span className="truncate">{opt.label}</span>
                </label>
              ))}
            </div>

            {/* Titre & Émetteur */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cred-title" className={ADMIN_LABEL_CLS}>
                  Intitulé <span className="text-rose-500">*</span>
                </label>
                <input
                  id="cred-title"
                  type="text"
                  required
                  placeholder="Ex. Licence Informatique, AWS Solutions Architect"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  className={ADMIN_INPUT_CLS}
                />
              </div>
              <div>
                <label htmlFor="cred-issuer" className={ADMIN_LABEL_CLS}>
                  Organisme émetteur <span className="text-rose-500">*</span>
                </label>
                <input
                  id="cred-issuer"
                  type="text"
                  required
                  placeholder="Ex. Université Virtuelle, Coursera, Meta"
                  value={form.issuer}
                  onChange={(e) => setForm((p) => ({ ...p, issuer: e.target.value }))}
                  className={ADMIN_INPUT_CLS}
                />
              </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cred-issue-date" className={ADMIN_LABEL_CLS}>
                  Date d’obtention <span className="text-rose-500">*</span>
                </label>
                <input
                  id="cred-issue-date"
                  type="date"
                  required
                  value={form.issue_date}
                  onChange={(e) => setForm((p) => ({ ...p, issue_date: e.target.value }))}
                  className={ADMIN_INPUT_CLS}
                />
              </div>
              <div>
                <label htmlFor="cred-expiry-date" className={ADMIN_LABEL_CLS}>
                  Date d’expiration (optionnelle)
                </label>
                <input
                  id="cred-expiry-date"
                  type="date"
                  value={form.expiry_date}
                  onChange={(e) => setForm((p) => ({ ...p, expiry_date: e.target.value }))}
                  className={ADMIN_INPUT_CLS}
                />
              </div>
            </div>

            {/* Identifiant & URL de vérification */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cred-id" className={ADMIN_LABEL_CLS}>
                  Identifiant du certificat / diplôme
                </label>
                <input
                  id="cred-id"
                  type="text"
                  placeholder="Ex. CERT-12345678"
                  value={form.credential_id}
                  onChange={(e) => setForm((p) => ({ ...p, credential_id: e.target.value }))}
                  className={`${ADMIN_INPUT_CLS} font-mono text-xs`}
                />
              </div>
              <div>
                <label htmlFor="cred-verify" className={ADMIN_LABEL_CLS}>
                  Lien public de vérification (URL)
                </label>
                <input
                  id="cred-verify"
                  type="url"
                  placeholder="https://coursera.org/verify/..."
                  value={form.verification_url}
                  onChange={(e) => setForm((p) => ({ ...p, verification_url: e.target.value }))}
                  className={`${ADMIN_INPUT_CLS} font-mono text-xs`}
                />
              </div>
            </div>

            {/* Justificatif (PDF ou Image) */}
            <div className="p-3.5 rounded-xl border border-dashed border-line bg-paper/60 space-y-2">
              <span className="block text-xs font-medium text-ink">
                Justificatif / Certificat (PDF ou image, max 5 Mo)
              </span>

              {form.document_url && !documentFile ? (
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface border border-line">
                  <div className="flex items-center gap-2 text-xs truncate">
                    <Icon
                      name={docType === 'pdf' ? 'fileText' : 'image'}
                      className="size-4 text-indigo shrink-0"
                    />
                    <span className="truncate font-mono text-ink">
                      Justificatif enregistré ({docType.toUpperCase()})
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <a
                      href={form.document_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-indigo hover:underline inline-flex items-center gap-1"
                    >
                      Voir <Icon name="external" className="size-3" />
                    </a>
                    <button
                      type="button"
                      onClick={handleRemoveExistingDocument}
                      className="text-xs text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              ) : documentFile ? (
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-indigo/8 border border-indigo/25">
                  <div className="flex items-center gap-2 text-xs truncate">
                    <Icon name="checkCircle" className="size-4 text-emerald-600 shrink-0" />
                    <span className="truncate font-mono text-ink">
                      {filePreviewName} ({Math.round(documentFile.size / 1024)} Ko)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDocumentFile(null)
                      setFilePreviewName(null)
                    }}
                    className="text-xs text-rose-600 dark:text-rose-400 hover:underline cursor-pointer shrink-0"
                  >
                    Annuler
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center p-4 rounded-lg bg-surface border border-line hover:border-indigo transition-colors cursor-pointer text-center">
                  <Icon name="download" className="size-5 text-indigo mb-1 rotate-180" />
                  <span className="text-xs font-medium text-ink">
                    Sélectionner un document (PDF ou image)
                  </span>
                  <span className="text-[11px] text-muted mt-0.5">
                    Format PDF, JPG, PNG, WebP ou AVIF · 5 Mo max
                  </span>
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              )}
            </div>

            {/* Compétences associées */}
            <div>
              <label htmlFor="cred-skills" className={ADMIN_LABEL_CLS}>
                Compétences validées (séparées par des virgules)
              </label>
              <input
                id="cred-skills"
                type="text"
                placeholder="Ex. React, TypeScript, Architecture logicielle, PostgreSQL"
                value={form.skillsInput}
                onChange={(e) => setForm((p) => ({ ...p, skillsInput: e.target.value }))}
                className={ADMIN_INPUT_CLS}
              />
            </div>

            {/* Description & apprentissages */}
            <div>
              <LinkInsertControl
                label="Description & acquis (liens cliquables supportés)"
                htmlFor="credential-description"
                labelClassName="text-xs font-medium text-ink"
                fieldRef={descriptionRef}
                value={form.description}
                onChange={(nextVal) => setForm((p) => ({ ...p, description: nextVal }))}
              />
              <textarea
                id="credential-description"
                ref={descriptionRef}
                rows={3}
                placeholder="Détail du programme, mention d'honneur ou compétences clés acquises..."
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                className={ADMIN_INPUT_CLS}
              />
            </div>

            {/* Ordre & En vedette */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-3.5 rounded-xl bg-paper border border-line">
              <div className="flex items-center gap-3">
                <label htmlFor="cred-order" className="text-xs font-medium text-ink">
                  Ordre d’affichage :
                </label>
                <input
                  id="cred-order"
                  type="number"
                  value={form.display_order}
                  onChange={(e) => setForm((p) => ({ ...p, display_order: Number(e.target.value) }))}
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-line bg-surface text-xs text-ink font-mono text-center focus:outline-none focus:border-indigo"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) => setForm((p) => ({ ...p, is_featured: e.target.checked }))}
                  className="size-4 accent-indigo rounded-sm cursor-pointer"
                />
                <span className="text-xs font-medium text-ink">
                  Mettre en avant sur la page d’accueil (Top 3)
                </span>
              </label>
            </div>
          </div>

          {/* Actions */}
          <div className="px-5 sm:px-6 py-4 border-t border-line flex items-center justify-end gap-2.5 shrink-0 bg-paper/60">
            <button
              type="button"
              onClick={handleClose}
              disabled={isUploading}
              className={ADMIN_BTN_SECONDARY_CLS}
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isUploading}
              className={ADMIN_BTN_PRIMARY_CLS}
            >
              {isUploading ? (
                <>
                  <Icon name="refresh" className="size-4 animate-spin" />
                  <span>Téléversement...</span>
                </>
              ) : (
                <span>{editingCredential ? 'Enregistrer' : 'Ajouter au parcours'}</span>
              )}
            </button>
          </div>
        </form>

        <FocusGuard onFocus={focusFirst} />
      </div>
    </div>
  )
}
