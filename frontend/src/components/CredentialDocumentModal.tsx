import { useRef, type ReactElement } from 'react'
import { createPortal } from 'react-dom'
import Icon from './Icon'
import { getDocumentType } from '../services/credentialService'
import { FocusGuard, useFocusTrap } from '../hooks/useFocusTrap'
import type { DbCredential } from '../types/database'

interface CredentialDocumentModalProps {
  credential: DbCredential | null
  onClose: () => void
}

export default function CredentialDocumentModal({
  credential,
  onClose,
}: CredentialDocumentModalProps): ReactElement | null {
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)
  const isOpen = Boolean(credential?.document_url)

  const { focusFirst, focusLast } = useFocusTrap(dialogRef, isOpen, onClose, {
    initialFocusRef: closeBtnRef,
  })

  if (!credential || !credential.document_url) return null

  const docType = getDocumentType(credential.document_url)

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="credential-modal-title"
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-md modal-backdrop-animate"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full sm:max-w-4xl max-h-[92dvh] sm:max-h-[90vh] flex flex-col rounded-t-2xl sm:rounded-xl bg-surface border-t sm:border border-line shadow-2xl overflow-hidden text-muted sheet-dialog-animate focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <FocusGuard onFocus={focusLast} />

        {/* Poignée discrète mobile */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-line" />
        </div>

        {/* En-tête du visualiseur */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-3.5 border-b border-line bg-surface shrink-0">
          <div className="min-w-0 pr-2">
            <h3
              id="credential-modal-title"
              className="text-base sm:text-lg font-semibold text-ink truncate"
            >
              {credential.title}
            </h3>
            <p className="text-xs text-muted truncate">
              {credential.issuer} · Justificatif officiel (
              {docType === 'pdf' ? 'Document PDF' : 'Image'})
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={credential.document_url}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="btn-tactile min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-md text-xs font-medium text-ink bg-paper border border-line hover:border-ink/30 transition-colors"
              title="Ouvrir dans un nouvel onglet ou télécharger"
            >
              <Icon name="download" className="size-3.5" />
              <span className="hidden sm:inline">Télécharger</span>
            </a>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              className="btn-tactile size-11 sm:size-9 rounded-md border border-line bg-paper text-muted hover:text-ink hover:border-ink/30 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Fermer le visualiseur"
            >
              <Icon name="close" className="size-4" />
            </button>
          </div>
        </div>

        {/* Zone de contenu principale */}
        <div className="flex-1 overflow-auto bg-paper min-h-[300px] max-h-[calc(90vh-140px)] flex items-center justify-center p-3 sm:p-5">
          {docType === 'pdf' ? (
            <div className="w-full h-[65vh] flex flex-col items-center">
              <iframe
                src={`${credential.document_url}#toolbar=1`}
                title={`Justificatif ${credential.title}`}
                className="w-full h-full rounded-lg border border-line bg-white shadow-inner"
              />
              <p className="mt-2.5 text-xs text-muted text-center">
                Si le document PDF ne s&apos;affiche pas directement,{' '}
                <a
                  href={credential.document_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo hover:underline font-medium"
                >
                  cliquez ici pour l&apos;ouvrir dans un nouvel onglet
                </a>
                .
              </p>
            </div>
          ) : docType === 'image' ? (
            <div className="w-full flex items-center justify-center max-h-[70vh]">
              <img
                src={credential.document_url}
                alt={`Justificatif ${credential.title} - ${credential.issuer}`}
                className="max-w-full max-h-[70vh] object-contain rounded-lg border border-line shadow-sm"
              />
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-muted">
              <p className="mb-3">Aperçu direct non disponible pour ce format de fichier.</p>
              <a
                href={credential.document_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-indigo hover:bg-indigo-hover text-indigo-fg text-xs font-medium transition-colors"
              >
                <Icon name="external" className="size-4" />
                <span>Ouvrir le justificatif</span>
              </a>
            </div>
          )}
        </div>

        {/* Pied du visualiseur avec rappel de vérification */}
        {credential.verification_url && (
          <div className="px-5 sm:px-6 py-3 pb-safe sm:pb-3 border-t border-line bg-surface flex flex-wrap items-center justify-between gap-2 text-xs text-muted shrink-0">
            <span>Une vérification en ligne est disponible auprès de l’organisme émetteur.</span>
            <a
              href={credential.verification_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-indigo font-medium hover:underline underline-offset-4 shrink-0"
            >
              <span>Vérifier en ligne</span>
              <Icon name="external" className="size-3" />
            </a>
          </div>
        )}

        <FocusGuard onFocus={focusFirst} />
      </div>
    </div>,
    document.body
  )
}
