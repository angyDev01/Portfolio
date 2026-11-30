import { useState, useEffect, useRef, type FormEvent, type ReactElement } from 'react'
import Icon from '../Icon'
import LinkInsertControl from './LinkInsertControl'
import { FocusGuard, useFocusTrap } from '../../hooks/useFocusTrap'
import type { DbSkill, SkillCategoryType } from '../../types/database'
import {
  ADMIN_BTN_PRIMARY_CLS,
  ADMIN_BTN_SECONDARY_CLS,
  ADMIN_INPUT_CLS,
  ADMIN_LABEL_CLS,
} from './AdminPrimitives'

interface SkillModalProps {
  isOpen: boolean
  onClose: () => void
  editingSkill: DbSkill | null
  onSave: (
    editingId: string | null,
    skillData: {
      name: string
      category: SkillCategoryType
      icon: string
      description?: string
      display_order: number
      is_featured: boolean
    }
  ) => Promise<boolean>
}

export default function SkillModal({
  isOpen,
  onClose,
  editingSkill,
  onSave,
}: SkillModalProps): ReactElement | null {
  const [form, setForm] = useState<{
    name: string
    category: SkillCategoryType
    icon: string
    description: string
    display_order: number
    is_featured: boolean
  }>({
    name: '',
    category: 'frontend',
    icon: 'code',
    description: '',
    display_order: 0,
    is_featured: false,
  })
  const [saving, setSaving] = useState(false)

  const modalRef = useRef<HTMLDivElement | null>(null)
  const descriptionRef = useRef<HTMLTextAreaElement | null>(null)

  const handleClose = (): void => {
    if (!saving) onClose()
  }

  const { focusFirst, focusLast } = useFocusTrap(modalRef, isOpen, handleClose)

  useEffect(() => {
    if (editingSkill) {
      setForm({
        name: editingSkill.name,
        category: editingSkill.category,
        icon: editingSkill.icon,
        description: editingSkill.description || '',
        display_order: editingSkill.display_order,
        is_featured: editingSkill.is_featured,
      })
    } else {
      setForm({
        name: '',
        category: 'frontend',
        icon: 'code',
        description: '',
        display_order: 0,
        is_featured: false,
      })
    }
  }, [editingSkill, isOpen])

  if (!isOpen) return null

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      const success = await onSave(editingSkill ? editingSkill.id : null, {
        name: form.name,
        category: form.category,
        icon: form.icon,
        description: form.description,
        display_order: form.display_order,
        is_featured: form.is_featured,
      })

      if (success) {
        onClose()
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="skill-modal-title"
      onClick={handleClose}
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/75 backdrop-blur-sm modal-backdrop-animate"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-2xl sm:rounded-2xl border border-line bg-surface p-5 sm:p-6 shadow-2xl sheet-dialog-animate focus:outline-none"
      >
        <FocusGuard onFocus={focusLast} />

        <div className="flex items-center justify-between pb-4 border-b border-line mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo/10 text-indigo">
              <Icon name="skills" className="size-4" />
            </div>
            <h3 id="skill-modal-title" className="text-base font-semibold text-ink">
              {editingSkill ? 'Modifier la compétence' : 'Ajouter une compétence'}
            </h3>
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="skill-name" className={ADMIN_LABEL_CLS}>
              Nom <span className="text-rose-500">*</span>
            </label>
            <input
              id="skill-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={ADMIN_INPUT_CLS}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="skill-category" className={ADMIN_LABEL_CLS}>
                Catégorie
              </label>
              <select
                id="skill-category"
                value={form.category}
                onChange={(e) =>
                  setForm({
                    ...form,
                    category: e.target.value.toLowerCase().trim() as SkillCategoryType,
                  })
                }
                className={ADMIN_INPUT_CLS}
              >
                <option value="frontend">Frontend</option>
                <option value="backend">Backend</option>
                <option value="tools">Outils & Méthodes</option>
                <option value="database">Base de données</option>
                <option value="devops">DevOps / Cloud</option>
                <option value="mobile">Mobile</option>
                <option value="other">Autre</option>
              </select>
            </div>

            <div>
              <label htmlFor="skill-icon" className={ADMIN_LABEL_CLS}>
                Nom icône
              </label>
              <input
                id="skill-icon"
                type="text"
                value={form.icon}
                onChange={(e) => setForm({ ...form, icon: e.target.value })}
                placeholder="code, react..."
                className={ADMIN_INPUT_CLS}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-paper border border-line">
            <div>
              <label htmlFor="skill-order" className={ADMIN_LABEL_CLS}>
                Ordre
              </label>
              <input
                id="skill-order"
                type="number"
                value={form.display_order}
                onChange={(e) =>
                  setForm({
                    ...form,
                    display_order: Number(e.target.value),
                  })
                }
                className={`${ADMIN_INPUT_CLS} bg-surface font-mono`}
              />
            </div>

            <div className="flex items-center pt-5">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                  className="size-4 rounded accent-indigo cursor-pointer"
                />
                <span>À la une</span>
              </label>
            </div>
          </div>

          <div>
            <LinkInsertControl
              label="Description (optionnelle)"
              htmlFor="skill-description"
              labelClassName="text-xs font-medium text-ink"
              fieldRef={descriptionRef}
              value={form.description}
              onChange={(nextValue) =>
                setForm((prev) => ({ ...prev, description: nextValue }))
              }
            />
            <textarea
              ref={descriptionRef}
              id="skill-description"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Brève description..."
              className={`${ADMIN_INPUT_CLS} resize-y`}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-line">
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
              disabled={saving}
              className={ADMIN_BTN_PRIMARY_CLS}
            >
              {saving ? 'Enregistrement...' : editingSkill ? 'Enregistrer' : 'Ajouter'}
            </button>
          </div>
        </form>

        <FocusGuard onFocus={focusFirst} />
      </div>
    </div>
  )
}
