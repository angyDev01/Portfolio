import { useEffect, useRef, useState, type FormEvent, type ReactElement } from 'react'
import Icon from '../Icon'
import LinkInsertControl from './LinkInsertControl'
import { FocusGuard, useFocusTrap } from '../../hooks/useFocusTrap'
import {
  MAX_POLL_OPTIONS,
  MIN_POLL_OPTIONS,
  type CreatePollInput,
} from '../../services/pollService'
import { fromDatetimeLocalValue } from '../../utils/dateTime'
import {
  ADMIN_BTN_PRIMARY_CLS,
  ADMIN_BTN_SECONDARY_CLS,
  ADMIN_INPUT_CLS,
  ADMIN_LABEL_CLS,
} from './AdminPrimitives'

interface PollModalProps {
  isOpen: boolean
  saving: boolean
  onClose: () => void
  onCreatePoll: (input: CreatePollInput) => Promise<boolean>
}

export default function PollModal({
  isOpen,
  saving,
  onClose,
  onCreatePoll,
}: PollModalProps): ReactElement | null {
  const [question, setQuestion] = useState('')
  const [description, setDescription] = useState('')
  const [closesAt, setClosesAt] = useState('')
  const [options, setOptions] = useState<string[]>(['', ''])
  const [formError, setFormError] = useState<string | null>(null)

  const modalRef = useRef<HTMLDivElement | null>(null)
  const descriptionRef = useRef<HTMLTextAreaElement | null>(null)

  const handleClose = (): void => {
    if (!saving) onClose()
  }

  const { focusFirst, focusLast } = useFocusTrap(modalRef, isOpen, handleClose)

  useEffect(() => {
    if (!isOpen) return
    setQuestion('')
    setDescription('')
    setClosesAt('')
    setOptions(['', ''])
    setFormError(null)
  }, [isOpen])

  if (!isOpen) return null

  const handleOptionChange = (index: number, value: string): void => {
    setOptions((prev) => prev.map((opt, i) => (i === index ? value : opt)))
  }

  const handleAddOption = (): void => {
    setOptions((prev) => (prev.length >= MAX_POLL_OPTIONS ? prev : [...prev, '']))
  }

  const handleRemoveOption = (index: number): void => {
    setOptions((prev) =>
      prev.length <= MIN_POLL_OPTIONS ? prev : prev.filter((_, i) => i !== index)
    )
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    if (saving) return

    const trimmedQuestion = question.trim()
    const cleanedOptions = options.map((opt) => opt.trim()).filter(Boolean)

    if (!trimmedQuestion) {
      setFormError('La question du sondage est obligatoire.')
      return
    }
    if (cleanedOptions.length < MIN_POLL_OPTIONS) {
      setFormError(`Renseignez au moins ${MIN_POLL_OPTIONS} choix de réponse.`)
      return
    }

    setFormError(null)

    const ok = await onCreatePoll({
      question: trimmedQuestion,
      description: description.trim() || null,
      closes_at: fromDatetimeLocalValue(closesAt),
      options: cleanedOptions,
    })

    if (ok) {
      onClose()
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="poll-modal-title"
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/75 backdrop-blur-sm modal-backdrop-animate"
      onClick={handleClose}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="relative w-full max-w-xl rounded-t-2xl sm:rounded-2xl border border-line bg-surface shadow-2xl max-h-[92vh] sm:max-h-[90vh] flex flex-col overflow-hidden sheet-dialog-animate focus:outline-none"
        onClick={(event) => event.stopPropagation()}
      >
        <FocusGuard onFocus={focusLast} />

        {/* Header sticky */}
        <div className="shrink-0 flex items-center justify-between px-5 sm:px-6 py-4 border-b border-line">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-lg bg-indigo/10 text-indigo shrink-0">
              <Icon name="analytics" className="size-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="poll-modal-title"
                className="text-base sm:text-lg font-semibold text-ink truncate"
              >
                Nouveau sondage
              </h2>
              <p className="text-xs text-muted truncate">
                Collectez l’avis de vos visiteurs ({MIN_POLL_OPTIONS} à {MAX_POLL_OPTIONS} choix).
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleClose}
            aria-label="Fermer la fenêtre"
            className="btn-tactile size-9 rounded-lg flex items-center justify-center text-muted hover:text-ink hover:bg-surface-elevated transition-colors cursor-pointer disabled:opacity-50"
          >
            <Icon name="close" className="size-4" />
          </button>
        </div>

        {/* Body scrollable */}
        <form
          id="poll-modal-form"
          onSubmit={(event) => void handleSubmit(event)}
          className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5"
        >
          {formError && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-600 dark:text-rose-400">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="poll-question" className={ADMIN_LABEL_CLS}>
              Question <span className="text-rose-500">*</span>
            </label>
            <input
              id="poll-question"
              type="text"
              required
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ex. Quel sujet technique souhaitez-vous approfondir ?"
              className={ADMIN_INPUT_CLS}
            />
          </div>

          <div>
            <LinkInsertControl
              label="Contexte (optionnel)"
              htmlFor="poll-description"
              labelClassName="text-xs font-medium text-ink"
              fieldRef={descriptionRef}
              value={description}
              onChange={setDescription}
            />
            <textarea
              ref={descriptionRef}
              id="poll-description"
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Ajoutez quelques précisions pour aider au vote..."
              className={`${ADMIN_INPUT_CLS} resize-y`}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-ink">
                Options de réponse ({options.length}/{MAX_POLL_OPTIONS})
              </span>
              {options.length < MAX_POLL_OPTIONS && (
                <button
                  type="button"
                  onClick={handleAddOption}
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo hover:underline cursor-pointer"
                >
                  <Icon name="plus" className="size-3.5" />
                  <span>Ajouter un choix</span>
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {options.map((opt, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="text-xs font-mono tabular-nums text-muted w-5 text-right shrink-0">
                    {index + 1}.
                  </span>
                  <input
                    type="text"
                    required={index < MIN_POLL_OPTIONS}
                    value={opt}
                    onChange={(event) => handleOptionChange(index, event.target.value)}
                    placeholder={`Option ${index + 1}`}
                    aria-label={`Option ${index + 1}`}
                    className={ADMIN_INPUT_CLS}
                  />
                  {options.length > MIN_POLL_OPTIONS && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(index)}
                      aria-label={`Supprimer l’option ${index + 1}`}
                      className="p-2 rounded-lg text-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                    >
                      <Icon name="trash" className="size-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="poll-closes-at" className={ADMIN_LABEL_CLS}>
              Date de clôture automatique (optionnel)
            </label>
            <input
              id="poll-closes-at"
              type="datetime-local"
              value={closesAt}
              onChange={(event) => setClosesAt(event.target.value)}
              className={ADMIN_INPUT_CLS}
            />
          </div>
        </form>

        {/* Footer sticky */}
        <div className="shrink-0 flex items-center justify-end gap-2.5 px-5 sm:px-6 py-4 border-t border-line bg-paper/60">
          <button
            type="button"
            disabled={saving}
            onClick={handleClose}
            className={ADMIN_BTN_SECONDARY_CLS}
          >
            Annuler
          </button>
          <button
            type="submit"
            form="poll-modal-form"
            disabled={saving}
            className={ADMIN_BTN_PRIMARY_CLS}
          >
            {saving ? 'Publication...' : 'Publier le sondage'}
          </button>
        </div>

        <FocusGuard onFocus={focusFirst} />
      </div>
    </div>
  )
}
