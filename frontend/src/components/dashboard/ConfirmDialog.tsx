import { useRef, type ReactElement } from 'react'
import Icon from '../Icon'
import { FocusGuard, useFocusTrap } from '../../hooks/useFocusTrap'
import { ADMIN_BTN_DANGER_CLS, ADMIN_BTN_PRIMARY_CLS, ADMIN_BTN_SECONDARY_CLS } from './AdminPrimitives'

export interface ConfirmDialogProps {
  isOpen: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'danger' | 'primary'
  loading?: boolean
  onConfirm: () => void | Promise<void>
  onCancel: () => void
}

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = 'Supprimer',
  cancelLabel = 'Annuler',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps): ReactElement | null {
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null)

  const handleClose = (): void => {
    if (!loading) onCancel()
  }

  const { focusFirst, focusLast } = useFocusTrap(dialogRef, isOpen, handleClose, {
    initialFocusRef: cancelBtnRef,
  })

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs modal-backdrop-animate"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
      onClick={handleClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-surface border border-line p-6 shadow-2xl modal-dialog-animate focus:outline-none"
      >
        <FocusGuard onFocus={focusLast} />

        <div className="flex items-start gap-3.5">
          <div
            className={`size-10 rounded-xl border flex items-center justify-center shrink-0 ${
              variant === 'danger'
                ? 'bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400'
                : 'bg-indigo/10 border-indigo/25 text-indigo'
            }`}
          >
            <Icon name={variant === 'danger' ? 'alert' : 'shield'} className="size-5" />
          </div>

          <div className="min-w-0 flex-1">
            <h3 id="confirm-dialog-title" className="text-base font-semibold text-ink">
              {title}
            </h3>
            <p id="confirm-dialog-desc" className="text-sm text-muted mt-1.5 leading-relaxed">
              {message}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <button
            ref={cancelBtnRef}
            type="button"
            disabled={loading}
            onClick={handleClose}
            className={ADMIN_BTN_SECONDARY_CLS}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void onConfirm()}
            className={variant === 'danger' ? ADMIN_BTN_DANGER_CLS : ADMIN_BTN_PRIMARY_CLS}
          >
            {loading ? 'Traitement...' : confirmLabel}
          </button>
        </div>

        <FocusGuard onFocus={focusFirst} />
      </div>
    </div>
  )
}
