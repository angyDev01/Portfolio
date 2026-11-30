import { useState, useMemo, type ReactElement } from 'react'
import Icon from '../Icon'
import ShareButton from '../ShareButton'
import ProjectModal from './ProjectModal'
import { stripRichLinks } from '../../utils/richText'
import type { DbProject, DbSkill } from '../../types/database'
import type { ProjectFormData } from '../../hooks/useDashboardData'
import {
  ADMIN_BTN_PRIMARY_CLS,
  ADMIN_CARD_CLS,
  ADMIN_ICON_BTN_CLS,
  ADMIN_ICON_DANGER_BTN_CLS,
  ADMIN_SELECT_CLS,
  AdminEmptyState,
  AdminSectionHeader,
  AdminToolbar,
} from './AdminPrimitives'

interface ProjectsTabProps {
  projects: DbProject[]
  skills: DbSkill[]
  savingProject: boolean
  onSaveProject: (
    editingId: string | null,
    projectData: ProjectFormData,
    selectedSkills: string[],
    newCoverFile: File | null,
    notifySubscribers?: boolean
  ) => Promise<boolean>
  onDeleteProject: (p: DbProject) => void
}

export default function ProjectsTab({
  projects,
  skills,
  savingProject,
  onSaveProject,
  onDeleteProject,
}: ProjectsTabProps): ReactElement {
  const [modalOpen, setModalOpen] = useState<boolean>(false)
  const [editingProject, setEditingProject] = useState<DbProject | null>(null)

  const [search, setSearch] = useState<string>('')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')

  const openCreate = (): void => {
    setEditingProject(null)
    setModalOpen(true)
  }

  const openEdit = (p: DbProject): void => {
    setEditingProject(p)
    setModalOpen(true)
  }

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false
      if (statusFilter !== 'all' && p.status !== statusFilter) return false
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (
        p.title.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        p.skills.some((s) => s.toLowerCase().includes(q))
      )
    })
  }, [projects, categoryFilter, statusFilter, search])

  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="Gestion des projets"
        description="Ajoutez, illustrez, filtrez et ordonnez vos réalisations web."
        actions={
          <button type="button" onClick={openCreate} className={ADMIN_BTN_PRIMARY_CLS}>
            <Icon name="plus" className="size-4" />
            <span>Nouveau projet</span>
          </button>
        }
      />

      <AdminToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Rechercher par titre ou technologie..."
      >
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filtrer par catégorie de projet"
          className={ADMIN_SELECT_CLS}
        >
          <option value="all">Toutes catégories</option>
          <option value="Full-Stack">Full-Stack</option>
          <option value="Frontend">Frontend</option>
          <option value="APIs">APIs</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filtrer par statut de projet"
          className={ADMIN_SELECT_CLS}
        >
          <option value="all">Tous statuts</option>
          <option value="completed">Terminés</option>
          <option value="in_progress">En cours</option>
        </select>
      </AdminToolbar>

      {filteredProjects.length === 0 ? (
        <AdminEmptyState
          icon="projects"
          title="Aucun projet trouvé"
          description={
            search || categoryFilter !== 'all' || statusFilter !== 'all'
              ? 'Aucun projet ne correspond à vos filtres actuels.'
              : 'Ajoutez votre premier projet pour alimenter votre vitrine publique.'
          }
          actionLabel={projects.length === 0 ? 'Nouveau projet' : undefined}
          onAction={projects.length === 0 ? openCreate : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredProjects.map((p) => {
            const thumb = p.cover_image_url || p.images?.[0]
            return (
              <article
                key={p.id}
                className={`${ADMIN_CARD_CLS} overflow-hidden flex flex-col justify-between hover:border-ink/25`}
              >
                <div>
                  {/* Miniature 16:9 */}
                  <div className="relative aspect-video w-full bg-paper border-b border-line overflow-hidden">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={p.title}
                        loading="lazy"
                        className="w-full h-full object-cover block"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-muted/60 gap-1.5">
                        <Icon name="image" className="size-6" />
                        <span className="text-xs">Aucune capture</span>
                      </div>
                    )}

                    <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium border backdrop-blur-xs ${
                          p.status === 'in_progress'
                            ? 'bg-amber-500/90 text-white border-amber-400/50'
                            : 'bg-emerald-600/90 text-white border-emerald-500/50'
                        }`}
                      >
                        {p.status === 'in_progress' ? 'En cours' : 'Terminé'}
                      </span>
                      {p.is_featured && (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo/90 text-white border border-indigo/50 backdrop-blur-xs">
                          À la une
                        </span>
                      )}
                    </div>

                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/65 text-white text-[11px] font-mono tabular-nums">
                      #{p.display_order}
                    </span>
                  </div>

                  {/* Contenu */}
                  <div className="p-5">
                    <h3 className="text-base font-semibold text-ink mb-0.5">{p.title}</h3>
                    <p className="text-xs font-medium text-indigo mb-2">{p.tagline}</p>
                    <p className="text-xs text-muted line-clamp-2 leading-relaxed mb-3">
                      {stripRichLinks(p.summary)}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {p.skills.map((s, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-paper border border-line text-[11px] text-muted"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-t border-line bg-paper/40">
                  <div className="flex items-center gap-2 text-xs text-muted min-w-0">
                    <span className="font-medium text-ink/80">{p.category}</span>
                    {p.demo_url && (
                      <span className="px-1.5 py-0.5 rounded bg-paper border border-line text-[10px]">
                        Démo
                      </span>
                    )}
                    {p.repo_url && (
                      <span className="px-1.5 py-0.5 rounded bg-paper border border-line text-[10px]">
                        Code
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <ShareButton
                      adminOnly={false}
                      compact
                      label="Partager"
                      item={{
                        kind: 'project',
                        id: p.id,
                        slug: p.slug,
                        title: p.title,
                        subtitle: p.tagline,
                        description: p.summary || p.description,
                        badge: p.is_featured ? 'À la une' : p.category,
                        secondaryBadge: p.status === 'in_progress' ? 'En cours' : undefined,
                        imageUrl: thumb,
                        metaItems: (p.skills ?? []).slice(0, 4),
                      }}
                      className="btn-tactile inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-paper hover:bg-surface-elevated text-ink border border-line text-xs font-medium transition-colors cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className={ADMIN_ICON_BTN_CLS}
                      title="Modifier le projet"
                      aria-label={`Modifier ${p.title}`}
                    >
                      <Icon name="pencil" className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProject(p)}
                      className={ADMIN_ICON_DANGER_BTN_CLS}
                      title="Supprimer le projet"
                      aria-label={`Supprimer ${p.title}`}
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

      <ProjectModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        editingProject={editingProject}
        skills={skills}
        saving={savingProject}
        onSave={onSaveProject}
      />
    </div>
  )
}
