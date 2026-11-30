import { useState, useMemo, type ReactElement } from 'react'
import Icon from '../Icon'
import TechLogo from '../TechLogo'
import SkillModal from './SkillModal'
import { ALL_SKILL_CATEGORIES, SKILL_CATEGORY_META } from '../../config/defaults'
import type { DbSkill, SkillCategoryType } from '../../types/database'
import {
  ADMIN_BTN_PRIMARY_CLS,
  ADMIN_CARD_CLS,
  ADMIN_ICON_BTN_CLS,
  ADMIN_ICON_DANGER_BTN_CLS,
  AdminEmptyState,
  AdminSectionHeader,
  AdminToolbar,
} from './AdminPrimitives'

interface SkillsTabProps {
  skills: DbSkill[]
  onSaveSkill: (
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
  onDeleteSkill: (s: DbSkill) => void
}

export default function SkillsTab({
  skills,
  onSaveSkill,
  onDeleteSkill,
}: SkillsTabProps): ReactElement {
  const [modalOpen, setModalOpen] = useState<boolean>(false)
  const [editingSkill, setEditingSkill] = useState<DbSkill | null>(null)

  const [search, setSearch] = useState<string>('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  const openCreate = (): void => {
    setEditingSkill(null)
    setModalOpen(true)
  }

  const openEdit = (s: DbSkill): void => {
    setEditingSkill(s)
    setModalOpen(true)
  }

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: skills.length }
    for (const s of skills) {
      counts[s.category] = (counts[s.category] ?? 0) + 1
    }
    return counts
  }, [skills])

  const filteredSkills = useMemo(() => {
    return skills.filter((s) => {
      if (selectedCategory !== 'all' && s.category !== selectedCategory) return false
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (
        s.name.toLowerCase().includes(q) ||
        (s.description && s.description.toLowerCase().includes(q))
      )
    })
  }, [skills, selectedCategory, search])

  const categoryOptions = useMemo(
    () => [
      { id: 'all', label: 'Toutes' },
      ...ALL_SKILL_CATEGORIES.map((cat) => ({
        id: cat,
        label: SKILL_CATEGORY_META[cat].shortLabel,
      })),
    ],
    []
  )

  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="Gestion des compétences"
        description="Organisez votre stack technique, vos outils et vos technologies favorites."
        actions={
          <button type="button" onClick={openCreate} className={ADMIN_BTN_PRIMARY_CLS}>
            <Icon name="plus" className="size-4" />
            <span>Ajouter une compétence</span>
          </button>
        }
      />

      <AdminToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Rechercher une compétence..."
      >
        {categoryOptions.map((c) => {
          const active = selectedCategory === c.id
          const count = categoryCounts[c.id] ?? 0
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCategory(c.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${active
                ? 'bg-indigo border-indigo text-indigo-fg'
                : 'bg-paper border-line text-muted hover:text-ink hover:bg-surface-elevated'
                }`}
            >
              <span>{c.label}</span>
              <span
                className={`ml-1.5 font-mono tabular-nums text-[11px] ${active ? 'opacity-90' : 'text-muted'
                  }`}
              >
                {count}
              </span>
            </button>
          )
        })}
      </AdminToolbar>

      {filteredSkills.length === 0 ? (
        <AdminEmptyState
          icon="skills"
          title="Aucune compétence trouvée"
          description={
            search || selectedCategory !== 'all'
              ? 'Aucune compétence ne correspond aux filtres sélectionnés.'
              : 'Ajoutez votre première compétence technique.'
          }
          actionLabel={skills.length === 0 ? 'Ajouter une compétence' : undefined}
          onAction={skills.length === 0 ? openCreate : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filteredSkills.map((s) => {
            const catMeta = SKILL_CATEGORY_META[s.category] ?? SKILL_CATEGORY_META.other
            return (
              <article
                key={s.id}
                className={`${ADMIN_CARD_CLS} p-4 flex flex-col justify-between hover:border-ink/25`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2 py-0.5 rounded-md bg-paper border border-line text-[11px] text-muted">
                      {catMeta.shortLabel}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {s.is_featured && (
                        <span className="px-2 py-0.5 rounded-md bg-mango/15 text-mango-text dark:text-mango text-[10px] font-medium">
                          Vedette
                        </span>
                      )}
                      <span className="text-[11px] font-mono tabular-nums text-muted">
                        #{s.display_order}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 mb-1.5">
                    <div className="size-8 rounded-lg bg-paper border border-line flex items-center justify-center shrink-0">
                      <TechLogo name={s.name} className="size-4.5" />
                    </div>
                    <h3 className="text-sm font-semibold text-ink truncate">{s.name}</h3>
                  </div>

                  {s.description && (
                    <p className="text-xs text-muted line-clamp-2 mt-1.5 leading-relaxed">
                      {s.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-1.5 pt-3 border-t border-line mt-3">
                  <button
                    type="button"
                    onClick={() => openEdit(s)}
                    className={ADMIN_ICON_BTN_CLS}
                    title="Modifier la compétence"
                    aria-label={`Modifier ${s.name}`}
                  >
                    <Icon name="pencil" className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSkill(s)}
                    className={ADMIN_ICON_DANGER_BTN_CLS}
                    title="Supprimer la compétence"
                    aria-label={`Supprimer ${s.name}`}
                  >
                    <Icon name="trash" className="size-3.5" />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <SkillModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        editingSkill={editingSkill}
        onSave={onSaveSkill}
      />
    </div>
  )
}
