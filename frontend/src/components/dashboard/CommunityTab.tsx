import { useMemo, useState, type ReactElement } from 'react'
import Icon from '../Icon'
import RichText from '../RichText'
import ShareButton from '../ShareButton'
import AnnouncementModal from './AnnouncementModal'
import PollModal from './PollModal'
import type {
  AnnouncementKind,
  AnnouncementWithComments,
  PollWithResults,
} from '../../types/database'
import { sortModerationComments, type SaveAnnouncementInput } from '../../services/announcementService'
import { computeOptionPercentage, isPollOpen, type CreatePollInput } from '../../services/pollService'
import { formatCommentDate, getAuthorInitials, getAvatarToneIndex } from '../../utils/commentDisplay'
import {
  ADMIN_BTN_PRIMARY_CLS,
  ADMIN_BTN_SECONDARY_CLS,
  ADMIN_CARD_CLS,
  ADMIN_ICON_BTN_CLS,
  ADMIN_ICON_DANGER_BTN_CLS,
  ADMIN_SELECT_CLS,
  AdminEmptyState,
  AdminSectionHeader,
  AdminToolbar,
} from './AdminPrimitives'

interface CommunityTabProps {
  announcements: AnnouncementWithComments[]
  polls: PollWithResults[]
  onSaveAnnouncement: (
    editingId: string | null,
    input: SaveAnnouncementInput,
    coverFile: File | null,
    notifySubscribers?: boolean
  ) => Promise<boolean>
  onDeleteAnnouncement: (id: string, title: string) => void
  onToggleCommentApproval: (commentId: string, isApproved: boolean) => Promise<void>
  onApproveAllComments: (announcementId: string) => Promise<void>
  onDeleteComment: (commentId: string, authorName: string) => void
  onCreatePoll: (input: CreatePollInput) => Promise<boolean>
  onTogglePollActive: (pollId: string, isActive: boolean) => Promise<void>
  onDeletePoll: (pollId: string, question: string) => void
}

type CommunitySectionFilter = 'all' | 'announcements' | 'polls' | 'pending_comments'
type CommentModerationFilter = 'all' | 'pending' | 'approved'

const KIND_META: Record<AnnouncementKind, { label: string; badgeCls: string }> = {
  project_wip: {
    label: 'Projet en cours',
    badgeCls: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  },
  event: {
    label: 'Événement',
    badgeCls: 'bg-indigo/10 text-indigo border-indigo/25',
  },
  news: {
    label: 'Actualité',
    badgeCls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  },
}

const AVATAR_TONES = [
  'bg-indigo/12 text-indigo border-indigo/25',
  'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/25',
  'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25',
  'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25',
  'bg-paper text-muted border-line',
]

function formatShortDate(iso?: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export default function CommunityTab({
  announcements,
  polls,
  onSaveAnnouncement,
  onDeleteAnnouncement,
  onToggleCommentApproval,
  onApproveAllComments,
  onDeleteComment,
  onCreatePoll,
  onTogglePollActive,
  onDeletePoll,
}: CommunityTabProps): ReactElement {
  const [sectionFilter, setSectionFilter] = useState<CommunitySectionFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [kindFilter, setKindFilter] = useState<'all' | AnnouncementKind>('all')

  const [isAnnModalOpen, setIsAnnModalOpen] = useState(false)
  const [editingAnnouncement, setEditingAnnouncement] = useState<AnnouncementWithComments | null>(null)
  const [savingAnnouncement, setSavingAnnouncement] = useState(false)

  const [isPollModalOpen, setIsPollModalOpen] = useState(false)
  const [savingPoll, setSavingPoll] = useState(false)

  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({})
  const [commentFilters, setCommentFilters] = useState<Record<string, CommentModerationFilter>>({})
  const [busyCommentId, setBusyCommentId] = useState<string | null>(null)
  const [busyBulkAnnId, setBusyBulkAnnId] = useState<string | null>(null)

  const totalPendingComments = useMemo(
    () =>
      announcements.reduce(
        (sum, ann) => sum + ann.comments.filter((comment) => !comment.is_approved).length,
        0
      ),
    [announcements]
  )

  const filteredAnnouncements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return announcements.filter((ann) => {
      if (kindFilter !== 'all' && ann.kind !== kindFilter) return false
      if (sectionFilter === 'pending_comments') {
        const hasPending = ann.comments.some((comment) => !comment.is_approved)
        if (!hasPending) return false
      }
      if (!q) return true
      return (
        ann.title.toLowerCase().includes(q) ||
        ann.content.toLowerCase().includes(q) ||
        ann.comments.some(
          (comment) =>
            comment.author_name.toLowerCase().includes(q) ||
            comment.content.toLowerCase().includes(q)
        )
      )
    })
  }, [announcements, kindFilter, searchQuery, sectionFilter])

  const filteredPolls = useMemo(() => {
    if (sectionFilter === 'announcements' || sectionFilter === 'pending_comments') return []
    const q = searchQuery.trim().toLowerCase()
    if (!q) return polls
    return polls.filter(
      (poll) =>
        poll.question.toLowerCase().includes(q) ||
        (poll.description ?? '').toLowerCase().includes(q) ||
        poll.options.some((opt) => opt.label.toLowerCase().includes(q))
    )
  }, [polls, searchQuery, sectionFilter])

  const showAnnouncementsSection = sectionFilter !== 'polls'
  const showPollsSection = sectionFilter === 'all' || sectionFilter === 'polls'

  const openCreateAnnouncement = (): void => {
    setEditingAnnouncement(null)
    setIsAnnModalOpen(true)
  }

  const openEditAnnouncement = (ann: AnnouncementWithComments): void => {
    setEditingAnnouncement(ann)
    setIsAnnModalOpen(true)
  }

  const handleSaveAnnouncementModal = async (
    editingId: string | null,
    input: SaveAnnouncementInput,
    coverFile: File | null,
    notifySubscribers = false
  ): Promise<boolean> => {
    setSavingAnnouncement(true)
    try {
      return await onSaveAnnouncement(editingId, input, coverFile, notifySubscribers)
    } finally {
      setSavingAnnouncement(false)
    }
  }

  const handleCreatePollModal = async (input: CreatePollInput): Promise<boolean> => {
    setSavingPoll(true)
    try {
      return await onCreatePoll(input)
    } finally {
      setSavingPoll(false)
    }
  }

  const toggleCommentsPanel = (announcementId: string, isCurrentlyOpen: boolean): void => {
    setExpandedComments((prev) => ({
      ...prev,
      [announcementId]: !isCurrentlyOpen,
    }))
  }

  const handleModerationAction = async (
    commentId: string,
    action: () => Promise<void>
  ): Promise<void> => {
    if (busyCommentId) return
    setBusyCommentId(commentId)
    try {
      await action()
    } finally {
      setBusyCommentId(null)
    }
  }

  const handleBulkApprove = async (announcementId: string): Promise<void> => {
    if (busyBulkAnnId) return
    setBusyBulkAnnId(announcementId)
    try {
      await onApproveAllComments(announcementId)
    } finally {
      setBusyBulkAnnId(null)
    }
  }

  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="Communauté & sondages"
        description={`${announcements.length} annonce${announcements.length > 1 ? 's' : ''} · ${polls.length} sondage${polls.length > 1 ? 's' : ''}${totalPendingComments > 0 ? ` · ${totalPendingComments} commentaire${totalPendingComments > 1 ? 's' : ''} à modérer` : ''}`}
        actions={
          <>
            <button
              type="button"
              onClick={() => setIsPollModalOpen(true)}
              className={ADMIN_BTN_SECONDARY_CLS}
            >
              <Icon name="analytics" className="size-4 text-indigo" />
              <span>Nouveau sondage</span>
            </button>
            <button
              type="button"
              onClick={openCreateAnnouncement}
              className={ADMIN_BTN_PRIMARY_CLS}
            >
              <Icon name="plus" className="size-4" />
              <span>Nouvelle annonce</span>
            </button>
          </>
        }
      />

      <AdminToolbar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Rechercher annonce, commentaire, sondage..."
      >
        {(
          [
            { id: 'all', label: 'Tout voir' },
            { id: 'announcements', label: `Annonces (${announcements.length})` },
            { id: 'polls', label: `Sondages (${polls.length})` },
            ...(totalPendingComments > 0
              ? [
                {
                  id: 'pending_comments' as const,
                  label: `À modérer (${totalPendingComments})`,
                },
              ]
              : []),
          ] as Array<{ id: CommunitySectionFilter; label: string }>
        ).map((tab) => {
          const active = sectionFilter === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSectionFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${active
                ? 'bg-indigo border-indigo text-indigo-fg'
                : 'bg-paper border-line text-muted hover:text-ink hover:bg-surface-elevated'
                }`}
            >
              {tab.label}
            </button>
          )
        })}

        {showAnnouncementsSection && (
          <select
            value={kindFilter}
            onChange={(event) => setKindFilter(event.target.value as 'all' | AnnouncementKind)}
            aria-label="Filtrer par type d’annonce"
            className={ADMIN_SELECT_CLS}
          >
            <option value="all">Tous les types</option>
            <option value="project_wip">Projets en cours</option>
            <option value="event">Événements</option>
            <option value="news">Actualités</option>
          </select>
        )}
      </AdminToolbar>

      {/* Section Annonces */}
      {showAnnouncementsSection && (
        <section aria-labelledby="dashboard-announcements-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3
              id="dashboard-announcements-heading"
              className="text-sm font-semibold text-muted flex items-center gap-2"
            >
              <Icon name="megaphone" className="size-4 text-indigo" />
              <span>Annonces ({filteredAnnouncements.length})</span>
            </h3>
          </div>

          {filteredAnnouncements.length === 0 ? (
            <AdminEmptyState
              icon="megaphone"
              title="Aucune annonce"
              description={
                announcements.length === 0
                  ? 'Publiez votre première annonce ou actualité.'
                  : 'Aucune annonce ne correspond à vos critères de filtrage.'
              }
              actionLabel={announcements.length === 0 ? 'Nouvelle annonce' : undefined}
              onAction={announcements.length === 0 ? openCreateAnnouncement : undefined}
            />
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
              {filteredAnnouncements.map((ann) => {
                const kindMeta = KIND_META[ann.kind]
                const pendingCount = ann.comments.filter((c) => !c.is_approved).length
                const approvedCount = ann.comments.length - pendingCount
                const isPanelOpen =
                  expandedComments[ann.id] ??
                  (pendingCount > 0 || sectionFilter === 'pending_comments')

                const activeLocalFilter: CommentModerationFilter =
                  commentFilters[ann.id] ??
                  (sectionFilter === 'pending_comments' && pendingCount > 0 ? 'pending' : 'all')

                const sortedComments = sortModerationComments(ann.comments).filter((comment) => {
                  if (activeLocalFilter === 'pending') return !comment.is_approved
                  if (activeLocalFilter === 'approved') return comment.is_approved
                  return true
                })

                return (
                  <article
                    key={ann.id}
                    className={`${ADMIN_CARD_CLS} p-5 flex flex-col gap-4`}
                  >
                    {/* En-tête carte annonce */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${kindMeta.badgeCls}`}
                          >
                            {kindMeta.label}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${ann.is_published
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                              : 'bg-paper text-muted border-line'
                              }`}
                          >
                            {ann.is_published ? 'Publiée' : 'Brouillon'}
                          </span>
                          {ann.is_pinned && (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo/10 text-indigo border border-indigo/25">
                              Épinglée
                            </span>
                          )}
                        </div>

                        <h4 className="font-semibold text-base text-ink break-words">
                          {ann.title}
                        </h4>
                      </div>

                      {ann.cover_image_url && (
                        <div className="w-20 h-14 rounded-lg overflow-hidden border border-line bg-paper shrink-0">
                          <img
                            src={ann.cover_image_url}
                            alt={ann.title}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm text-muted line-clamp-3 whitespace-pre-line break-words leading-relaxed">
                      <RichText text={ann.content} openExternalInNewTab />
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                      <span>Publié le {formatShortDate(ann.created_at)}</span>
                      {ann.event_date && (
                        <span className="inline-flex items-center gap-1 text-indigo">
                          <Icon name="calendar" className="size-3.5" />
                          <span>Événement : {formatShortDate(ann.event_date)}</span>
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[11px] ${!ann.allow_comments
                          ? 'bg-paper border-line text-muted'
                          : ann.comments_moderated
                            ? 'bg-amber-500/8 border-amber-500/25 text-amber-700 dark:text-amber-300'
                            : 'bg-paper border-line text-muted'
                          }`}
                      >
                        {!ann.allow_comments
                          ? 'Commentaires désactivés'
                          : ann.comments_moderated
                            ? 'Modération préalable'
                            : 'Publication directe'}
                      </span>
                    </div>

                    {/* Actions carte + déclencheur commentaires */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line">
                      <button
                        type="button"
                        onClick={() => toggleCommentsPanel(ann.id, isPanelOpen)}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${pendingCount > 0
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300 hover:bg-amber-500/15'
                          : 'bg-paper border-line text-ink hover:border-indigo/40'
                          }`}
                      >
                        <Icon name="messageSquare" className="size-3.5" />
                        <span>
                          {ann.comments.length} commentaire{ann.comments.length > 1 ? 's' : ''}
                          {pendingCount > 0 ? ` (${pendingCount} en attente)` : ''}
                        </span>
                        <span className="text-[11px] text-muted">
                          {isPanelOpen ? 'Masquer' : 'Gérer'}
                        </span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        {ann.is_published && (
                          <ShareButton
                            adminOnly={false}
                            compact
                            label="Partager"
                            item={{
                              kind: 'announcement',
                              id: ann.id,
                              title: ann.title,
                              subtitle: ann.event_date
                                ? `Le ${formatShortDate(ann.event_date)}`
                                : undefined,
                              description: ann.content,
                              badge: kindMeta.label,
                              imageUrl: ann.cover_image_url,
                            }}
                            className="btn-tactile inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-paper hover:bg-surface-elevated text-ink border border-line text-xs font-medium transition-colors cursor-pointer"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => openEditAnnouncement(ann)}
                          className={ADMIN_ICON_BTN_CLS}
                          title="Modifier l’annonce"
                          aria-label={`Modifier ${ann.title}`}
                        >
                          <Icon name="pencil" className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteAnnouncement(ann.id, ann.title)}
                          className={ADMIN_ICON_DANGER_BTN_CLS}
                          title="Supprimer l’annonce"
                          aria-label={`Supprimer ${ann.title}`}
                        >
                          <Icon name="trash" className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Panneau de modération des commentaires */}
                    {isPanelOpen && (
                      <div className="pt-3 border-t border-line space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-ink">Fil des commentaires</span>
                            <span className="font-mono tabular-nums text-[11px]">
                              ({approvedCount} approuvé{approvedCount > 1 ? 's' : ''} · {pendingCount}{' '}
                              masqué{pendingCount > 1 ? 's' : ''})
                            </span>
                          </div>

                          {pendingCount > 1 && (
                            <button
                              type="button"
                              disabled={busyBulkAnnId === ann.id}
                              onClick={() => void handleBulkApprove(ann.id)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Icon name="checkCheck" className="size-3.5" />
                              <span>
                                {busyBulkAnnId === ann.id
                                  ? 'Validation...'
                                  : `Tout approuver (${pendingCount})`}
                              </span>
                            </button>
                          )}
                        </div>

                        {pendingCount > 0 && approvedCount > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(
                              [
                                { id: 'all', label: `Tous (${ann.comments.length})` },
                                { id: 'pending', label: `En attente (${pendingCount})` },
                                { id: 'approved', label: `Approuvés (${approvedCount})` },
                              ] as Array<{ id: CommentModerationFilter; label: string }>
                            ).map((cf) => {
                              const active = activeLocalFilter === cf.id
                              return (
                                <button
                                  key={cf.id}
                                  type="button"
                                  onClick={() =>
                                    setCommentFilters((prev) => ({ ...prev, [ann.id]: cf.id }))
                                  }
                                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${active
                                    ? 'bg-indigo border-indigo text-indigo-fg'
                                    : 'bg-paper border-line text-muted hover:text-ink'
                                    }`}
                                >
                                  {cf.label}
                                </button>
                              )
                            })}
                          </div>
                        )}

                        {sortedComments.length === 0 ? (
                          <p className="text-xs text-muted py-2">
                            {ann.comments.length === 0
                              ? 'Aucun commentaire reçu pour cette annonce.'
                              : 'Aucun commentaire dans ce filtre.'}
                          </p>
                        ) : (
                          <div className="max-h-80 overflow-y-auto pr-1 space-y-2.5">
                            {sortedComments.map((comment) => {
                              const initials = getAuthorInitials(comment.author_name)
                              const toneCls =
                                AVATAR_TONES[
                                getAvatarToneIndex(comment.author_name, AVATAR_TONES.length)
                                ]
                              const isBusy = busyCommentId === comment.id

                              return (
                                <div
                                  key={comment.id}
                                  className={`p-3 rounded-xl border transition-colors ${comment.is_approved
                                    ? 'bg-paper/60 border-line'
                                    : 'bg-amber-500/8 border-amber-500/30'
                                    }`}
                                >
                                  <div className="flex items-start gap-3">
                                    <div
                                      aria-hidden="true"
                                      className={`size-8 rounded-full border flex items-center justify-center text-[11px] font-bold shrink-0 ${toneCls}`}
                                    >
                                      {initials}
                                    </div>

                                    <div className="min-w-0 flex-1 space-y-1.5">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                                          <span className="text-xs font-semibold text-ink truncate">
                                            {comment.author_name}
                                          </span>
                                          <span className="text-[11px] font-mono text-muted">
                                            {formatCommentDate(comment.created_at)}
                                          </span>
                                        </div>

                                        <span
                                          className={`px-2 py-0.5 rounded-md text-[10px] font-medium border ${comment.is_approved
                                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                                            : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30'
                                            }`}
                                        >
                                          {comment.is_approved
                                            ? 'Approuvé'
                                            : ann.comments_moderated
                                              ? 'En attente'
                                              : 'Masqué'}
                                        </span>
                                      </div>

                                      <p className="text-xs sm:text-sm text-ink/90 whitespace-pre-line break-words leading-relaxed">
                                        {comment.content}
                                      </p>

                                      <div className="flex items-center gap-2 pt-1">
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() =>
                                            void handleModerationAction(comment.id, () =>
                                              onToggleCommentApproval(
                                                comment.id,
                                                !comment.is_approved
                                              )
                                            )
                                          }
                                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer disabled:opacity-50 ${comment.is_approved
                                            ? 'bg-surface border-line text-muted hover:border-amber-500/50 hover:text-amber-600'
                                            : 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                                            }`}
                                        >
                                          <Icon
                                            name={comment.is_approved ? 'eyeOff' : 'eye'}
                                            className="size-3"
                                          />
                                          <span>
                                            {comment.is_approved ? 'Masquer' : 'Approuver'}
                                          </span>
                                        </button>

                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() =>
                                            onDeleteComment(comment.id, comment.author_name)
                                          }
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface border border-line hover:border-rose-500/40 hover:text-rose-600 text-muted text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                          <Icon name="trash" className="size-3" />
                                          <span>Supprimer</span>
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* Section Sondages */}
      {showPollsSection && (
        <section aria-labelledby="dashboard-polls-heading" className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <h3
              id="dashboard-polls-heading"
              className="text-sm font-semibold text-muted flex items-center gap-2"
            >
              <Icon name="analytics" className="size-4 text-emerald-600 dark:text-emerald-400" />
              <span>Sondages ({filteredPolls.length})</span>
            </h3>
          </div>

          {filteredPolls.length === 0 ? (
            <AdminEmptyState
              icon="analytics"
              title="Aucun sondage"
              description={
                polls.length === 0
                  ? 'Créez un sondage rapide pour recueillir l’avis de vos visiteurs.'
                  : 'Aucun sondage ne correspond à votre recherche.'
              }
              actionLabel={polls.length === 0 ? 'Nouveau sondage' : undefined}
              onAction={polls.length === 0 ? () => setIsPollModalOpen(true) : undefined}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredPolls.map((poll) => {
                const open = isPollOpen(poll)
                return (
                  <article
                    key={poll.id}
                    className={`${ADMIN_CARD_CLS} p-5 flex flex-col justify-between gap-4`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <h4 className="font-semibold text-base text-ink break-words">
                          {poll.question}
                        </h4>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-medium border shrink-0 ${open
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                            : 'bg-paper text-muted border-line'
                            }`}
                        >
                          {open ? 'Ouvert' : 'Clôturé'}
                        </span>
                      </div>

                      {poll.description && (
                        <p className="text-xs text-muted line-clamp-2 whitespace-pre-line">
                          <RichText text={poll.description} openExternalInNewTab />
                        </p>
                      )}

                      <div className="space-y-2 pt-1">
                        {poll.options.map((opt) => {
                          const pct = computeOptionPercentage(opt.votes_count, poll.total_votes)
                          return (
                            <div key={opt.id} className="space-y-1">
                              <div className="flex items-center justify-between text-xs gap-2">
                                <span className="text-ink truncate">{opt.label}</span>
                                <span className="font-mono tabular-nums text-[11px] text-muted shrink-0">
                                  {opt.votes_count} ({pct}%)
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-paper overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-indigo transition-all"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line">
                      <span className="text-xs font-mono tabular-nums text-muted">
                        {poll.total_votes} vote{poll.total_votes > 1 ? 's' : ''}
                        {poll.closes_at ? ` · Clôture : ${formatShortDate(poll.closes_at)}` : ''}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <ShareButton
                          adminOnly={false}
                          compact
                          label="Partager"
                          item={{
                            kind: 'poll',
                            id: poll.id,
                            title: poll.question,
                            description: poll.description || undefined,
                            badge: open ? 'Sondage ouvert' : 'Sondage clôturé',
                            metaItems: poll.options.map((o) => o.label),
                          }}
                          className="btn-tactile inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-paper hover:bg-surface-elevated text-ink border border-line text-xs font-medium transition-colors cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={() => void onTogglePollActive(poll.id, !poll.is_active)}
                          className="h-8 px-2.5 rounded-lg bg-paper hover:bg-surface-elevated border border-line text-xs font-medium text-ink transition-colors cursor-pointer"
                        >
                          {poll.is_active ? 'Clôturer' : 'Rouvrir'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePoll(poll.id, poll.question)}
                          className={ADMIN_ICON_DANGER_BTN_CLS}
                          title="Supprimer le sondage"
                          aria-label={`Supprimer le sondage ${poll.question}`}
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
        </section>
      )}

      <AnnouncementModal
        isOpen={isAnnModalOpen}
        announcement={editingAnnouncement}
        saving={savingAnnouncement}
        onClose={() => {
          setIsAnnModalOpen(false)
          setEditingAnnouncement(null)
        }}
        onSave={handleSaveAnnouncementModal}
      />

      <PollModal
        isOpen={isPollModalOpen}
        saving={savingPoll}
        onClose={() => setIsPollModalOpen(false)}
        onCreatePoll={handleCreatePollModal}
      />
    </div>
  )
}
