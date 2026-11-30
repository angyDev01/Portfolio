import { useEffect, useState, type ReactElement } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { DEFAULT_PROFILE_CONTACT } from '../config/defaults'
import {
  useCredentials,
  useProfile,
  useProjects,
  useSkills,
} from '../hooks/usePortfolioData'
import { portfolioService } from '../services/portfolioService'
import { sanitizeUrl } from '../utils/security'
import SectionHeader from './SectionHeader'
import AboutVideoPlayer from './AboutVideoPlayer'
import AvatarImage from './AvatarImage'
import Icon, { type IconName } from './Icon'
import RichText from './RichText'

const FALLBACK_BIO: readonly string[] = [
  "Ouvert aux collaborations en présentiel comme en télétravail à l'international, je conçois des applications web complètes en reliant la rigueur du backend à la fluidité du frontend. Mon parcours de développeur Full-Stack s'est construit autour d'une conviction simple : c'est en réalisant des projets concrets de bout en bout qu'on progresse vraiment et qu'on maîtrise son métier.",
  "Au quotidien, j'accorde une attention particulière à trois piliers : le clean code pour que chaque module reste lisible et maintenable dans le temps, l'ergonomie pour offrir des interfaces claires et réactives sur mobile comme sur ordinateur, et la sécurité dès la conception — de la modélisation PostgreSQL et des règles d'accès strictes (RLS) jusqu'à la validation des entrées côté client et serveur.",
  "Curieux et pragmatique, j'aime apprendre en continu, tester ce que je livre et travailler dans la transparence avec des équipes ou porteurs de projets exigeants. Qu'il s'agisse de rejoindre une équipe technique en plein essor ou de donner vie à un nouveau produit web, je m'investis avec sérieux, écoute et envie de bien faire.",
]

const FALLBACK_STACK: readonly string[] = ['React', 'TypeScript', 'Node.js', 'PostgreSQL']

interface WorkingPillar {
  icon: IconName
  accentCls: string
  title: string
  description: string
}

const WORKING_PILLARS: readonly WorkingPillar[] = [
  {
    icon: 'code',
    accentCls: 'text-indigo',
    title: 'Des fondations solides',
    description:
      'Modélisation relationnelle PostgreSQL, sécurité des accès et validation stricte pour des applications fiables dès le premier jour.',
  },
  {
    icon: 'sparkles',
    accentCls: 'text-mango-text',
    title: "Un soin réel pour l'interface",
    description:
      "Des écrans rapides, lisibles sur mobile comme sur ordinateur, où la hiérarchie visuelle aide vraiment l'utilisateur.",
  },
  {
    icon: 'trending',
    accentCls: 'text-indigo',
    title: 'Apprendre par le concret',
    description:
      "Chaque projet est l'occasion de tester, mesurer, documenter et écrire un code plus clair pour toute l'équipe.",
  },
]

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]
  if (!first) return 'YA'
  if (parts.length === 1) return first.slice(0, 2).toUpperCase()
  const last = parts[parts.length - 1]
  return `${first[0] ?? ''}${last?.[0] ?? ''}`.toUpperCase() || 'YA'
}

export default function About(): ReactElement {
  const { pathname } = useLocation()
  const isAboutRoute = pathname === '/a-propos'
  const [expandedBio, setExpandedBio] = useState<boolean>(isAboutRoute)

  useEffect(() => {
    if (isAboutRoute) {
      setExpandedBio(true)
    }
  }, [isAboutRoute])

  const { profile, loading: loadingProfile } = useProfile()
  const { projects, loading: loadingProjects } = useProjects()
  const { skills, loading: loadingSkills } = useSkills()
  const { credentials } = useCredentials()

  const fullBio =
    profile?.full_bio && Array.isArray(profile.full_bio) && profile.full_bio.length > 0
      ? profile.full_bio
      : FALLBACK_BIO
  const visibleBio = expandedBio ? fullBio : fullBio.slice(0, 1)

  const availabilityStatus = profile
    ? profile.availability_status || (profile.is_available ? 'available' : 'employed')
    : 'available'

  const statusText =
    profile?.status_label ||
    (availabilityStatus === 'employed'
      ? 'En poste'
      : availabilityStatus === 'unavailable'
        ? 'Non disponible'
        : 'Disponible')

  const statusDotCls =
    availabilityStatus === 'available'
      ? 'bg-mango'
      : availabilityStatus === 'employed'
        ? 'bg-indigo'
        : 'bg-muted'

  const featuredSkills = [...skills]
    .sort((a, b) => Number(b.is_featured) - Number(a.is_featured))
    .map((s) => s.name)
    .slice(0, 5)
  const topSkills = featuredSkills.length > 0 ? featuredSkills : FALLBACK_STACK

  const locationSummary = profile?.location || DEFAULT_PROFILE_CONTACT.location
  const profileName = profile?.name || 'Yao Jean Angoa'
  const profileRole = profile?.role || 'Développeur Full-Stack Web'
  const initials = getInitials(profileName)

  const safeGithubUrl = sanitizeUrl(profile?.github_url || DEFAULT_PROFILE_CONTACT.githubUrl, '')
  const safeLinkedinUrl = sanitizeUrl(
    profile?.linkedin_url || DEFAULT_PROFILE_CONTACT.linkedinUrl,
    ''
  )
  const recipientEmail = profile?.email || DEFAULT_PROFILE_CONTACT.email
  const safeMailtoUrl = sanitizeUrl(`mailto:${recipientEmail}`, '')

  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className="py-10 md:py-16 transition-colors"
    >
      <div className="container-custom">
        <div className="section-rail">
          <SectionHeader
            id="about-title"
            title="À propos"
            context="Parcours, méthode de travail et ce qui m'anime au quotidien."
            link={{
              to: '/contact',
              label: 'Prendre contact',
            }}
          />

          <div className="min-w-0">
            {/* Bloc 1 : Récit éditorial + Carte portrait & repères */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              <div className="lg:col-span-7 min-w-0">
                <h3 className="text-[21px] sm:text-[25px] font-semibold leading-[1.25] tracking-[-0.02em] text-ink mb-4">
                  Relier la solidité d&apos;une base de données bien pensée au plaisir d&apos;une
                  interface simple et rapide.
                </h3>

                <div className="space-y-4 text-base sm:text-[17px] leading-[1.7] text-muted max-w-[62ch]">
                  {visibleBio.map((paragraph, index) => (
                    <p key={index} className={index === 0 ? 'text-ink/90' : undefined}>
                      <RichText text={paragraph} />
                    </p>
                  ))}
                </div>

                {fullBio.length > 1 && (
                  <button
                    type="button"
                    aria-expanded={expandedBio}
                    onClick={() => setExpandedBio((prev) => !prev)}
                    className="btn-tactile mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-indigo hover:underline underline-offset-4 cursor-pointer"
                  >
                    <span>
                      {expandedBio ? 'Réduire la biographie' : `Lire la suite (${fullBio.length - 1} paragraphe${fullBio.length - 1 > 1 ? 's' : ''})`}
                    </span>
                  </button>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium">
                  <Link
                    to="/projets"
                    onMouseEnter={() => portfolioService.prefetch('projects')}
                    className="inline-flex items-center gap-1.5 text-indigo hover:text-indigo-hover hover:underline underline-offset-4 transition-colors"
                  >
                    <span>Parcourir mes réalisations</span>
                    <Icon name="arrowRight" className="size-4" />
                  </Link>

                  {credentials.length > 0 && (
                    <Link
                      to="/parcours"
                      className="inline-flex items-center gap-1.5 text-ink hover:text-indigo hover:underline underline-offset-4 transition-colors"
                    >
                      <Icon name="graduationCap" className="size-4 text-indigo" />
                      <span>Voir mes diplômes et certifications</span>
                    </Link>
                  )}
                </div>
              </div>

              <aside
                aria-label="Portrait et repères clés"
                className="lg:col-span-5 rounded-2xl bg-surface border border-line p-5 sm:p-6"
              >
                {/* En-tête portrait */}
                <div className="flex items-center gap-4">
                  <AvatarImage
                    src={profile?.avatar_url}
                    alt={profileName}
                    initials={initials}
                    className="size-16 ring-2 ring-paper border border-line bg-surface-elevated"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="text-base sm:text-lg font-semibold text-ink truncate">
                      {profileName}
                    </p>
                    <p className="text-xs sm:text-sm text-muted truncate">{profileRole}</p>

                    <div className="mt-1.5 inline-flex items-center gap-2 text-xs font-medium text-ink">
                      <span className="relative flex size-2 shrink-0" aria-hidden="true">
                        {availabilityStatus === 'available' && (
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-mango opacity-75" />
                        )}
                        <span
                          className={`relative inline-flex rounded-full size-2 ${statusDotCls}`}
                        />
                      </span>
                      <span>{statusText}</span>
                    </div>
                  </div>
                </div>

                {/* Bandeau d'indicateurs réels */}
                <div className="grid grid-cols-3 gap-2 border-t border-b border-line py-4 my-5 text-center">
                  <Link
                    to="/projets"
                    onMouseEnter={() => portfolioService.prefetch('projects')}
                    className="group rounded-lg py-1 px-1 hover:bg-paper transition-colors"
                  >
                    <span className="block font-mono tabular-nums text-lg font-semibold text-ink group-hover:text-indigo transition-colors">
                      {loadingProjects ? '—' : String(projects.length)}
                    </span>
                    <span className="block text-xs text-muted">
                      {projects.length === 1 ? 'Projet' : 'Projets'}
                    </span>
                  </Link>

                  <Link
                    to="/competences"
                    onMouseEnter={() => portfolioService.prefetch('skills')}
                    className="group rounded-lg py-1 px-1 hover:bg-paper transition-colors"
                  >
                    <span className="block font-mono tabular-nums text-lg font-semibold text-ink group-hover:text-indigo transition-colors">
                      {loadingSkills ? '—' : String(skills.length)}
                    </span>
                    <span className="block text-xs text-muted">
                      {skills.length === 1 ? 'Outil' : 'Outils'}
                    </span>
                  </Link>

                  {credentials.length > 0 ? (
                    <Link
                      to="/parcours"
                      className="group rounded-lg py-1 px-1 hover:bg-paper transition-colors"
                    >
                      <span className="block font-mono tabular-nums text-lg font-semibold text-ink group-hover:text-indigo transition-colors">
                        {String(credentials.length)}
                      </span>
                      <span className="block text-xs text-muted">
                        {credentials.length === 1 ? 'Certif' : 'Certifs'}
                      </span>
                    </Link>
                  ) : (
                    <div className="py-1 px-1">
                      <span className="block font-mono tabular-nums text-lg font-semibold text-ink">
                        24h
                      </span>
                      <span className="block text-xs text-muted">Réponse</span>
                    </div>
                  )}
                </div>

                {/* Repères concis */}
                <div className="space-y-3 text-sm">
                  <div>
                    <p className="text-xs text-muted mb-1">Localisation</p>
                    {loadingProfile ? (
                      <div
                        className="h-4 w-40 rounded bg-line/60 animate-pulse"
                        aria-hidden="true"
                      />
                    ) : (
                      <p className="font-medium text-ink leading-snug">{locationSummary}</p>
                    )}
                  </div>

                  <div>
                    <p className="text-xs text-muted mb-1.5">Cœur de stack</p>
                    <div className="flex flex-wrap gap-1.5">
                      {topSkills.map((skillName) => (
                        <span
                          key={skillName}
                          className="px-2.5 py-1 rounded-md bg-paper border border-line text-xs font-medium text-ink"
                        >
                          {skillName}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Pied de carte : réseaux & contact */}
                <div className="mt-5 pt-4 border-t border-line flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-muted">
                  {safeGithubUrl && (
                    <a
                      href={safeGithubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 hover:text-indigo transition-colors"
                    >
                      <Icon name="github" className="size-3.5" />
                      <span>GitHub</span>
                    </a>
                  )}

                  {safeLinkedinUrl && (
                    <a
                      href={safeLinkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:text-indigo transition-colors"
                    >
                      <span>LinkedIn</span>
                      <Icon name="external" className="size-3 opacity-75" />
                    </a>
                  )}

                  {safeMailtoUrl && (
                    <a
                      href={safeMailtoUrl}
                      className="inline-flex items-center gap-1.5 hover:text-indigo transition-colors"
                    >
                      <Icon name="mail" className="size-3.5" />
                      <span>Email</span>
                    </a>
                  )}
                </div>
              </aside>
            </div>

            {/* Bloc 2 : Ce qui guide ma façon de travailler */}
            <div className="mt-7">
              <h3 className="text-base font-semibold text-ink mb-3.5">
                Ce qui guide ma façon de travailler
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 border-t border-b border-line divide-y md:divide-y-0 md:divide-x divide-line">
                {WORKING_PILLARS.map((pillar) => (
                  <div
                    key={pillar.title}
                    className="py-4 md:py-5 md:px-6 first:md:pl-0 last:md:pr-0"
                  >
                    <div className="flex items-center gap-2">
                      <Icon name={pillar.icon} className={`size-4 shrink-0 ${pillar.accentCls}`} />
                      <h4 className="text-sm font-semibold text-ink">{pillar.title}</h4>
                    </div>
                    <p className="text-sm leading-relaxed text-muted mt-1.5">{pillar.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Bloc 3 : Présentation Vidéo */}
            <AboutVideoPlayer
              posterUrl="/videos/poster.jpg"
              profileName={profileName}
              className="mt-6"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
