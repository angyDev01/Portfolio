import { useState, useEffect, useRef, useMemo, type FormEvent, type ReactElement } from 'react'
import Icon from '../Icon'
import AvatarImage from '../AvatarImage'
import ShareButton from '../ShareButton'
import LinkInsertControl from './LinkInsertControl'
import type { DbProfile, AvailabilityStatusType } from '../../types/database'
import {
  BANNER_OBJECT_POSITION_CLASS,
  BANNER_POSITION_OPTIONS,
  getBannerPosition,
  type BannerPosition,
} from '../../utils/bannerPosition'
import {
  ADMIN_BTN_PRIMARY_CLS,
  ADMIN_BTN_SECONDARY_CLS,
  ADMIN_CARD_CLS,
  ADMIN_INPUT_CLS,
  ADMIN_LABEL_CLS,
} from './AdminPrimitives'

interface ProfileTabProps {
  profile: DbProfile | null
  uploadingAvatar: boolean
  uploadingBanner: boolean
  onUpdateAvailability: (status: AvailabilityStatusType) => Promise<boolean>
  onUpdateProfile: (payload: Partial<DbProfile>) => Promise<boolean>
  onUploadAvatar: (file: File) => Promise<boolean>
  onRemoveAvatar: () => Promise<boolean>
  onUploadBanner: (file: File) => Promise<boolean>
  onRemoveBanner: () => Promise<boolean>
  onUpdateBannerPosition: (position: BannerPosition) => Promise<boolean>
}

function buildProfileFormState(profile: DbProfile | null) {
  if (!profile) {
    return {
      name: 'Yao Jean Angoa',
      alias: "Angy's",
      role: 'Développeur Full-Stack Junior',
      short_bio:
        "Développeur Full-Stack autodidacte passionné par la conception d'applications web modernes, réactives et performantes sous React, Vite et Node.js.",
      full_bio_text: [
        "Ouvert aux collaborations en présentiel comme en télétravail à l'international, je conçois des applications web complètes en reliant la rigueur du backend à la fluidité du frontend. Mon parcours de développeur Full-Stack s'est construit autour d'une conviction simple : c'est en réalisant des projets concrets de bout en bout qu'on progresse vraiment et qu'on maîtrise son métier.",
        "Au quotidien, j'accorde une attention particulière à trois piliers : le clean code pour que chaque module reste lisible et maintenable dans le temps, l'ergonomie pour offrir des interfaces claires et réactives sur mobile comme sur ordinateur, et la sécurité dès la conception — de la modélisation PostgreSQL et des règles d'accès strictes (RLS) jusqu'à la validation des entrées côté client et serveur.",
        "Curieux et pragmatique, j'aime apprendre en continu, tester ce que je livre et travailler dans la transparence avec des équipes ou porteurs de projets exigeants. Qu'il s'agisse de rejoindre une équipe technique en plein essor ou de donner vie à un nouveau produit web, je m'investis avec sérieux, écoute et envie de bien faire.",
      ].join('\n\n'),
      github_url: 'https://github.com/angyDev01',
      linkedin_url: 'https://www.linkedin.com/in/angy-dev-532293357',
      twitter_url: 'https://x.com/Angy656261',
      facebook_url: 'https://www.facebook.com/share/1FGHSoJjo9/',
      phone: '+225 07 20 64 65 26',
      phone_secondary: '+225 05 66 40 29 73',
      whatsapp_url: 'https://wa.me/2250720646526',
      location: "Abidjan, Côte d'Ivoire (Ouvert au télétravail / remote)",
      status_label: 'Disponible',
    }
  }

  return {
    name: profile.name || '',
    alias: profile.alias || '',
    role: profile.role || '',
    short_bio: profile.short_bio || '',
    full_bio_text: Array.isArray(profile.full_bio)
      ? profile.full_bio.join('\n\n')
      : typeof profile.full_bio === 'string'
        ? profile.full_bio
        : '',
    github_url: profile.github_url || '',
    linkedin_url: profile.linkedin_url || '',
    twitter_url: profile.twitter_url || '',
    facebook_url: profile.facebook_url || '',
    phone: profile.phone || '',
    phone_secondary: profile.phone_secondary || '',
    whatsapp_url: profile.whatsapp_url || '',
    location: profile.location || '',
    status_label: profile.status_label || 'Disponible',
  }
}

export default function ProfileTab({
  profile,
  uploadingAvatar,
  uploadingBanner,
  onUpdateAvailability,
  onUpdateProfile,
  onUploadAvatar,
  onRemoveAvatar,
  onUploadBanner,
  onRemoveBanner,
  onUpdateBannerPosition,
}: ProfileTabProps): ReactElement {
  const avatarInputRef = useRef<HTMLInputElement | null>(null)
  const bannerInputRef = useRef<HTMLInputElement | null>(null)
  const shortBioRef = useRef<HTMLTextAreaElement | null>(null)
  const fullBioRef = useRef<HTMLTextAreaElement | null>(null)
  const bannerPosition = getBannerPosition(profile?.banner_url)

  const baselineForm = useMemo(() => buildProfileFormState(profile), [profile])
  const [form, setForm] = useState(baselineForm)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setForm(baselineForm)
  }, [baselineForm])

  const isDirty = useMemo(() => {
    if (!profile) return false
    return (Object.keys(baselineForm) as Array<keyof typeof baselineForm>).some(
      (key) => form[key] !== baselineForm[key]
    )
  }, [form, baselineForm, profile])

  const availabilityStatus: AvailabilityStatusType = profile?.availability_status || 'available'

  const handleAvatarFileSelect = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0]
    if (!file) return
    await onUploadAvatar(file)
    if (avatarInputRef.current) avatarInputRef.current.value = ''
    e.target.value = ''
  }

  const handleBannerFileSelect = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0]
    if (!file) return
    await onUploadBanner(file)
    if (bannerInputRef.current) bannerInputRef.current.value = ''
    e.target.value = ''
  }

  const handleAvatarRemove = async (): Promise<void> => {
    if (avatarInputRef.current) avatarInputRef.current.value = ''
    await onRemoveAvatar()
  }

  const handleFormSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    if (saving) return

    const paragraphs = form.full_bio_text
      .split('\n')
      .map((p) => p.trim())
      .filter((p) => p.length > 0)

    setSaving(true)
    try {
      await onUpdateProfile({
        name: form.name.trim(),
        alias: form.alias.trim() || undefined,
        role: form.role.trim() || undefined,
        short_bio: form.short_bio.trim(),
        full_bio: paragraphs,
        github_url: form.github_url.trim() || undefined,
        linkedin_url: form.linkedin_url.trim() || undefined,
        twitter_url: form.twitter_url.trim() || undefined,
        facebook_url: form.facebook_url.trim() || undefined,
        phone: form.phone.trim() || undefined,
        phone_secondary: form.phone_secondary.trim() || undefined,
        whatsapp_url: form.whatsapp_url.trim() || undefined,
        location: form.location.trim() || undefined,
        status_label: form.status_label.trim(),
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* ============================================================== */}
      {/* COLONNE PRINCIPALE : MÉDIAS & FORMULAIRE D'IDENTITÉ            */}
      {/* ============================================================== */}
      <form
        id="profile-settings-form"
        onSubmit={handleFormSubmit}
        className="lg:col-span-8 space-y-6"
      >
        {/* Bloc 1 : Médias (Avatar & Bannière) */}
        <section className={`${ADMIN_CARD_CLS} p-5 sm:p-6 space-y-5`}>
          <div>
            <h2 className="text-base font-semibold text-ink">Médias du profil</h2>
            <p className="text-xs text-muted mt-0.5">
              Photo de profil et bannière panoramique affichées en haut de la page d’accueil.
            </p>
          </div>

          {/* Avatar */}
          <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl bg-paper border border-line">
            <AvatarImage
              src={profile?.avatar_url}
              alt="Avatar prévisualisation"
              className="size-16 border-2 border-indigo shrink-0"
            />
            <div className="flex-1 space-y-2 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <label className="btn-tactile cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo hover:bg-indigo-hover text-indigo-fg text-xs font-medium transition-colors">
                  <Icon name="sparkles" className="size-3.5" />
                  <span>{uploadingAvatar ? 'Téléversement...' : 'Changer l’avatar'}</span>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    disabled={uploadingAvatar}
                    onChange={handleAvatarFileSelect}
                    className="hidden"
                  />
                </label>
                {profile?.avatar_url && (
                  <button
                    type="button"
                    onClick={handleAvatarRemove}
                    className="px-3 py-1.5 rounded-lg border border-line bg-surface hover:bg-rose-500/10 hover:border-rose-500/30 hover:text-rose-600 text-xs font-medium text-muted transition-colors cursor-pointer"
                  >
                    Retirer
                  </button>
                )}
              </div>
              <p className="text-xs text-muted">
                Formats : JPG, PNG, WebP ou AVIF (max 5 Mo).
              </p>
            </div>
          </div>

          {/* Bannière */}
          <div className="p-4 rounded-xl bg-paper border border-line space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-ink">
                  Bannière de couverture (16:5)
                </h3>
                <p className="text-xs text-muted">
                  Format recommandé : 1600 × 500 px ou 1920 × 600 px.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="btn-tactile cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-surface hover:bg-surface-elevated border border-line text-ink text-xs font-medium transition-colors">
                  <Icon name="image" className="size-3.5 text-indigo" />
                  <span>
                    {uploadingBanner
                      ? 'Téléversement...'
                      : profile?.banner_url
                        ? 'Changer la bannière'
                        : 'Importer une bannière'}
                  </span>
                  <input
                    ref={bannerInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    disabled={uploadingBanner}
                    onChange={handleBannerFileSelect}
                    className="hidden"
                  />
                </label>
                {profile?.banner_url && (
                  <button
                    type="button"
                    onClick={() => void onRemoveBanner()}
                    className="px-3 py-1.5 rounded-lg border border-line bg-surface hover:bg-rose-500/10 hover:border-rose-500/30 hover:text-rose-600 text-xs font-medium text-muted transition-colors cursor-pointer"
                  >
                    Retirer
                  </button>
                )}
              </div>
            </div>

            {profile?.banner_url ? (
              <div className="space-y-2.5">
                <div className="overflow-hidden rounded-lg border border-line bg-surface">
                  <img
                    key={profile.banner_url}
                    src={profile.banner_url}
                    alt="Aperçu bannière"
                    className={`w-full aspect-[16/5] object-cover ${BANNER_OBJECT_POSITION_CLASS[bannerPosition]} block`}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-muted">Cadrage vertical :</span>
                  <div
                    role="group"
                    aria-label="Cadrage vertical de la photo de couverture"
                    className="inline-flex rounded-lg border border-line bg-surface p-0.5 gap-0.5"
                  >
                    {BANNER_POSITION_OPTIONS.map((opt) => {
                      const active = bannerPosition === opt.value
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => void onUpdateBannerPosition(opt.value)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${active
                              ? 'bg-indigo text-indigo-fg'
                              : 'text-muted hover:text-ink'
                            }`}
                        >
                          {opt.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-20 rounded-lg border border-dashed border-line flex items-center justify-center text-xs text-muted">
                Aucune bannière configurée
              </div>
            )}
          </div>
        </section>

        {/* Bloc 2 : Identité & Biographies */}
        <section className={`${ADMIN_CARD_CLS} p-5 sm:p-6 space-y-4`}>
          <div>
            <h2 className="text-base font-semibold text-ink">Identité & biographies</h2>
            <p className="text-xs text-muted mt-0.5">
              Textes éditoriaux affichés dans l’en-tête Hero et la section À propos.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-name" className={ADMIN_LABEL_CLS}>
                Nom complet <span className="text-rose-500">*</span>
              </label>
              <input
                id="profile-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={ADMIN_INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="profile-alias" className={ADMIN_LABEL_CLS}>
                Alias / Surnom
              </label>
              <input
                id="profile-alias"
                type="text"
                value={form.alias}
                onChange={(e) => setForm({ ...form, alias: e.target.value })}
                className={ADMIN_INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="profile-role" className={ADMIN_LABEL_CLS}>
                Titre / Rôle
              </label>
              <input
                id="profile-role"
                type="text"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className={ADMIN_INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="profile-status-label" className={ADMIN_LABEL_CLS}>
                Libellé du badge de disponibilité
              </label>
              <input
                id="profile-status-label"
                type="text"
                value={form.status_label}
                onChange={(e) => setForm({ ...form, status_label: e.target.value })}
                className={ADMIN_INPUT_CLS}
              />
            </div>
          </div>

          <div>
            <LinkInsertControl
              label="Bio courte (Section Hero)"
              htmlFor="profile-short-bio"
              required
              labelClassName="text-xs font-medium text-ink"
              fieldRef={shortBioRef}
              value={form.short_bio}
              onChange={(nextValue) =>
                setForm((prev) => ({ ...prev, short_bio: nextValue }))
              }
            />
            <textarea
              ref={shortBioRef}
              id="profile-short-bio"
              rows={2}
              required
              value={form.short_bio}
              onChange={(e) => setForm({ ...form, short_bio: e.target.value })}
              className={`${ADMIN_INPUT_CLS} resize-y`}
            />
          </div>

          <div>
            <LinkInsertControl
              label="Bio détaillée (Section À propos — séparez les paragraphes par une ligne vide)"
              htmlFor="profile-full-bio"
              required
              labelClassName="text-xs font-medium text-ink"
              fieldRef={fullBioRef}
              value={form.full_bio_text}
              onChange={(nextValue) =>
                setForm((prev) => ({ ...prev, full_bio_text: nextValue }))
              }
            />
            <textarea
              ref={fullBioRef}
              id="profile-full-bio"
              rows={5}
              required
              value={form.full_bio_text}
              onChange={(e) => setForm({ ...form, full_bio_text: e.target.value })}
              className={`${ADMIN_INPUT_CLS} resize-y leading-relaxed`}
            />
          </div>
        </section>

        {/* Bloc 3 : Réseaux sociaux & Coordonnées */}
        <section className={`${ADMIN_CARD_CLS} p-5 sm:p-6 space-y-4`}>
          <div>
            <h2 className="text-base font-semibold text-ink">Réseaux & coordonnées</h2>
            <p className="text-xs text-muted mt-0.5">
              Liens externes affichés dans la barre de pied de page et la page Contact.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-github" className={ADMIN_LABEL_CLS}>
                URL GitHub
              </label>
              <input
                id="profile-github"
                type="url"
                value={form.github_url}
                onChange={(e) => setForm({ ...form, github_url: e.target.value })}
                className={`${ADMIN_INPUT_CLS} font-mono text-xs`}
              />
            </div>
            <div>
              <label htmlFor="profile-linkedin" className={ADMIN_LABEL_CLS}>
                URL LinkedIn
              </label>
              <input
                id="profile-linkedin"
                type="url"
                value={form.linkedin_url}
                onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
                className={`${ADMIN_INPUT_CLS} font-mono text-xs`}
              />
            </div>
            <div>
              <label htmlFor="profile-twitter" className={ADMIN_LABEL_CLS}>
                URL X (Twitter)
              </label>
              <input
                id="profile-twitter"
                type="url"
                value={form.twitter_url}
                onChange={(e) => setForm({ ...form, twitter_url: e.target.value })}
                className={`${ADMIN_INPUT_CLS} font-mono text-xs`}
              />
            </div>
            <div>
              <label htmlFor="profile-facebook" className={ADMIN_LABEL_CLS}>
                URL Facebook
              </label>
              <input
                id="profile-facebook"
                type="url"
                value={form.facebook_url}
                onChange={(e) => setForm({ ...form, facebook_url: e.target.value })}
                className={`${ADMIN_INPUT_CLS} font-mono text-xs`}
              />
            </div>

            <div>
              <label htmlFor="profile-phone" className={ADMIN_LABEL_CLS}>
                Téléphone principal & WhatsApp
              </label>
              <input
                id="profile-phone"
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+225 07 20 64 65 26"
                className={`${ADMIN_INPUT_CLS} font-mono text-xs`}
              />
            </div>
            <div>
              <label htmlFor="profile-phone-2" className={ADMIN_LABEL_CLS}>
                Téléphone secondaire
              </label>
              <input
                id="profile-phone-2"
                type="text"
                value={form.phone_secondary}
                onChange={(e) => setForm({ ...form, phone_secondary: e.target.value })}
                placeholder="+225 05 66 40 29 73"
                className={`${ADMIN_INPUT_CLS} font-mono text-xs`}
              />
            </div>
            <div>
              <label htmlFor="profile-whatsapp" className={ADMIN_LABEL_CLS}>
                Lien WhatsApp direct
              </label>
              <input
                id="profile-whatsapp"
                type="url"
                value={form.whatsapp_url}
                onChange={(e) => setForm({ ...form, whatsapp_url: e.target.value })}
                placeholder="https://wa.me/2250720646526"
                className={`${ADMIN_INPUT_CLS} font-mono text-xs`}
              />
            </div>
            <div>
              <label htmlFor="profile-location" className={ADMIN_LABEL_CLS}>
                Localisation affichée
              </label>
              <input
                id="profile-location"
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Abidjan, Côte d'Ivoire (Remote)"
                className={ADMIN_INPUT_CLS}
              />
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-line">
            <button
              type="submit"
              disabled={saving}
              className={ADMIN_BTN_PRIMARY_CLS}
            >
              {saving ? 'Enregistrement...' : 'Enregistrer les modifications'}
            </button>
          </div>
        </section>

        {/* Barre flottante sticky dès qu'il existe des modifications non enregistrées */}
        {isDirty && (
          <div className="sticky bottom-20 lg:bottom-6 z-20 p-3.5 rounded-xl bg-surface/95 backdrop-blur-md border border-indigo/40 shadow-xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-medium text-ink">
              <span className="size-2 rounded-full bg-mango" aria-hidden="true" />
              <span>Modifications non enregistrées dans votre profil.</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setForm(baselineForm)}
                className={`${ADMIN_BTN_SECONDARY_CLS} min-h-[36px] py-1.5 px-3 text-xs`}
              >
                Réinitialiser
              </button>
              <button
                type="submit"
                disabled={saving}
                className={`${ADMIN_BTN_PRIMARY_CLS} min-h-[36px] py-1.5 px-3.5 text-xs`}
              >
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        )}
      </form>

      {/* ============================================================== */}
      {/* COLONNE LATÉRALE STICKY : APERÇU EN DIRECT & DISPONIBILITÉ     */}
      {/* ============================================================== */}
      <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
        {/* Aperçu carte Hero */}
        <section className={`${ADMIN_CARD_CLS} overflow-hidden`}>
          <div className="h-24 bg-paper border-b border-line overflow-hidden relative">
            {profile?.banner_url ? (
              <img
                src={profile.banner_url}
                alt="Bannière aperçu"
                className={`w-full h-full object-cover ${BANNER_OBJECT_POSITION_CLASS[bannerPosition]}`}
              />
            ) : (
              <div className="w-full h-full bg-indigo/8" />
            )}
          </div>

          <div className="p-5 -mt-8 relative space-y-3">
            <AvatarImage
              src={profile?.avatar_url}
              alt={form.name || 'Aperçu'}
              className="size-16 border-2 border-surface shadow-md"
            />

            <div>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-base font-semibold text-ink">
                  {form.name || 'Nom complet'}
                </h3>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-paper border border-line text-[11px] font-medium text-ink">
                  <span
                    className={`size-1.5 rounded-full ${availabilityStatus === 'employed'
                        ? 'bg-indigo'
                        : availabilityStatus === 'unavailable'
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                  />
                  <span>{form.status_label || 'Disponible'}</span>
                </span>
              </div>
              <p className="text-xs font-medium text-indigo mt-0.5">{form.role}</p>
            </div>

            {form.short_bio && (
              <p className="text-xs text-muted line-clamp-3 leading-relaxed">
                {form.short_bio}
              </p>
            )}

            <div className="pt-2 border-t border-line flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted truncate">{form.location}</span>
              <ShareButton
                adminOnly={false}
                label="Partager"
                compact
                item={{
                  kind: 'profile',
                  title: form.name.trim() || profile?.name || 'Portfolio',
                  subtitle: form.role.trim() || profile?.role || undefined,
                  description: form.short_bio.trim() || profile?.short_bio || undefined,
                  badge: form.status_label.trim() || profile?.status_label || undefined,
                  avatarUrl: profile?.avatar_url,
                  bannerUrl: profile?.banner_url,
                }}
                className="btn-tactile inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-paper hover:bg-surface-elevated text-ink border border-line text-xs font-medium transition-colors cursor-pointer shrink-0"
              />
            </div>
          </div>
        </section>

        {/* Sélecteur d'état public */}
        <section className={`${ADMIN_CARD_CLS} p-5 space-y-3`}>
          <div>
            <h3 className="text-sm font-semibold text-ink">Statut de disponibilité public</h3>
            <p className="text-xs text-muted mt-0.5">
              Mis à jour instantanément sur le portfolio.
            </p>
          </div>

          <div className="space-y-2">
            {(
              [
                {
                  value: 'available' as AvailabilityStatusType,
                  label: 'Disponible',
                  desc: 'Ouvert aux missions freelance et opportunités.',
                  dotCls: 'bg-emerald-500',
                  activeCls: 'border-emerald-500/45 bg-emerald-500/10',
                },
                {
                  value: 'employed' as AvailabilityStatusType,
                  label: 'En poste',
                  desc: 'Actuellement en poste ou en mission longue.',
                  dotCls: 'bg-indigo',
                  activeCls: 'border-indigo/45 bg-indigo/10',
                },
                {
                  value: 'unavailable' as AvailabilityStatusType,
                  label: 'Non disponible',
                  desc: 'Agenda complet ou période de congés.',
                  dotCls: 'bg-amber-500',
                  activeCls: 'border-amber-500/45 bg-amber-500/10',
                },
              ]
            ).map((opt) => {
              const active = availabilityStatus === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => void onUpdateAvailability(opt.value)}
                  className={`w-full p-3 rounded-xl border text-left transition-colors cursor-pointer ${active
                      ? opt.activeCls
                      : 'border-line bg-paper/60 hover:bg-surface-elevated'
                    }`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`size-2 rounded-full ${opt.dotCls}`} aria-hidden="true" />
                    <span className="text-xs font-semibold text-ink">{opt.label}</span>
                  </div>
                  <p className="text-[11px] text-muted mt-1 leading-snug">{opt.desc}</p>
                </button>
              )
            })}
          </div>
        </section>
      </aside>
    </div>
  )
}
