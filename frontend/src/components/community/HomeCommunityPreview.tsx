import type { ReactElement } from 'react'
import { useAnnouncements, usePolls } from '../../hooks/usePortfolioData'
import SectionHeader from '../SectionHeader'
import AnnouncementCard from './AnnouncementCard'
import PollCard from './PollCard'

export default function HomeCommunityPreview(): ReactElement | null {
  const { announcements, loading: loadingAnn } = useAnnouncements()
  const { polls, loading: loadingPolls } = usePolls()

  if (!loadingAnn && !loadingPolls && announcements.length === 0 && polls.length === 0) {
    return null
  }

  const leadAnnouncement = announcements[0]
  const activePoll = polls.find((p) => p.is_active) || polls[0]
  const hasBoth = Boolean(leadAnnouncement && activePoll)

  return (
    <section
      id="actualites"
      aria-labelledby="home-community-title"
      className="py-10 md:py-16 border-b border-line transition-colors"
    >
      <div className="container-custom">
        <div className="section-rail">
          <SectionHeader
            id="home-community-title"
            title="En cours & sondages"
            context="Chantiers du moment, événements à venir et avis de la communauté."
            link={{
              to: '/actualites',
              label: 'Tout voir & participer',
            }}
          />

          <div className="min-w-0">
            {loadingAnn || loadingPolls ? (
              <div className="h-44 rounded-xl border border-line bg-surface animate-pulse" />
            ) : (
              <div
                className={`grid grid-cols-1 ${
                  hasBoth ? 'lg:grid-cols-2' : 'max-w-xl'
                } gap-5 items-start`}
              >
                {leadAnnouncement && <AnnouncementCard announcement={leadAnnouncement} compact />}
                {activePoll && <PollCard poll={activePoll} />}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
