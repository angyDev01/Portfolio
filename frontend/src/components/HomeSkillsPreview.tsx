import type { ReactElement } from 'react'
import type { SkillCategoryType } from '../types/database'
import { ALL_SKILL_CATEGORIES } from '../config/defaults'
import { useSkills } from '../hooks/usePortfolioData'
import { portfolioService } from '../services/portfolioService'
import SectionHeader from './SectionHeader'
import EmptyState from './EmptyState'
import TechCard from './TechCard'

const CATEGORY_LABELS: Record<SkillCategoryType, string> = {
  frontend: 'Frontend',
  backend: 'Backend',
  database: 'Données',
  tools: 'Outils',
  devops: 'DevOps',
  mobile: 'Mobile',
  other: 'Autres',
}

export default function HomeSkillsPreview(): ReactElement {
  const { skills, loading } = useSkills()

  const groupedCategories = ALL_SKILL_CATEGORIES.map((cat) => ({
    key: cat,
    label: CATEGORY_LABELS[cat],
    items: skills.filter((s) => s.category?.toLowerCase() === cat),
  }))
    .filter((group) => group.items.length > 0)
    .slice(0, 4)

  return (
    <section
      id="stack-preview"
      aria-labelledby="skills-preview-title"
      className="py-10 md:py-16 border-b border-line transition-colors"
    >
      <div className="container-custom">
        <div className="section-rail">
          <SectionHeader
            id="skills-preview-title"
            title="Compétences"
            context="Langages, frameworks et bases de données pratiqués au quotidien."
            link={{
              to: '/competences',
              label: `Explorer toute la stack${skills.length > 0 ? ` (${skills.length})` : ''}`,
              onMouseEnter: () => portfolioService.prefetch('skills'),
            }}
          />

          <div className="min-w-0">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-pulse">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="rounded-xl border border-line bg-surface p-4 space-y-3">
                    <div className="h-4 bg-line/60 rounded w-24" />
                    <div className="flex flex-wrap gap-2">
                      <div className="h-7 bg-line/50 rounded-md w-20" />
                      <div className="h-7 bg-line/50 rounded-md w-24" />
                      <div className="h-7 bg-line/50 rounded-md w-16" />
                    </div>
                  </div>
                ))}
              </div>
            ) : groupedCategories.length === 0 ? (
              <EmptyState
                headingLevel="h3"
                title="Aucune compétence renseignée"
                description="Les technologies et compétences seront affichées ici prochainement."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {groupedCategories.map((group) => {
                  const visibleItems = group.items.slice(0, 6)
                  const hiddenCount = group.items.length - visibleItems.length
                  return (
                    <div
                      key={group.key}
                      className="rounded-xl border border-line bg-surface p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-ink">{group.label}</h3>
                        <span className="text-[11px] font-mono text-muted">
                          {group.items.length}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {visibleItems.map((skill) => (
                          <TechCard key={skill.id} skill={skill} variant="chip" />
                        ))}
                        {hiddenCount > 0 && (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-md border border-line bg-paper text-xs font-mono text-muted">
                            +{hiddenCount}
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
