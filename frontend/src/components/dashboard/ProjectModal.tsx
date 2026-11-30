import { useState, useEffect, useRef, type FormEvent, type ReactElement } from 'react'
import Icon from '../Icon'
import LinkInsertControl from './LinkInsertControl'
import { FocusGuard, useFocusTrap } from '../../hooks/useFocusTrap'
import type { DbProject, DbSkill, ProjectStatusType, ProjectCategoryType } from '../../types/database'
import type { ProjectFormData } from '../../hooks/useDashboardData'
import {
  ADMIN_BTN_PRIMARY_CLS,
  ADMIN_BTN_SECONDARY_CLS,
  ADMIN_INPUT_CLS,
  ADMIN_LABEL_CLS,
} from './AdminPrimitives'

interface ProjectModalProps {
  isOpen: boolean
  onClose: () => void
  editingProject: DbProject | null
  skills: DbSkill[]
  saving: boolean
  onSave: (
    editingId: string | null,
    projectData: ProjectFormData,
    selectedSkills: string[],
    newCoverFile: File | null,
    notifySubscribers?: boolean
  ) => Promise<boolean>
}

export default function ProjectModal({
  isOpen,
  onClose,
  editingProject,
  skills,
  saving,
  onSave,
}: ProjectModalProps): ReactElement | null {
  const [form, setForm] = useState({
    title: '',
    slug: '',
    tagline: '',
    category: 'Full-Stack' as ProjectCategoryType,
    status: 'completed' as ProjectStatusType,
    summary: '',
    description: '',
    demo_url: '',
    repo_url: '',
    is_featured: false,
    display_order: 0,
    selectedSkills: [] as string[],
  })

  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const [notifySubscribers, setNotifySubscribers] = useState<boolean>(false)
  const modalRef = useRef<HTMLDivElement | null>(null)
  const summaryRef = useRef<HTMLTextAreaElement | null>(null)
  const descriptionRef = useRef<HTMLTextAreaElement | null>(null)

  const handleClose = (): void => {
    if (!saving) onClose()
  }

  const { focusFirst, focusLast } = useFocusTrap(modalRef, isOpen, handleClose)

  useEffect(() => {
    setNotifySubscribers(false)
    if (editingProject) {
      const existingCover =
        editingProject.cover_image_url ||
        (editingProject.images && editingProject.images[0]) ||
        ''
      setCoverPreview(existingCover || null)
      setCoverFile(null)

      const resolvedSkillIds = editingProject.skills
        .map((skillRef) => {
          const byId = skills.find((s) => s.id === skillRef)
          if (byId) return byId.id
          const byName = skills.find((s) => s.name.toLowerCase() === skillRef.toLowerCase())
          return byName?.id
        })
        .filter((id): id is string => Boolean(id))

      setForm({
        title: editingProject.title,
        slug: editingProject.slug,
        tagline: editingProject.tagline,
        category: editingProject.category,
        status: editingProject.status,
        summary: editingProject.summary,
        description: editingProject.description,
        demo_url: editingProject.demo_url || '',
        repo_url: editingProject.repo_url || '',
        is_featured: editingProject.is_featured,
        display_order: editingProject.display_order,
        selectedSkills: resolvedSkillIds,
      })
    } else {
      setCoverPreview(null)
      setCoverFile(null)
      setForm({
        title: '',
        slug: '',
        tagline: '',
        category: 'Full-Stack',
        status: 'completed',
        summary: '',
        description: '',
        demo_url: '',
        repo_url: '',
        is_featured: false,
        display_order: 0,
        selectedSkills: [],
      })
    }
  }, [editingProject, isOpen, skills])

  if (!isOpen) return null

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0]
    if (!file) return
    setCoverFile(file)
    const url = URL.createObjectURL(file)
    setCoverPreview(url)
  }

  const handleRemoveCover = (): void => {
    setCoverFile(null)
    setCoverPreview(null)
  }

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    const success = await onSave(
      editingProject ? editingProject.id : null,
      {
        title: form.title.trim(),
        slug: form.slug.trim() || form.title.toLowerCase().replace(/\s+/g, '-'),
        tagline: form.tagline.trim(),
        category: form.category,
        status: form.status,
        summary: form.summary.trim(),
        description: form.description.trim(),
        cover_image_url: coverPreview,
        demo_url: form.demo_url.trim() || null,
        repo_url: form.repo_url.trim() || null,
        is_featured: form.is_featured,
        display_order: Number(form.display_order) || 0,
      },
      form.selectedSkills,
      coverFile,
      notifySubscribers
    )

    if (success) {
      onClose()
    }
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/75 backdrop-blur-sm modal-backdrop-animate"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={handleClose}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-surface border border-line rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col max-h-[92vh] sm:max-h-[90vh] overflow-hidden sheet-dialog-animate focus:outline-none"
      >
        <FocusGuard onFocus={focusLast} />

        {/* En-tête */}
        <div className="px-5 sm:px-6 py-4 border-b border-line flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-lg bg-indigo/10 text-indigo shrink-0">
              <Icon name="projects" className="size-4" />
            </div>
            <div className="min-w-0">
              <h3 id="project-modal-title" className="text-base sm:text-lg font-semibold text-ink truncate">
                {editingProject ? 'Modifier le projet' : 'Nouveau projet'}
              </h3>
              <p className="text-xs text-muted truncate">
                {editingProject
                  ? editingProject.title
                  : 'Renseignez les détails et importez une capture 16:9.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleClose}
            className="btn-tactile size-9 rounded-lg flex items-center justify-center text-muted hover:text-ink hover:bg-surface-elevated transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Fermer la fenêtre"
          >
            <Icon name="close" className="size-4" />
          </button>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 overscroll-contain">
            {/* Capture / Image */}
            <div>
              <label className={ADMIN_LABEL_CLS}>
                Capture d’écran / Photo du projet <span className="text-rose-500">*</span>
              </label>
              <p className="text-xs text-muted mb-2">
                Format 16:9 recommandé : 1280 × 720 px ou 1920 × 1080 px (JPG, PNG, WebP, AVIF · 5 Mo max).
              </p>

              {coverPreview ? (
                <div className="space-y-2">
                  <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-line bg-paper">
                    <img
                      src={coverPreview}
                      alt="Aperçu du projet"
                      className="w-full h-full object-contain object-center"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-black/75 text-white text-[11px] font-mono">
                      Aperçu 16:9
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="btn-tactile cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-paper hover:bg-surface-elevated border border-line text-ink text-xs font-medium transition-colors">
                      <Icon name="image" className="size-3.5 text-indigo" />
                      <span>Changer la capture</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleRemoveCover}
                      className="px-3 py-1.5 rounded-lg border border-line hover:bg-rose-500/10 hover:border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-medium transition-colors cursor-pointer"
                    >
                      Retirer la capture
                    </button>
                  </div>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-line hover:border-indigo rounded-xl cursor-pointer bg-paper/60 hover:bg-indigo/5 transition-colors p-4 text-center group">
                  <div className="size-10 rounded-full bg-indigo/10 text-indigo flex items-center justify-center mb-2">
                    <Icon name="image" className="size-5" />
                  </div>
                  <span className="text-xs font-medium text-ink">
                    Importer une capture ou photo du projet
                  </span>
                  <span className="text-[11px] text-muted mt-0.5">
                    PNG, JPG, WebP ou AVIF · 5 Mo max
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {/* Titre & Slug */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="project-title" className={ADMIN_LABEL_CLS}>
                  Titre du projet <span className="text-rose-500">*</span>
                </label>
                <input
                  id="project-title"
                  type="text"
                  required
                  placeholder="Ex. Portfolio SaaS v2"
                  value={form.title}
                  onChange={(e) => {
                    const val = e.target.value
                    setForm({
                      ...form,
                      title: val,
                      slug:
                        !editingProject && !form.slug
                          ? val
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, '-')
                            .replace(/^-|-$/g, '')
                          : form.slug,
                    })
                  }}
                  className={ADMIN_INPUT_CLS}
                />
              </div>

              <div>
                <label htmlFor="project-slug" className={ADMIN_LABEL_CLS}>
                  Slug (URL unique) <span className="text-rose-500">*</span>
                </label>
                <input
                  id="project-slug"
                  type="text"
                  required
                  placeholder="Ex. portfolio-saas-v2"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  className={`${ADMIN_INPUT_CLS} font-mono text-xs`}
                />
              </div>
            </div>

            {/* Tagline */}
            <div>
              <label htmlFor="project-tagline" className={ADMIN_LABEL_CLS}>
                Accroche concise <span className="text-rose-500">*</span>
              </label>
              <input
                id="project-tagline"
                type="text"
                required
                placeholder="Ex. Application web moderne full-stack"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className={ADMIN_INPUT_CLS}
              />
            </div>

            {/* Catégorie & Statut */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="project-category" className={ADMIN_LABEL_CLS}>
                  Catégorie
                </label>
                <select
                  id="project-category"
                  value={form.category}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      category: e.target.value as ProjectCategoryType,
                    })
                  }
                  className={ADMIN_INPUT_CLS}
                >
                  <option value="Full-Stack">Full-Stack</option>
                  <option value="Frontend">Frontend</option>
                  <option value="APIs">APIs & Backend</option>
                </select>
              </div>

              <div>
                <label htmlFor="project-status" className={ADMIN_LABEL_CLS}>
                  Statut du projet
                </label>
                <select
                  id="project-status"
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as ProjectStatusType,
                    })
                  }
                  className={ADMIN_INPUT_CLS}
                >
                  <option value="completed">Terminé</option>
                  <option value="in_progress">En cours</option>
                </select>
              </div>
            </div>

            {/* Résumé */}
            <div>
              <LinkInsertControl
                label="Résumé de la carte"
                htmlFor="project-summary"
                required
                labelClassName="text-xs font-medium text-ink"
                fieldRef={summaryRef}
                value={form.summary}
                onChange={(nextValue) =>
                  setForm((prev) => ({ ...prev, summary: nextValue }))
                }
              />
              <textarea
                ref={summaryRef}
                id="project-summary"
                rows={2}
                required
                placeholder="Court paragraphe d'aperçu visible sur le catalogue..."
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                className={ADMIN_INPUT_CLS}
              />
            </div>

            {/* Description complète */}
            <div>
              <LinkInsertControl
                label="Description complète (optionnel)"
                htmlFor="project-description"
                labelClassName="text-xs font-medium text-ink"
                fieldRef={descriptionRef}
                value={form.description}
                onChange={(nextValue) =>
                  setForm((prev) => ({ ...prev, description: nextValue }))
                }
              />
              <textarea
                ref={descriptionRef}
                id="project-description"
                rows={3}
                placeholder="Détails techniques, choix d'architecture, défis relevés..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className={ADMIN_INPUT_CLS}
              />
            </div>

            {/* URLs Démo & Code */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="project-demo" className={ADMIN_LABEL_CLS}>
                  URL Démo en ligne
                </label>
                <input
                  id="project-demo"
                  type="url"
                  placeholder="https://..."
                  value={form.demo_url}
                  onChange={(e) => setForm({ ...form, demo_url: e.target.value })}
                  className={`${ADMIN_INPUT_CLS} font-mono text-xs`}
                />
              </div>

              <div>
                <label htmlFor="project-repo" className={ADMIN_LABEL_CLS}>
                  URL Dépôt GitHub
                </label>
                <input
                  id="project-repo"
                  type="url"
                  placeholder="https://github.com/..."
                  value={form.repo_url}
                  onChange={(e) => setForm({ ...form, repo_url: e.target.value })}
                  className={`${ADMIN_INPUT_CLS} font-mono text-xs`}
                />
              </div>
            </div>

            {/* Ordre & À la une */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3.5 rounded-xl bg-paper border border-line">
              <div>
                <label htmlFor="project-order" className={ADMIN_LABEL_CLS}>
                  Ordre d’affichage
                </label>
                <input
                  id="project-order"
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

              <div className="flex items-center sm:pt-5">
                <label className="flex items-center gap-2.5 cursor-pointer text-xs font-medium text-ink select-none">
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                    className="size-4 rounded accent-indigo cursor-pointer"
                  />
                  <span>Mettre à la une (projet vedette)</span>
                </label>
              </div>
            </div>

            {/* Notification Push PWA */}
            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-line bg-paper cursor-pointer text-xs font-medium text-ink select-none">
              <input
                type="checkbox"
                checked={notifySubscribers}
                onChange={(e) => setNotifySubscribers(e.target.checked)}
                className="size-4 rounded accent-indigo cursor-pointer"
              />
              <Icon name="bell" className="size-3.5 text-indigo shrink-0" />
              <span>Notifier les abonnés PWA lors de l’enregistrement</span>
            </label>

            {/* Technologies & Compétences */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-ink">
                  Technologies & compétences
                </span>
                <span className="text-[11px] font-mono tabular-nums text-muted">
                  {form.selectedSkills.length} sélectionnée(s)
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2.5 rounded-xl bg-paper border border-line">
                {skills.map((s) => {
                  const isSel = form.selectedSkills.includes(s.id)
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setForm({
                          ...form,
                          selectedSkills: isSel
                            ? form.selectedSkills.filter((x) => x !== s.id)
                            : [...form.selectedSkills, s.id],
                        })
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${isSel
                        ? 'bg-indigo text-indigo-fg'
                        : 'bg-surface border border-line text-muted hover:text-ink'
                        }`}
                    >
                      {isSel ? '✓ ' : ''}
                      {s.name}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-5 sm:px-6 py-4 border-t border-line flex items-center justify-end gap-2.5 shrink-0 bg-paper/60">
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
              {saving && (
                <span className="size-3.5 border-2 border-indigo-fg/30 border-t-indigo-fg rounded-full animate-spin" />
              )}
              <span>{editingProject ? 'Enregistrer' : 'Créer le projet'}</span>
            </button>
          </div>
        </form>

        <FocusGuard onFocus={focusFirst} />
      </div>
    </div>
  )
}
