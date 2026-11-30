import { useState, useMemo, type ReactElement } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts'
import Icon from '../Icon'
import { CountUp } from '../../hooks/useCountUp'
import { useTheme } from '../../context/ThemeContext'
import type {
  AnalyticsStats,
  AnalyticsRange,
  DbProject,
  DbCredential,
  AnnouncementWithComments,
  ContactMessage,
} from '../../types/database'
import type { AdminTab } from './adminRoutes'
import { ADMIN_BTN_SECONDARY_CLS, ADMIN_CARD_CLS } from './AdminPrimitives'

interface AnalyticsTabProps {
  analytics: AnalyticsStats
  analyticsRange: AnalyticsRange
  setAnalyticsRange: (range: AnalyticsRange) => void
  projects: DbProject[]
  credentials: DbCredential[]
  announcements: AnnouncementWithComments[]
  messages: ContactMessage[]
  unreadMessagesCount: number
  pendingCommentsCount: number
  onOpenMessages: () => void
  onNavigateTab: (tab: AdminTab) => void
}

export default function AnalyticsTab({
  analytics,
  analyticsRange,
  setAnalyticsRange,
  projects,
  credentials,
  announcements,
  messages,
  unreadMessagesCount,
  pendingCommentsCount,
  onOpenMessages,
  onNavigateTab,
}: AnalyticsTabProps): ReactElement {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  const [exporting, setExporting] = useState<boolean>(false)

  // Export CSV sécurisé via Blob avec échappement et révocation d'URL
  const handleExportCSV = (): void => {
    setExporting(true)
    try {
      const escapeCell = (value: string | number): string => {
        const str = String(value)
        return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
      }
      const headers = ['Date', 'Visiteurs Uniques', 'Messages Reçus']
      const rows = analytics.chartData.map((d) => [d.date, d.visites, d.messages])
      const csvBody = [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\n')

      const blob = new Blob([`\uFEFF${csvBody}`], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `analytics_angydev_${analyticsRange}d.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } finally {
      setTimeout(() => setExporting(false), 500)
    }
  }

  const completedProjectsCount = projects.filter((p) => p.status !== 'in_progress').length
  const inProgressProjectsCount = projects.filter((p) => p.status === 'in_progress').length
  const publishedAnnouncementsCount = announcements.filter((a) => a.is_published).length

  const unreadMessages = useMemo(
    () => messages.filter((m) => !m.is_read).slice(0, 3),
    [messages]
  )

  // Couleurs calibrées sur le Design System (Papier / Encre / Indigo / Émeraude)
  const chartColors = {
    primary: isDark ? '#8F9BFF' : '#2E3A9A',
    secondary: isDark ? '#34D399' : '#0F766E',
    grid: isDark ? '#24302E' : '#D9E0DC',
    axis: isDark ? '#93A39F' : '#5B6B67',
    tooltipBg: isDark ? '#16201F' : '#FFFFFF',
    tooltipBorder: isDark ? '#24302E' : '#D9E0DC',
    tooltipText: isDark ? '#E3E9E6' : '#16211F',
  }

  const donutPalette = [
    chartColors.primary,
    chartColors.secondary,
    '#06b6d4',
    isDark ? '#F2C445' : '#E9B323',
    '#ec4899',
    '#8b5cf6',
    chartColors.axis,
  ]

  return (
    <div className="space-y-6">
      {/* ============================================================== */}
      {/* BANDE KPI UNIFIÉE À FILETS FINS (Atelier Éditorial)            */}
      {/* ============================================================== */}
      <section aria-label="Indicateurs clés" className={`${ADMIN_CARD_CLS} overflow-hidden`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-line">
          {/* 1. Visiteurs Uniques */}
          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium text-muted">Visiteurs uniques</span>
              <Icon name="analytics" className="size-4 text-indigo shrink-0" />
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl font-bold font-mono tabular-nums text-ink">
                <CountUp end={analytics.totalViews} />
              </span>
              <span
                className={`text-xs font-mono tabular-nums font-medium inline-flex items-center gap-0.5 ${
                  analytics.viewsTrendPercent >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                <Icon name="trending" className="size-3" />
                <span>
                  {analytics.viewsTrendPercent >= 0
                    ? `+${analytics.viewsTrendPercent}%`
                    : `${analytics.viewsTrendPercent}%`}
                </span>
              </span>
            </div>
            <p className="text-xs text-muted mt-1.5">
              Sur les {analyticsRange} derniers jours
            </p>
          </div>

          {/* 2. Messages reçus (cliquable) */}
          <button
            type="button"
            onClick={onOpenMessages}
            className="p-5 sm:p-6 text-left hover:bg-surface-elevated/50 transition-colors cursor-pointer group w-full"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium text-muted group-hover:text-ink transition-colors">
                Messages directs
              </span>
              <Icon name="messageSquare" className="size-4 text-indigo shrink-0" />
            </div>
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="text-3xl font-bold font-mono tabular-nums text-ink">
                <CountUp end={messages.length} />
              </span>
              {unreadMessagesCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-500/12 text-rose-700 dark:text-rose-300 border border-rose-500/25 text-[11px] font-mono tabular-nums font-semibold">
                  {unreadMessagesCount} non lu{unreadMessagesCount > 1 ? 's' : ''}
                </span>
              )}
            </div>
            <p className="text-xs text-indigo mt-1.5 inline-flex items-center gap-1">
              <span>Ouvrir la boîte de réception</span>
              <Icon name="chevronRight" className="size-3.5" />
            </p>
          </button>

          {/* 3. Taux d'engagement */}
          <div className="p-5 sm:p-6 sm:border-t xl:border-t-0 border-line">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium text-muted">Taux de contact</span>
              <Icon name="sparkles" className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                {analytics.conversionRate}%
              </span>
              <span className="text-xs text-muted">visiteurs → contacts</span>
            </div>
            <p className="text-xs text-muted mt-1.5">
              Ratio basé sur la période active
            </p>
          </div>

          {/* 4. Contenu publié */}
          <div className="p-5 sm:p-6 sm:border-t xl:border-t-0 border-line">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium text-muted">Catalogue publié</span>
              <Icon name="projects" className="size-4 text-indigo shrink-0" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-ink">
                <CountUp end={projects.length} />
              </span>
              <span className="text-xs text-muted">
                projet{projects.length > 1 ? 's' : ''} ({completedProjectsCount} terminé{completedProjectsCount > 1 ? 's' : ''})
              </span>
            </div>
            <p className="text-xs text-muted mt-1.5 font-mono tabular-nums">
              {inProgressProjectsCount} en cours · {credentials.length} parcours · {publishedAnnouncementsCount} annonce{publishedAnnouncementsCount > 1 ? 's' : ''}
            </p>
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* BLOC « À TRAITER & ACCÈS RAPIDES »                              */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* À traiter en priorité */}
        <section
          aria-labelledby="admin-action-queue-title"
          className={`${ADMIN_CARD_CLS} lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4`}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 id="admin-action-queue-title" className="text-base font-semibold text-ink">
                À traiter en priorité
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Messages en attente de réponse et modération de la communauté.
              </p>
            </div>
            {(unreadMessagesCount > 0 || pendingCommentsCount > 0) && (
              <span className="px-2.5 py-0.5 rounded-full bg-mango/20 text-mango-text dark:text-mango text-xs font-mono tabular-nums font-semibold">
                {unreadMessagesCount + pendingCommentsCount} action{unreadMessagesCount + pendingCommentsCount > 1 ? 's' : ''}
              </span>
            )}
          </div>

          <div className="space-y-2.5">
            {pendingCommentsCount > 0 && (
              <button
                type="button"
                onClick={() => onNavigateTab('community')}
                className="w-full p-3.5 rounded-lg border border-amber-500/30 bg-amber-500/8 hover:bg-amber-500/12 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-8 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                    <Icon name="megaphone" className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">
                      {pendingCommentsCount} commentaire{pendingCommentsCount > 1 ? 's' : ''} en attente de modération
                    </p>
                    <p className="text-xs text-muted truncate">
                      Approuvez ou masquez les avis visiteurs avant affichage public.
                    </p>
                  </div>
                </div>
                <Icon name="chevronRight" className="size-4 text-muted shrink-0" />
              </button>
            )}

            {unreadMessages.length > 0 ? (
              unreadMessages.map((msg) => (
                <button
                  key={msg.id}
                  type="button"
                  onClick={onOpenMessages}
                  className="w-full p-3 rounded-lg border border-line bg-paper/70 hover:bg-surface-elevated/60 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="size-2 rounded-full bg-indigo shrink-0" aria-hidden="true" />
                      <span className="text-sm font-medium text-ink truncate">{msg.name}</span>
                      <span className="text-[11px] font-mono text-muted shrink-0">
                        {new Date(msg.created_at).toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-muted truncate mt-0.5 pl-4">{msg.message}</p>
                  </div>
                  <Icon name="chevronRight" className="size-4 text-muted shrink-0" />
                </button>
              ))
            ) : (
              pendingCommentsCount === 0 && (
                <div className="p-4 rounded-lg border border-line bg-paper/50 flex items-center gap-3 text-sm text-muted">
                  <Icon name="checkCircle" className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Tout est à jour : aucun message non lu ni commentaire en attente.</span>
                </div>
              )
            )}
          </div>
        </section>

        {/* Accès rapides aux sections */}
        <section
          aria-labelledby="admin-quick-nav-title"
          className={`${ADMIN_CARD_CLS} lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-4`}
        >
          <div>
            <h2 id="admin-quick-nav-title" className="text-base font-semibold text-ink">
              Accès rapides
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Basculez directement vers l’espace de mise à jour souhaité.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
            {(
              [
                {
                  tab: 'projects' as AdminTab,
                  title: 'Gérer les projets',
                  meta: `${projects.length} enregistré${projects.length > 1 ? 's' : ''}`,
                  icon: 'projects' as const,
                },
                {
                  tab: 'community' as AdminTab,
                  title: 'Annonces & sondages',
                  meta: `${announcements.length} annonce${announcements.length > 1 ? 's' : ''}`,
                  icon: 'megaphone' as const,
                },
                {
                  tab: 'credentials' as AdminTab,
                  title: 'Diplômes & certificats',
                  meta: `${credentials.length} justificatif${credentials.length > 1 ? 's' : ''}`,
                  icon: 'graduationCap' as const,
                },
                {
                  tab: 'profile' as AdminTab,
                  title: 'Profil, bio & médias',
                  meta: 'Aperçu en direct',
                  icon: 'user' as const,
                },
              ]
            ).map((shortcut) => (
              <button
                key={shortcut.tab}
                type="button"
                onClick={() => onNavigateTab(shortcut.tab)}
                className="btn-tactile w-full p-2.5 rounded-lg border border-line bg-paper/70 hover:bg-surface-elevated hover:border-indigo/30 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="size-8 rounded-lg bg-surface border border-line text-indigo flex items-center justify-center shrink-0">
                    <Icon name={shortcut.icon} className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink truncate">{shortcut.title}</p>
                    <p className="text-[11px] text-muted truncate">{shortcut.meta}</p>
                  </div>
                </div>
                <Icon name="chevronRight" className="size-4 text-muted shrink-0" />
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* ============================================================== */}
      {/* GRAPHIQUE PRINCIPAL : AUDIENCE & MESSAGERIE (Recharts)         */}
      {/* ============================================================== */}
      <div className={`${ADMIN_CARD_CLS} p-5 sm:p-6`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-ink">
              Évolution de l’audience et des messages
            </h3>
            <p className="text-xs text-muted mt-0.5">
              Suivi quotidien des visiteurs uniques et des prises de contact directes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={exporting}
              className={`${ADMIN_BTN_SECONDARY_CLS} min-h-[34px] py-1.5 px-3 text-xs`}
              title="Exporter les données au format CSV"
            >
              <Icon name="download" className="size-3.5 text-indigo" />
              <span>{exporting ? 'Export...' : 'Export CSV'}</span>
            </button>

            <div className="inline-flex rounded-lg bg-paper border border-line p-1 text-xs font-mono">
              {([7, 14, 30, 90] as AnalyticsRange[]).map((range) => (
                <button
                  key={range}
                  type="button"
                  onClick={() => setAnalyticsRange(range)}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    analyticsRange === range
                      ? 'bg-surface text-ink shadow-2xs font-medium'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {range}j
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={analytics.chartData}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="visitesGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={chartColors.primary} stopOpacity={0.32} />
                  <stop offset="95%" stopColor={chartColors.primary} stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="messagesGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={chartColors.secondary} stopOpacity={0.32} />
                  <stop offset="95%" stopColor={chartColors.secondary} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
              <XAxis
                dataKey="date"
                stroke={chartColors.axis}
                fontSize={11}
                fontFamily="monospace"
              />
              <YAxis
                stroke={chartColors.axis}
                fontSize={11}
                fontFamily="monospace"
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: chartColors.tooltipBg,
                  borderColor: chartColors.tooltipBorder,
                  borderRadius: '0.5rem',
                  fontSize: '12px',
                  fontFamily: 'monospace',
                  color: chartColors.tooltipText,
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
                }}
              />
              <Area
                type="monotone"
                dataKey="visites"
                name="Visiteurs uniques"
                stroke={chartColors.primary}
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#visitesGradient)"
              />
              <Area
                type="monotone"
                dataKey="messages"
                name="Messages reçus"
                stroke={chartColors.secondary}
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#messagesGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="flex items-center justify-center gap-6 mt-4 text-xs text-muted">
          <div className="flex items-center gap-2">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: chartColors.primary }}
            />
            <span>Visiteurs uniques</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: chartColors.secondary }}
            />
            <span>Messages reçus</span>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* GRILLE ANALYTIQUE SECONDAIRE : DONUT STACK & PAGES POPULAIRES  */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Répartition des Compétences */}
        <div className={`${ADMIN_CARD_CLS} p-5 sm:p-6`}>
          <div className="mb-4">
            <h4 className="text-sm font-semibold text-ink flex items-center gap-2">
              <Icon name="skills" className="size-4 text-indigo" />
              <span>Répartition de la stack technique</span>
            </h4>
            <p className="text-xs text-muted mt-0.5">
              Proportion des compétences répertoriées par catégorie.
            </p>
          </div>

          <div className="h-56 w-full flex items-center justify-center">
            {analytics.skillCategoryStats.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.skillCategoryStats}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {analytics.skillCategoryStats.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.color || donutPalette[index % donutPalette.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: chartColors.tooltipBg,
                      borderColor: chartColors.tooltipBorder,
                      borderRadius: '0.5rem',
                      fontSize: '11px',
                      fontFamily: 'monospace',
                      color: chartColors.tooltipText,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-muted">Aucune compétence analysée</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
            {analytics.skillCategoryStats.map((cat, idx) => (
              <div key={idx} className="flex items-center gap-1.5 text-xs text-muted">
                <span
                  className="size-2 rounded-full"
                  style={{
                    backgroundColor: cat.color || donutPalette[idx % donutPalette.length],
                  }}
                />
                <span>
                  {cat.name}{' '}
                  <span className="font-mono tabular-nums text-[11px]">({cat.count})</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Pages les plus visitées */}
        <div className={`${ADMIN_CARD_CLS} p-5 sm:p-6`}>
          <div className="mb-4">
            <h4 className="text-sm font-semibold text-ink flex items-center gap-2">
              <Icon name="trending" className="size-4 text-emerald-600 dark:text-emerald-400" />
              <span>Pages les plus consultées</span>
            </h4>
            <p className="text-xs text-muted mt-0.5">
              Volumes de trafic par route sur le portfolio public.
            </p>
          </div>

          <div className="h-56 w-full flex items-center justify-center">
            {analytics.topPages.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.topPages}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke={chartColors.grid}
                  />
                  <XAxis
                    type="number"
                    stroke={chartColors.axis}
                    fontSize={11}
                    fontFamily="monospace"
                    allowDecimals={false}
                  />
                  <YAxis
                    dataKey="path"
                    type="category"
                    stroke={chartColors.axis}
                    fontSize={11}
                    fontFamily="monospace"
                    width={95}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: chartColors.tooltipBg,
                      borderColor: chartColors.tooltipBorder,
                      borderRadius: '0.5rem',
                      fontSize: '11px',
                      fontFamily: 'monospace',
                      color: chartColors.tooltipText,
                    }}
                  />
                  <Bar
                    dataKey="count"
                    name="Visites"
                    fill={chartColors.primary}
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-muted">
                Aucune visite enregistrée sur cette période
              </p>
            )}
          </div>

          <div className="flex items-center justify-between text-xs text-muted mt-2">
            <span>Répartition par chemin</span>
            <span className="font-mono tabular-nums">
              Total : {analytics.totalViews} visite{analytics.totalViews > 1 ? 's' : ''}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
