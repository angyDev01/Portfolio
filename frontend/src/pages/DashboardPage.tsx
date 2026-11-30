import { useState, useMemo, type ReactElement } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { portfolioService } from '../services/portfolioService'
import Icon from '../components/Icon'
import { useDashboardData } from '../hooks/useDashboardData'
import type {
  ContactMessage,
  DbCredential,
  DbProject,
  DbSkill,
} from '../types/database'

import AdminSidebar from '../components/dashboard/AdminSidebar'
import DashboardHeader from '../components/dashboard/DashboardHeader'
import DashboardMobileNav from '../components/dashboard/DashboardMobileNav'
import ConfirmDialog from '../components/dashboard/ConfirmDialog'
import {
  getAdminTabPath,
  resolveAdminTabFromPath,
  type AdminTab,
} from '../components/dashboard/adminRoutes'
import AnalyticsTab from '../components/dashboard/AnalyticsTab'
import ProjectsTab from '../components/dashboard/ProjectsTab'
import SkillsTab from '../components/dashboard/SkillsTab'
import CredentialsTab from '../components/dashboard/CredentialsTab'
import CommunityTab from '../components/dashboard/CommunityTab'
import ProfileTab from '../components/dashboard/ProfileTab'
import MessagesDrawer from '../components/dashboard/MessagesDrawer'

interface ConfirmRequest {
  title: string
  message: string
  confirmLabel?: string
  variant?: 'danger' | 'primary'
  action: () => Promise<boolean>
}

export default function DashboardPage(): ReactElement {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const activeTab = resolveAdminTabFromPath(pathname)

  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false)
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null)
  const [confirmBusy, setConfirmBusy] = useState<boolean>(false)

  const {
    loading,
    toast,
    dismissToast,
    pendingCommentsCount,
    profile,
    projects,
    skills,
    credentials,
    messages,
    announcements,
    polls,
    analytics,
    analyticsRange,
    setAnalyticsRange,
    savingProject,
    uploadingAvatar,
    uploadingBanner,
    loadAllData,
    updateAvailability,
    updateProfile,
    uploadAvatar,
    removeAvatar,
    uploadBanner,
    removeBanner,
    updateBannerPosition,
    toggleAcceptMessages,
    saveProject,
    deleteProject,
    saveSkill,
    deleteSkill,
    saveCredential,
    deleteCredential,
    toggleMessageRead,
    deleteMessage,
    saveAnnouncement,
    deleteAnnouncement,
    toggleCommentApproval,
    approveAllComments,
    deleteAnnouncementComment,
    createPoll,
    togglePollActive,
    deletePoll,
  } = useDashboardData()

  const unreadMessagesCount = useMemo(() => {
    return messages.filter((m) => !m.is_read).length
  }, [messages])

  const handleSelectTab = (tab: AdminTab): void => {
    const nextPath = getAdminTabPath(tab)
    if (pathname !== nextPath) {
      navigate(nextPath)
    }
  }

  const handleSignOut = async (): Promise<void> => {
    await portfolioService.signOutSupabase()
    navigate('/admin/login', { replace: true })
  }

  const handleConfirmExecute = async (): Promise<void> => {
    if (!confirmRequest || confirmBusy) return
    setConfirmBusy(true)
    try {
      await confirmRequest.action()
      setConfirmRequest(null)
    } finally {
      setConfirmBusy(false)
    }
  }

  const requestDeleteProject = (p: DbProject): void => {
    setConfirmRequest({
      title: 'Supprimer ce projet ?',
      message: `Le projet « ${p.title} » et ses associations de compétences seront définitivement supprimés.`,
      confirmLabel: 'Supprimer le projet',
      action: () => deleteProject(p),
    })
  }

  const requestDeleteSkill = (s: DbSkill): void => {
    setConfirmRequest({
      title: 'Supprimer cette compétence ?',
      message: `La compétence « ${s.name} » sera retirée du catalogue.`,
      confirmLabel: 'Supprimer',
      action: () => deleteSkill(s),
    })
  }

  const requestDeleteCredential = (cred: DbCredential): void => {
    setConfirmRequest({
      title: 'Supprimer ce justificatif ?',
      message: `Le document « ${cred.title} » (${cred.issuer}) ainsi que son fichier joint seront supprimés.`,
      confirmLabel: 'Supprimer',
      action: () => deleteCredential(cred),
    })
  }

  const requestDeleteMessage = (msg: ContactMessage): void => {
    setConfirmRequest({
      title: 'Supprimer ce message ?',
      message: `Le message direct envoyé par ${msg.name} sera définitivement effacé.`,
      confirmLabel: 'Supprimer',
      action: () => deleteMessage(msg),
    })
  }

  const requestDeleteAnnouncement = (id: string, title: string): void => {
    setConfirmRequest({
      title: 'Supprimer cette annonce ?',
      message: `L’annonce « ${title} » et l’ensemble de ses commentaires seront supprimés.`,
      confirmLabel: 'Supprimer l’annonce',
      action: () => deleteAnnouncement(id, title),
    })
  }

  const requestDeleteComment = (commentId: string, authorName: string): void => {
    setConfirmRequest({
      title: 'Supprimer ce commentaire ?',
      message: `Le commentaire rédigé par ${authorName} sera définitivement supprimé.`,
      confirmLabel: 'Supprimer',
      action: () => deleteAnnouncementComment(commentId),
    })
  }

  const requestDeletePoll = (pollId: string, question: string): void => {
    setConfirmRequest({
      title: 'Supprimer ce sondage ?',
      message: `Le sondage « ${question} » et tous ses votes seront définitivement supprimés.`,
      confirmLabel: 'Supprimer le sondage',
      action: () => deletePoll(pollId, question),
    })
  }

  return (
    <div className="min-h-screen bg-paper text-ink flex transition-colors duration-200">
      {/* ============================================================== */}
      {/* BARRE LATÉRALE FIXE (Desktop) & TIROIR (< lg)                  */}
      {/* ============================================================== */}
      <AdminSidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenMessages={() => setIsDrawerOpen(true)}
        onSignOut={handleSignOut}
        profile={profile}
        counts={{
          projects: projects.length,
          skills: skills.length,
          credentials: credentials.length,
          community: announcements.length + polls.length,
          unreadMessages: unreadMessagesCount,
          pendingComments: pendingCommentsCount,
        }}
        mobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* ============================================================== */}
      {/* ZONE DE TRAVAIL PRINCIPALE                                     */}
      {/* ============================================================== */}
      <div className="flex-1 min-w-0 flex flex-col">
        <DashboardHeader
          activeTab={activeTab}
          profile={profile}
          loading={loading}
          unreadMessagesCount={unreadMessagesCount}
          onRefresh={loadAllData}
          onOpenMessages={() => setIsDrawerOpen(true)}
          onOpenSidebar={() => setIsMobileSidebarOpen(true)}
          onUpdateAvailability={updateAvailability}
        />

        <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 md:pb-12">
          {activeTab === 'analytics' && (
            <AnalyticsTab
              analytics={analytics}
              analyticsRange={analyticsRange}
              setAnalyticsRange={setAnalyticsRange}
              projects={projects}
              credentials={credentials}
              announcements={announcements}
              messages={messages}
              unreadMessagesCount={unreadMessagesCount}
              pendingCommentsCount={pendingCommentsCount}
              onOpenMessages={() => setIsDrawerOpen(true)}
              onNavigateTab={handleSelectTab}
            />
          )}

          {activeTab === 'projects' && (
            <ProjectsTab
              projects={projects}
              skills={skills}
              savingProject={savingProject}
              onSaveProject={saveProject}
              onDeleteProject={requestDeleteProject}
            />
          )}

          {activeTab === 'skills' && (
            <SkillsTab
              skills={skills}
              onSaveSkill={saveSkill}
              onDeleteSkill={requestDeleteSkill}
            />
          )}

          {activeTab === 'credentials' && (
            <CredentialsTab
              credentials={credentials}
              onSaveCredential={saveCredential}
              onDeleteCredential={requestDeleteCredential}
            />
          )}

          {activeTab === 'community' && (
            <CommunityTab
              announcements={announcements}
              polls={polls}
              onSaveAnnouncement={saveAnnouncement}
              onDeleteAnnouncement={requestDeleteAnnouncement}
              onToggleCommentApproval={toggleCommentApproval}
              onApproveAllComments={approveAllComments}
              onDeleteComment={requestDeleteComment}
              onCreatePoll={createPoll}
              onTogglePollActive={togglePollActive}
              onDeletePoll={requestDeletePoll}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileTab
              profile={profile}
              uploadingAvatar={uploadingAvatar}
              uploadingBanner={uploadingBanner}
              onUpdateAvailability={updateAvailability}
              onUpdateProfile={updateProfile}
              onUploadAvatar={uploadAvatar}
              onRemoveAvatar={removeAvatar}
              onUploadBanner={uploadBanner}
              onRemoveBanner={removeBanner}
              onUpdateBannerPosition={updateBannerPosition}
            />
          )}
        </div>
      </div>

      {/* ============================================================== */}
      {/* TOAST FLOTTANT ACCESSIBLE                                      */}
      {/* ============================================================== */}
      {toast && (
        <div
          role={toast.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 max-w-sm px-4 py-3 rounded-xl border text-xs sm:text-sm font-medium flex items-center gap-3 shadow-xl backdrop-blur-md transition-all ${toast.type === 'success'
              ? 'bg-surface/95 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
              : 'bg-surface/95 border-rose-500/40 text-rose-700 dark:text-rose-300'
            }`}
        >
          <Icon
            name={toast.type === 'success' ? 'checkCircle' : 'alert'}
            className="size-4 shrink-0"
          />
          <span className="flex-1">{toast.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Fermer la notification"
            className="p-1 rounded hover:bg-surface-elevated text-muted hover:text-ink transition-colors cursor-pointer shrink-0"
          >
            <Icon name="close" className="size-3.5" />
          </button>
        </div>
      )}

      {/* ============================================================== */}
      {/* TIROIR MESSAGERIE DIRECTE                                      */}
      {/* ============================================================== */}
      <MessagesDrawer
        isOpen={isDrawerOpen}
        pauseFocusTrap={Boolean(confirmRequest)}
        onClose={() => setIsDrawerOpen(false)}
        profile={profile}
        messages={messages}
        unreadMessagesCount={unreadMessagesCount}
        onToggleAcceptMessages={toggleAcceptMessages}
        onToggleRead={toggleMessageRead}
        onDeleteMessage={requestDeleteMessage}
      />

      {/* ============================================================== */}
      {/* DIALOGUE DE CONFIRMATION ACCESSIBLE                            */}
      {/* ============================================================== */}
      <ConfirmDialog
        isOpen={Boolean(confirmRequest)}
        title={confirmRequest?.title ?? ''}
        message={confirmRequest?.message ?? ''}
        confirmLabel={confirmRequest?.confirmLabel ?? 'Supprimer'}
        variant={confirmRequest?.variant ?? 'danger'}
        loading={confirmBusy}
        onConfirm={handleConfirmExecute}
        onCancel={() => {
          if (!confirmBusy) setConfirmRequest(null)
        }}
      />

      {/* ============================================================== */}
      {/* BARRE MOBILE À 5 EMPLACEMENTS                                  */}
      {/* ============================================================== */}
      <DashboardMobileNav
        activeTab={activeTab}
        setActiveTab={handleSelectTab}
        unreadMessagesCount={unreadMessagesCount}
        pendingCommentsCount={pendingCommentsCount}
        onOpenMessages={() => setIsDrawerOpen(true)}
        onOpenMenu={() => setIsMobileSidebarOpen(true)}
      />
    </div>
  )
}
