# 📋 Journal de Bord des Modifications (CHANGELOG)

Ce document consigne l'historique exhaustif des évolutions, correctifs, optimisations ergonomiques et modifications de structure de base de données apportées au portfolio.

---

## [2026-11-30] — Fiabilisation `/api/og` (Node Serverless), Indexation SEO & Compaction Accueil

### 1. Fiabilisation critique de `/api/og` & Cache Open Graph
- **`frontend/api/og.js`** :
  - Migration du runtime Edge vers **Node.js Serverless** (suppression de `runtime: 'edge'` qui provoquait des flux PNG vides de `0` octet sur Vercel) et ajout du support `type=page` (`projects`, `skills`, `updates`, `contact`).
  - Matérialisation et validation stricte du buffer PNG (`byteLength > 4096`, signature `89 50 4E 47`), suppression du header `immutable` (`Cache-Control: public, max-age=0, s-maxage=3600, stale-while-revalidate=86400`) et triple repli vers `/og-default.png`.

### 2. Indexation SEO & Liens de Partage Directs
- **`frontend/api/share.js`** & **`frontend/index.html`** :
  - Versionnement cache-busting (`v=2` + timestamp `updated_at`) sur toutes les URLs `og:image`, ajout d'`og:image:url` et `og:image:secure_url` dans `index.html`.
  - Émission de `X-Robots-Tag: noindex, follow`, `<meta name="robots" content="noindex, follow" />` et `<noscript><meta http-equiv="refresh" ... /></noscript>` sur les liens courts `/s/*` ; support du mode `direct=1` (`index, follow`, sans redirection) et `type=page`.
- **`frontend/vercel.json`**, **`frontend/public/sitemap.xml`** & **`frontend/public/robots.txt`** :
  - Rewrites conditionnels ciblant uniquement les bots d'aperçu sociaux (hors `Googlebot`) pour servir les bonnes métadonnées OG lors du partage d'URLs directes (`/projets?projet=...`, `/actualites?annonce=...`, `/actualites?sondage=...`, `/parcours`, `/projets`, `/competences`, `/actualites`, `/contact`).
  - Mise à jour de `sitemap.xml` (ajout de `/parcours` et des 3 pages légales, `lastmod` au `2026-11-30`) et de `robots.txt` (`Allow: /api/og`, blocage strict `/admin` et `/dashboard`).
- **`frontend/src/utils/shareUtils.ts`** & **`shareUtils.test.ts`** : ajout du paramètre optionnel `version` dans `buildOgImageUrl`.

### 3. Compaction de la Page d'Accueil (`/`)
- **`Hero.tsx`**, **`HomeProjectsMarquee.tsx`**, **`ProjectCard.tsx`**, **`HomeSkillsPreview.tsx`**, **`HomeCredentialsPreview.tsx`**, **`AnnouncementCard.tsx`**, **`HomeCommunityPreview.tsx`**, **`About.tsx`** & **`HomeContactBanner.tsx`** :
  - Réduction des marges verticales (`py-10 md:py-16`), bannière Hero plafonnée (`max-h-[260px] lg:max-h-[300px]`), limitation à 3 projets (`1 feature + 2 rows`) et 2 diplômes sur 1 rangée.
  - Compétences regroupées en cartes compactes 2 colonnes (max 6 puces + `+N`), annonce (`compact`) et sondage côte à côte sur desktop sans CTA redondant, et biographie *À propos* dépliable (« Lire la suite » sur `/`, ouverte sur `/a-propos`).

---

## [2026-11-30] — Harmonisation Globale & Finitions « Atelier Éditorial »

### 1. Fondations CSS & Composants Transversaux
- **`frontend/src/index.css`** : ajout de la classe utilitaire `.atelier-grid-bg` (quadrillage architectural `48px × 48px` indexé sur `--line`, compatible clair/sombre).
- **`frontend/src/components/BrowserFrame.tsx`** *(nouveau)* : cadre fenêtre navigateur minimal (`aspect-video`, barre supérieure à 3 pastilles, capsule URL monospace, contenu non rogné).
- **`frontend/src/components/AvatarImage.tsx`** : remplacement des classes sombres fixes (`bg-zinc-800 border-zinc-700 text-zinc-300`) par les tokens `bg-surface-elevated border-line text-ink`.
- **`frontend/src/components/ProjectCoverBadges.tsx`** : passage des badges `À la une` et `En cours` en pilules `rounded-full`.

### 2. Cohérence Projets, Communauté, Navigation & Pages Utilitaires
- **`ProjectCard.tsx` & `ProjectDetailModal.tsx`** : intégration de `<BrowserFrame />` sur les couvertures `feature`, `tile` et modale détaillée, pastilles technologies/catégorie en `rounded-full`.
- **`AnnouncementCard.tsx` & `PollCard.tsx`** : badges `rounded-full`, pilule de statut `Sondage ouvert / clôturé` avec pastille émeraude, bordure interactive `hover:border-indigo/30`.
- **`Navbar.tsx` & `AdminSidebar.tsx`** : ajout du monogramme signature `A.` (`bg-indigo text-indigo-fg`) devant l'identité `Angy.`.
- **`AdminLoginPage.tsx` & `NotFoundPage.tsx`** : arrière-plan `.atelier-grid-bg`, monogramme `A.` et badge `Atelier · Administration` / pilule `Erreur 404`.

### 3. Alignement Complet Parcours / Diplômes & Pages Légales
- **`HomeCredentialsPreview.tsx`, `CredentialCard.tsx`, `CredentialsPage.tsx` & `CredentialDocumentModal.tsx`** :
  - Suppression intégrale des classes inexistantes (`bg-paper-card`, `text-lagune`, `border-line-hover`, `font-display`, `scrollbar-none`, `animate-fade-in`).
  - Adoption de `.section-rail` + `<SectionHeader />` sur l'accueil, barre d'onglets soulignés + champ de recherche aligné sur `/parcours`, et portail `createPortal` + `useFocusTrap` + *bottom-sheet* mobile pour la modale de justificatif.
- **`LegalPageLayout.tsx`, `LegalNoticePage.tsx`, `PrivacyPolicyPage.tsx` & `TermsPage.tsx`** :
  - Correction de l'espacement sous navbar (`pt-24 md:pt-36`), suppression du `<main>` imbriqué, onglets soulignés entre pages légales, remplacement de tous les `bg-paper-card` / `font-display` et mise à jour des polices citées (*Bricolage Grotesque*, *JetBrains Mono*).

---

## [2026-11-30] — Cartes d'Atelier 1200×630 & Studio de Partage Multi-Plateformes

### 1. Génération Open Graph Dynamique Côté Serveur (`/api/og`) & Carte Statique
- **Générateur Edge `@vercel/og@0.8.6`** (`frontend/api/_ogLayout.js`, `frontend/api/_ogLayout.d.ts`, `frontend/api/og.js`) :
  - Rendu dynamique de cartes PNG **1200×630** au style « Atelier Éditorial » (`#0E1615` / `#16201F`, badges Indigo/Mango/Émeraude, chargement optionnel de *Bricolage Grotesque* avec repli instantané) pour 5 types de contenus : `profile`, `project`, `announcement`, `poll` et `credentials`.
  - Protection des médias distants (`fetchSafeImageDataUrl` avec timeout `2500ms`, plafond `2,5 Mo`, filtrage MIME compatible Satori excluant AVIF/SVG) et requêtes Supabase REST sécurisées.
- **Repli statique & balises racines** (`frontend/public/og-default.png`, `frontend/index.html`, `frontend/vercel.json`, `frontend/src/App.tsx`) :
  - Carte statique PNG `1200×630` générée dans `public/og-default.png` (référencée par JSON-LD `Person.image` et les secours `/api/share`).
  - Redirection de `og:image` et `twitter:image` dans `index.html` vers `https://portfolio-vs28.vercel.app/api/og?type=profile` (`1200×630`, `image/png`) à la place de l'icône PWA carrée `512×512`.
  - Ajout de la route de partage `/s/parcours` (`vercel.json` + `ShareRedirect` dans `App.tsx`).

### 2. Métadonnées Multi-Plateformes (`/api/share`)
- **`frontend/api/share.js`** :
  - Routage de toutes les balises `og:image`, `og:image:url`, `og:image:secure_url`, `twitter:image`, `itemprop="image"` et `thumbnailUrl` vers les cartes `/api/og?type=...&id=...` en `1200×630` PNG (`image/png`).
  - Support du type `credentials` (`/s/parcours`), ajout de `<meta name="theme-color">` contextualisé pour les embeds Discord (`#8F9BFF`, `#F2C445`, `#34D399`), ajout de `twitter:site`, `twitter:creator`, `twitter:image:alt`, `article:published_time`, et troncature stricte des titres (`<= 70` car.) et descriptions (`<= 160` car.).

### 3. Studio de Partage & Export PNG Haute Définition
- **`frontend/src/utils/shareUtils.ts`** & **`frontend/src/utils/shareUtils.test.ts`** : ajout du type `credentials`, de `buildOgImageUrl`, de `buildPlatformShareText` (`whatsapp`, `linkedin`, `x`, `discord`), des générateurs d'intents LinkedIn / X / Facebook / Telegram et du suffixe `-carre.png`.
- **`frontend/src/utils/shareCardCanvas.ts`** : ajout du format **Carré `1080×1080`**, quadrillage architectural discret, cadre fenêtre navigateur pour captures projets/actualités, double anneau portrait, panneaux dédiés sondage & justificatifs sur les 3 formats (`1200×630`, `1080×1080`, `1080×1920`).
- **`frontend/src/components/ShareModal.tsx`**, **`frontend/src/components/ShareButton.tsx`** & **`frontend/src/pages/CredentialsPage.tsx`** : refonte en **Studio de partage** avec onglets de prévisualisation (*WhatsApp*, *LinkedIn*, *X*, *Discord*), 5 canaux de partage direct, copie du post adapté par plateforme, export PNG multi-formats et intégration de `ShareButton` sur `/parcours`.

### 4. Tests Unitaires
- Création de `frontend/src/utils/ogLayout.test.ts` (validation Satori Flex stricte sur les 5 types × 2 thèmes, filtrage MIME et troncature) et extension de `frontend/src/utils/shareUtils.test.ts`.

---

## [2026-11-30] — Refonte Interface Admin (« Atelier Éditorial ») & Fiabilisation Modération des Commentaires

### 1. Enveloppe & Interface d'Administration (« Atelier Éditorial »)
- **Shell dédié sans doublon** (`App.tsx`, `AdminSidebar.tsx`, `DashboardHeader.tsx`, `DashboardMobileNav.tsx`, `DashboardPage.tsx`, suppression de `DashboardTabsNav.tsx`) :
  - Masquage de la `Navbar`, du `Footer` et de `BackToTop` sur l'ensemble de `/admin/*`, au profit d'une barre latérale fixe sur desktop (tiroir accessible sur tablette/mobile) avec bouton direct *Voir le site* et carte profil.
  - Top bar contextuelle sticky avec titre dynamique de la section active, sélecteur rapide de disponibilité en 1 clic et accès unique à la messagerie.
  - Barre mobile réduite de 7 à 5 emplacements confortables (`Aperçu`, `Projets`, `Communauté`, `Messages`, `Menu`).
- **Sous-routes URL & Primitives partagées** (`adminRoutes.ts`, `adminRoutes.test.ts`, `AdminPrimitives.tsx`, `ConfirmDialog.tsx`, `useDashboardData.ts`) :
  - Navigation persistée dans l'URL (`/admin`, `/admin/projets`, `/admin/competences`, `/admin/parcours`, `/admin/communaute`, `/admin/profil`) survivant au rechargement et à l'historique navigateur.
  - Alignement intégral des couleurs et typographies sur les tokens du portfolio (`bg-paper`, `bg-surface`, `text-ink`, `text-muted`, `border-line`, `bg-indigo`, `Bricolage Grotesque` + `JetBrains Mono` en `tabular-nums` pour les métriques).
  - Toast flottant accessible (`role="status"`) visible quel que soit le défilement et remplacement de tous les `window.confirm` par la modale accessible `ConfirmDialog`.
- **Enrichissement des 6 onglets, de la Messagerie et des Modales** :
  - `AnalyticsTab.tsx` : bande KPI unifiée à filets fins, bloc *À traiter en priorité & Accès rapides*, graphiques Recharts recalibrés sur les tokens clair/sombre.
  - `ProjectsTab.tsx` : vignettes 16:9 des captures projets et indicateurs Démo / Code.
  - `SkillsTab.tsx` : filtres générés dynamiquement depuis `ALL_SKILL_CATEGORIES` (ajout de `Mobile` et `Autre`) et rendu des logos réels via `<TechLogo />`.
  - `CredentialsTab.tsx` : aperçu intégré des justificatifs PDF/image via `CredentialDocumentModal`.
  - `ProfileTab.tsx` : disposition 2 colonnes desktop avec carte d'aperçu en direct sticky et détection des modifications non enregistrées (*dirty state*).
  - `MessagesDrawer.tsx` : ajout du 3e filtre manquant *Lus* et piège de focus clavier `useFocusTrap`.
  - `ProjectModal.tsx`, `SkillModal.tsx`, `CredentialModal.tsx`, `AnnouncementModal.tsx`, `PollModal.tsx`, `LinkInsertControl.tsx` : harmonisation visuelle et piège de focus clavier uniforme (`role="dialog"`, `useFocusTrap`, `Escape`).

### 2. Audit & Correctifs de la Modération des Commentaires
- **Unification SQL** (`backend/db/migration_fix_comment_moderation.sql`, `master_migration.sql`, `upgrade_existing_db.sql`) :
  - Suppression des surcharges conflictuelles de `post_announcement_comment` (`VARCHAR` vs `TEXT`, `p_website` vs `p_website_honeypot`), définition d'une signature canonique unique `p_website TEXT DEFAULT NULL` avec `COALESCE(v_moderated, FALSE)` pour garantir `is_approved := NOT comments_moderated` et le retour `status: 'pending'`.
- **Service & Filtrage strict** (`announcementService.ts`, `community.test.ts`) :
  - Filtrage explicite `.eq('announcement_comments.is_approved', true)` dans `getAnnouncements()` et `.eq('is_approved', true)` dans `getAnnouncementComments()` (empêche l'admin connecté de voir des commentaires non approuvés côté public).
  - Double compatibilité RPC (`p_website` puis retry automatique `p_website_honeypot` sur `PGRST202`), et repli direct respectant le honeypot, la fermeture et `comments_moderated`.
  - Vérification explicite `.select('id')` sur `setCommentApproval` et `deleteAnnouncementComment` contre les refus RLS silencieux (0 ligne affectée), plus ajout de `approveAllPendingComments(announcementId)`.
- **Interfaces Publique & Modération Admin** (`AnnouncementCard.tsx`, `AnnouncementComments.tsx`, `CommunityTab.tsx`) :
  - Filtrage et resynchronisation exacte des compteurs publics + mention claire lorsque la modération préalable est active.
  - Tri prioritaire (`sortModerationComments` : en attente en tête puis plus récents), filtres locaux *Tous / En attente / Approuvés* avec auto-repli, et bouton *Tout approuver* dans `CommunityTab`.

---

## [2026-11-30] — Diplômes & Certifications + Pages Légales & Pied de Page

### 1. Module Diplômes, Certifications & Formations
- **Base de données & Stockage Supabase** (`backend/db/migration_credentials.sql`, `backend/db/master_migration.sql`) :
  - Création de la table `credentials` avec types stricts (`kind IN ('degree', 'certification', 'training')`), dates d'obtention et d'expiration, identifiant de vérification, URL externe, URL de document, tags de compétences (`skills text[]`), `is_featured` et ordre d'affichage.
  - Politiques Row-Level Security (RLS) : lecture publique (`SELECT TO public USING (true)`), écritures sécurisées réservées à l'administrateur (`public.is_admin()`).
  - Autorisation du type MIME `application/pdf` (5 Mo max) dans le bucket Supabase `portfolio` pour le téléversement direct des attestations et diplômes PDF.
- **Service & Données** (`credentialService.ts`, `credentialService.test.ts`, `types/database.ts`, `cache.ts`, `portfolioService.ts`, `profileService.ts`) :
  - Opérations CRUD avec invalidation automatique du cache mémoire `credentials`.
  - Repli silencieux propre (`[]`) si la table n'est pas encore migrée pour préserver la disponibilité de la page publique.
  - Helpers purs testés : tri des documents (`sortCredentials`), calcul de validité/expiration (`isCredentialExpired`), formatage textuel en français (`formatCredentialPeriod`), détection du type MIME (`getDocumentType`).
  - Prise en charge de l'upload PDF (5 Mo) dans `profileService.uploadMedia(file, 'credentials')`.
- **Espace Administrateur** (`CredentialsTab.tsx`, `CredentialModal.tsx`, `DashboardTabsNav.tsx`, `DashboardMobileNav.tsx`, `DashboardPage.tsx`) :
  - Nouvel onglet d'administration **Parcours (n)** accessible depuis la barre desktop et la barre mobile fixe.
  - Panneau `CredentialsTab` avec compteurs, filtres par type, recherche instantanée et actions rapides.
  - Modale `CredentialModal` avec sélection de type, dates, upload direct de PDF ou image avec prévisualisation, saisie de compétences, et support des liens dans la description via `LinkInsertControl`.
- **Pages & Composants Publics** (`CredentialsPage.tsx`, `CredentialCard.tsx`, `CredentialDocumentModal.tsx`, `HomeCredentialsPreview.tsx`, `HomePage.tsx`, `Navbar.tsx`, `App.tsx`) :
  - Route `/parcours` avec filtres par type (*Tous*, *Diplômes*, *Certifications*, *Formations*), recherche textuelle et compteurs.
  - Carte sobre `CredentialCard` avec badge de statut (*Expirée*, *Mise en avant*), chips de compétences, description avec `RichText` et actions (*Vérifier en ligne*, *Voir le justificatif*).
  - Visionneuse interne `CredentialDocumentModal` avec prise en charge `iframe` pour les PDF et prévisualisation d'image, bouton de téléchargement direct et gestion du focus / Escape.
  - Bloc d'aperçu `HomeCredentialsPreview` sur la page d'accueil (Top 3 des éléments mis en avant).
  - Lien « Parcours » intégré dans la navigation principale `Navbar` avec préchargement (`prefetch: 'credentials'`).

### 2. Pages Légales & Conformité RGPD
- **Architecture centralisée** (`config/legal.ts`, `LegalPageLayout.tsx`) : Source unique pour les informations éditoriales, statuts, adresses de contact, hébergeurs (Vercel, Supabase) et date de mise à jour. Gabarit responsive avec fil d'Ariane, badges, navigation croisée et formulaire de contact direct par mailto.
- **Mentions légales** (`/mentions-legales`, `LegalNoticePage.tsx`) : Identité de l'éditeur, directeur de la publication, coordonnées complètes des hébergeurs frontend (Vercel) et backend/base de données (Supabase), propriété intellectuelle et crédits.
- **Politique de confidentialité** (`/confidentialite`, `PrivacyPolicyPage.tsx`) : Détail transparent des données collectées (formulaire de contact, commentaires, sondages anonymisés, analytics respectueux sans cookies publicitaires), durées de conservation, droits des utilisateurs et conformité aux standards ivoiriens (loi n° 2013-450) et internationaux (RGPD).
- **Conditions d'utilisation** (`/conditions-utilisation`, `TermsPage.tsx`) : Modalités d'accès, règles de respect dans les interactions communautaires, modération, anti-spam et juridiction compétente.
- **Pied de page & Formulaires** (`Footer.tsx`, `DirectMessageForm.tsx`, `App.tsx`) :
  - Liens vers les 3 pages légales ajoutés dans la barre basse du `Footer` avec cibles tactiles conformes (≥ 44 px).
  - Préservation intégrale du déclencheur secret d'accès admin (triple-clic / appui long de 2 secondes).
  - Mention informative de consentement et lien vers la politique de confidentialité sous le formulaire de message direct.
  - Référencement naturel & balises méta complètes configurées dans `ROUTE_SEO`.

---

## [2026-11-28] — Liens Cliquables dans les Annonces, Projets & Contenus Admin

### Texte enrichi sécurisé & assistant d'insertion
- **Moteur `richText.ts` & tests (`richText.test.ts`)** : détection automatique des URLs (`https://`, `http://`, `www.` normalisé) avec gestion de la ponctuation finale et parenthèses équilibrées, prise en charge des liens nommés `[Libellé](url)` externes et internes (`/page`, `#section`), conversion automatique des URLs du domaine du portfolio (`resolveInternalPortfolioPath`) vers la navigation interne React Router, validation stricte via `isSafeUrl`/`sanitizeUrl` (rejet XSS en texte brut) et utilitaires `stripRichLinks` / `insertMarkdownLink`.
- **Composant `RichText` & navigation même onglet** : rendu 100 % React sans `dangerouslySetInnerHTML` (`<Link>` React Router pour les routes internes, ouverture dans le même onglet par défaut pour permettre un retour direct via `←`, avec option `openExternalInNewTab` activée uniquement dans `CommunityTab` pour le confort admin) et ajout de l'icône `link`.
- **Assistant Dashboard `LinkInsertControl`** : bouton *Insérer un lien* et mini panneau inline (sans `<form>` imbriqué) intégrés dans `AnnouncementModal`, `ProjectModal` (*Résumé*, *Description complète*), `PollModal` (*Contexte*), `ProfileTab` (*Bio courte*, *Bio détaillée*) et `SkillModal` (*Description*).
- **Affichage & aperçus** : liens cliquables activés dans `AnnouncementCard`, `ProjectDetailModal`, `PollCard`, `Hero`, `About`, `TechCard` et `CommunityTab` ; conversion interne et ouverture même onglet appliquées également aux boutons d'action d'`AnnouncementCard`, `ProjectDetailModal` et `ProjectCard` ; nettoyage des balises `[texte](url)` via `stripRichLinks` / `stripMarkdownLinks` dans `ProjectCard`, `ProjectsTab`, `shareUtils.ts`, `shareCardCanvas.ts` et `api/share.js` (OG). Les commentaires visiteurs restent protégés contre les liens.

## [2026-11-28] — Partage Admin Uniquement, Modales Communauté & Commentaires

### Sécurité & Partage Administrateur
- **Hook partagé `useAdminSession`** (`frontend/src/hooks/useAdminSession.ts`) : abonnement singleton à `portfolioService.getSession()` et `onAuthStateChange` pour connaître l'état de session admin sans dupliquer les listeners sur les grilles.
- **Visibilité restreinte de `ShareButton`** : propriété `adminOnly` active par défaut (masque le bouton de partage pour les visiteurs sur la page d'accueil, les cartes projets, la modale projet, les annonces et les sondages, et évite le rendu d'un conteneur de liens vide dans `ProjectCard`).
- **Partage depuis le Dashboard** : ajout de `ShareButton` (`adminOnly={false}`) dans `ProjectsTab`, `ProfileTab` (section *Informations & Bios*) et `CommunityTab` (uniquement sur les annonces publiées et sur les sondages), avec élévation de `ShareModal` à `z-[90]` au-dessus des modales Dashboard (`z-[80]`).

### Modales Communauté (alignées sur `ProjectsTab` → `ProjectModal`)
- **Création & édition en modale** : ajout de `AnnouncementModal` (`z-[80]`, aperçu image 16:9 avec nettoyage des URLs blob, fermeture Échap/clic extérieur) et `PollModal` (2 à 6 options dynamiques).
- **Refonte de `CommunityTab`** : suppression des formulaires inline au profit des boutons `Nouvelle annonce` et `Nouveau sondage`, barre de recherche et filtres (dont filtre *À modérer*), et grilles pleine largeur.

### Expérience & Lisibilité des Commentaires
- **Utilitaires `commentDisplay.ts` & tests** : `getAuthorInitials`, `getAvatarToneIndex` et `formatCommentDate` couverts par `commentDisplay.test.ts`.
- **Site public (`AnnouncementComments` / `AnnouncementCard`)** : formulaire multi-lignes (`text-base sm:text-sm`) masqué par défaut et révélé au clic sur *Écrire un commentaire*, fil éditorial avec avatars à initiales et indication de modération préalable.
- **Modération Dashboard (`CommunityTab`)** : panneau dépliable dédié par annonce avec compteur de commentaires en attente, avatars à initiales, dates lisibles et actions *Approuver / Masquer / Supprimer*.

## [2026-11-28] — Partage WhatsApp (Statut & Discussions), Cadrage Images & Badges Projets

### 1. Partage WhatsApp Statut & Discussions avec aperçus dynamiques
- **Aperçus Open Graph dynamiques** (`frontend/api/share.js`, `frontend/vercel.json`) : Fonction serverless Vercel résolvant `/s/projet/:slug`, `/s/actualite/:id`, `/s/sondage/:id` et `/s/profil` avec les balises `og:image` / `og:title` / `og:description` issues de Supabase (couverture dédiée pour projets/actualités, photo de profil, sinon icône PWA `/pwa-512x512.png`).
- **Cartes visuelles Canvas & Web Share API** (`shareUtils.ts`, `shareCardCanvas.ts`, `ShareModal.tsx`, `ShareButton.tsx`) : Génération à la demande de cartes PNG haute netteté en format **Statut 9:16** (`1080×1920`) et **Discussion 16:9** (`1200×630`), thèmes sombre/clair, partage natif mobile (`navigator.share({ files })`), lien direct discussion WhatsApp, téléchargement PNG et copie de lien.
- **Intégration & Deep-linking** (`ProjectCard.tsx`, `ProjectDetailModal.tsx`, `AnnouncementCard.tsx`, `PollCard.tsx`, `Hero.tsx`, `ProjectsPage.tsx`, `UpdatesPage.tsx`, `App.tsx`) : Bouton `Partager` sur tous les contenus publics et ouverture/défilement automatique depuis les URLs partagées (`?projet=`, `?annonce=`, `?sondage=`).

### 2. Bannière, Cadrage 16:9 des Projets & Badges
- **Photo de couverture responsive** (`Hero.tsx`, `bannerPosition.ts`, `ProfileTab.tsx`, `useDashboardData.ts`) : Bannière pleine largeur (`16:5`) sur tablette/desktop avec cadrage vertical réglable (`Haut` / `Centre` / `Bas`), et carte profil encadrée avec avatar superposé sur mobile.
- **Projets YouTube 16:9 & mentions sur couverture** (`ProjectCard.tsx`, `ProjectDetailModal.tsx`, `ProjectModal.tsx`, `ProjectCoverBadges.tsx`) : Cadres unifiés `aspect-video` avec `object-contain` et badges `À la une` / `En cours` directement sur la couverture.

---

## [2026-11-19] — Refonte Visuelle « Indigo & Lagune »

### 1. Identité Visuelle, Palette & Typographie
- **Système de tokens CSS & Tailwind v4** (`index.css`, `index.html`) : Adoption d'une palette inspirée de l'indigo et de la lagune (`paper`, `surface`, `ink`, `muted`, `line`, `indigo`, `mango`), déclinée en modes clair et sombre avec contrastes WCAG AA vérifiés.
- **Typographie expressive** : Remplacement d'Inter par **Bricolage Grotesque** (variable `opsz 12..96`) pour l'ensemble de l'interface ; **JetBrains Mono** réservée uniquement à la vue données.
- **Mise en page asymétrique** : Conteneur élargi à `1200px` et introduction de la grille `.section-rail` (colonne de titre sticky 3/12 + contenu 9/12) via `SectionHeader.tsx`.

### 2. Accueil, Hero & Variantes de Composants
- **Hero avec bascule `Interface ⇄ Données`** (`Hero.tsx`) : Titre typographique grand format, suppression des liens redondants « Aller à » (corrigeant le décalage d'ordre) et de la grille des 3 piliers, ajout d'un interrupteur accessible affichant les champs publics réels du profil Supabase en JSON.
- **Nouvel ordre des sections** (`HomePage.tsx`) : `Hero → Projets → Compétences → À propos → Contact`.
- **Hiérarchie des projets** (`ProjectCard.tsx`, `HomeProjectsMarquee.tsx`) : 3 variantes (`feature` pour le projet vedette, `row` en lignes éditoriales pour les suivants, `tile` en grille 2 colonnes aérée sur `/projets`).
- **Compétences groupées & À propos** (`HomeSkillsPreview.tsx`, `TechCard.tsx`, `About.tsx`, `AboutVideoPlayer.tsx`) : Stack regroupée par catégorie en jetons fins ; bio en colonne de lecture `65ch` sans boîte ; bandeau de contact pleine largeur `indigo` + bouton `mango` (`HomeContactBanner.tsx`).

### 3. Navigation, Pages Secondaires & Préservation Admin
- **Navbar & Footer épurés** (`Navbar.tsx`, `Footer.tsx`) : Logo typographique « Angy. », liens soulignés `indigo`, menu mobile plein écran, conservation intégrale du déclencheur secret admin (triple-clic / appui long).
- **Pages Projets, Compétences, Contact & Modale** (`ProjectsPage.tsx`, `SkillsPage.tsx`, `ContactPage.tsx`, `ProjectDetailModal.tsx`) : Harmonisation complète avec les nouveaux tokens sans modification de la logique métier ni du dashboard administrateur.

### 4. Optimisation Mobile & PWA (360px–767px)
- **Correctif menu mobile** (`Navbar.tsx`) : Extraction du panneau mobile hors du `<header>` pour éviter la contrainte de hauteur du `backdrop-blur-md`, cibles tactiles 44×44px, CTA direct et `env(safe-area-inset-bottom)`.
- **Hero & Contact mobile-first** (`Hero.tsx`, `ContactPage.tsx`) : Bandeau de statut visible d'emblée au-dessus du titre sur mobile, vue JSON adaptée à 360px, formulaire affiché avant les coordonnées sur `/contact` avec raccourcis WhatsApp/Email et champs en `16px` (`text-base sm:text-sm`) pour éviter le zoom automatique iOS.
- **Modale en bottom sheet & filtres scrollables** (`ProjectDetailModal.tsx`, `ProjectsPage.tsx`, `index.html`, `index.css`) : Tiroir ancré en bas avec en-tête collant sur mobile, onglets de catégories scrollables horizontalement, `viewport-fit=cover` et marges safe-area PWA.
- **Barre de progression de lecture** (`ScrollProgressBar.tsx`, `Navbar.tsx`) : Barre `indigo` de `2px` sur la bordure inférieure du `<header>` fixe, pilotée par `scaleX` + `requestAnimationFrame` + `ResizeObserver` sans re-render, masquée dans le menu mobile et sur `/admin/*`.

---

## [2026-11-19] — Audit des Textes, Copywriting Humain & Refonte SEO

### 1. Copywriting Humain & Élimination du Jargon Artificiel
- **Profil & Identité** : Remplacement des formulations froides ou impersonnelles par une tonalité sincère, humble et passionnée (*"Développeur Full-Stack Web. Je transforme des idées en applications fluides, fiables et pensées pour les utilisateurs"*).
- **Récit Personnel (Section À Propos)** : Refonte en trois paragraphes vivants décrivant le parcours autodidacte, l'amour du code soigné et la collaboration fluide depuis Abidjan.
- **Restauration de l'Ergonomie de la Vidéo** : Conversion du bloc vidéo 16:9 imposant en carte compacte chic avec modale à la demande, pour libérer la lecture naturelle du parcours.
- **Suppression des "AI Slop" & Clichés Visuels** : Suppression des faux numérotages robotiques (`01 / Profil`, `02 / Réalisations`, `03 / Technologies`) et des labels de boutons impersonnels.
- **Micro-copies & États Vides Bienveillants** :
  - Modalité de détail : *"Tester la démo en direct"*, *"Explorer le code source"*.
  - Filtres & recherche sans résultat : Remplacement des fuites techniques de base de données par des messages d'aide constructifs et encourageants.
  - Page de contact : Ton accessible et ouvert (*"Pas besoin d'un cahier des charges figé pour faire connaissance !"*).
- **Données de Démonstration (Seed DB)** : Modernisation des descriptions pour `OmniPulse`, `ArtisanHub` et `DevConnect` articulées autour de cas d'usage réels et du problème/solution.

### 2. Référencement Naturel & SEO Dynamique
- **Fichiers de Découverte** : Création de `frontend/public/robots.txt` et `frontend/public/sitemap.xml`.
- **Balisage Sémantique & Rich Snippets** : Intégration de données structurées Schema.org JSON-LD (`Person` & `WebSite`), meta tags OpenGraph et Twitter Cards.
- **Synchronisation Dynamique SPA (`PageWatcher`)** : Mise à jour automatique des balises `<title>`, `<meta name="description">` et `<link rel="canonical">` à chaque changement de page.

---

## [2026-11-19] — Audit Approfondi, Durcissement de Sécurité & Optimisation Base de Données

### 1. Durcissement RLS & Protection Anti-BOLA / IDOR
- **Identification & Isolation de l'Administrateur** : Création de la fonction `public.is_admin()` restreignant les droits d'écriture et de suppression à l'adresse administrateur vérifiée (`yaojeanangoa@gmail.com`) et son UID unique.
- **Remplacement de la condition vulnérable** : Suppression de `auth.uid() IS NOT NULL` qui accordait les privilèges administrateur à tout compte authentifié.
- **Ajout de la clause `WITH CHECK` obligatoire** : Intégration systématique de `WITH CHECK (public.is_admin())` sur toutes les politiques `INSERT` et `UPDATE` (`profile`, `projects`, `skills`, `contact_messages`, `storage.objects`).
- **Suppression des Politiques Dupliquées** : Dédoublonnage des politiques `SELECT` sur l'ensemble des tables publiques.

### 2. Sécurisation des Fonctions RPC (`SECURITY DEFINER`)
- **Correction de Vulnérabilité `search_path`** : Configuration explicite de `SET search_path = public, pg_temp` sur la fonction `track_unique_visit` pour immuniser la base contre les attaques par injection de schéma.
- **Validation Anti-Payload DoS** : Restriction de la taille des messages de contact (`length <= 5000`, `name <= 120`, `email <= 150`) directement dans la politique RLS.

### 3. Optimisation des Performances & Indexation
- **Index Partiels Supabase Best Practices** :
  - Remplacement de l'index complet `skills(is_featured)` par l'index partiel `idx_skills_featured_partial` (`WHERE is_featured = TRUE`).
  - Remplacement de l'index complet `projects(is_featured, display_order)` par `idx_projects_featured_partial` (`WHERE is_featured = TRUE`).
- **Suppression d'Index Redondant** : Suppression de `idx_projects_slug`, le champ `slug` bénéficiant déjà de l'index unique de sa contrainte `UNIQUE`.

---

### 1. Migration Base de Données (PostgreSQL / Supabase)
- **Suppression de l'ancienne contrainte restrictive** : `ALTER TABLE skills DROP CONSTRAINT IF EXISTS skills_category_check;`.
- **Création de la nouvelle contrainte insensible à la casse** :
  ```sql
  ALTER TABLE skills ADD CONSTRAINT skills_category_check 
  CHECK (LOWER(category) IN ('frontend', 'backend', 'tools', 'database', 'devops', 'mobile', 'other'));
  ```
- **Validation directe** : Exécution et validation sans erreur de l'ensemble des 7 catégories autorisées.

---

### 2. Formulaire & Service des Compétences (Dashboard & API)
- **Normalisation automatique** : Conversion systématique du champ `category` en minuscules sans espaces (`category.toLowerCase().trim()`) avant chaque insertion ou mise à jour.
- **Sélecteur déroulant harmonisé** : Mise à jour des options du `<select>` dans le formulaire d'administration :
  - *Frontend* (`frontend`)
  - *Backend* (`backend`)
  - *Outils & Méthodes* (`tools`)
  - *Base de données* (`database`)
  - *DevOps / Cloud* (`devops`)
  - *Autre* (`other`)
- **Feedback d'erreur clair** : Remplacement des erreurs SQL brutes par des messages d'aide explicites et compréhensibles en cas de tentative d'insertion non conforme.
- **Harmonisation de la page publique** (`SkillsPage.tsx`) : Prise en charge des nouvelles catégories avec affichage modulaire.

---

## [2026-11-08] — Modale de Détails Projets, Maintenance Canal Email & Nouvelles Icônes Officielles PWA

### 1. Modale de Détails Complète pour les Projets (`/projets` et Vitrine Accueil)
- **Composant dédié `ProjectDetailModal.tsx`** :
  - Overlay plein écran avec flou d'arrière-plan moderne (`backdrop-blur-md bg-zinc-950/80`).
  - Boîte modale centrée stylisée (`bg-zinc-900 border border-zinc-800 rounded-2xl max-h-[90vh] overflow-y-auto p-6 md:p-8`).
  - Fermeture interactive : bouton croix dédié en haut à droite, clic sur l'arrière-plan extérieur et touche `Échap`. Verrouillage automatique du défilement d'arrière-plan (`document.body.style.overflow`).
- **Contenu riche et détaillé** :
  - Grande capture d'écran / couverture haute résolution du projet en tête de modale.
  - Badges d'état dynamiques : Statut ("En cours" / "Terminé"), Catégorie et badge doré "★ À la une".
  - Titre, accroche (`tagline`) et résumé court en sous-titre.
  - Section "À propos du projet" présentant la description exhaustive complète (`description`) enregistrée en base de données.
  - Grille des technologies associées avec leurs logos officiels et badges interactifs.
  - Boutons d'action directs : "Démo en direct" (icône lien externe) et "Code source" (icône GitHub).
- **Intégration sur `ProjectCard`** : Clic fluide sur l'ensemble de la carte avec gestion propre de la propagation d'événements pour les boutons d'actions directs.

---

### 2. Désactivation Temporaire du Formulaire d'Email (Maintenance)
- **Conservation de la structure visuelle** : L'ensemble du formulaire Canal 1 ("M'envoyer un email direct") est conservé visuellement pour préserver l'ergonomie, mais grisé et désactivé (`opacity-60 pointer-events-none select-none`).
- **Bandeau informatif de maintenance** : Ajout d'un encadré élégant ambre/zinc invitant clairement les visiteurs à utiliser le canal direct :
  > "⚙️ Canal email temporairement en maintenance. Merci d'utiliser l'onglet 'Laisser un message direct' juste à côté."
- **Canal 2 (Message direct) 100% opérationnel** : Le canal de messagerie instantanée directe (Nom, Email, Téléphone, Message) reste entièrement fonctionnel et connecté à la base de données PostgreSQL.

---

### 3. Nouvelles Icônes Officielles PWA (Application Web Installable)
- **Génération des assets officiels** : Intégration et génération haute définition du logo officiel de l'application (cercle néon avec `</> Angy's`) :
  - `pwa-192x192.png` (192x192, format PNG, purpose "any maskable").
  - `pwa-512x512.png` (512x512, format PNG, purpose "any maskable").
  - `apple-touch-icon.png` (180x180, format PNG pour iOS).
  - `favicon.png` & `favicon.ico` (32x32 multi-résolution).
- **Configuration Manifest & HTML** :
  - Création du fichier statique `public/manifest.webmanifest` et mise à jour de la configuration `VitePWA` dans `vite.config.ts`.
  - Intégration des balises `<link rel="icon">`, `<link rel="apple-touch-icon">` et `<link rel="manifest">` dans le `<head>` de `index.html`.

---

### 4. Lecteur Vidéo de Présentation Personnelle (`/a-propos` et Section À Propos)
- **Composant dédié `AboutVideoPlayer.tsx`** :
  - Intégration soignée immédiatement sous le texte de présentation et la carte de résumé de la section À Propos.
  - Style Glassmorphism Dark Mode : conteneur aux coins arrondis `rounded-2xl`, bordure fine `border border-zinc-200 dark:border-zinc-800` et lueur indigo d'ambiance.
  - Format 16/9 fluide et entièrement responsive sur mobile et desktop.
  - Image de couverture par défaut (`poster="/videos/poster.jpg"` ou avatar de profil) avec un overlay sombre transparent.
  - Bouton de lecture central élégant : icône Play indigo brillante au centre avec halo lumineux et animation douce au survol (`hover:scale-105 transition-all`).
- **Performance & Zéro ralentissement (Lazy Loading)** :
  - `preload="none"` pour ne consommer aucune bande passante au chargement initial de la page.
  - Activation instantanée des contrôles natifs (`controls`) et lecture fluide au clic sur le bouton Play.
  - Fichier vidéo autonome servi localement depuis `/videos/presentation.mp4`.

---

## [2026-11-05] — Logos Officiels des Technologies, Discrétion Backend & Mise en Valeur des Projets Phares

### 1. Affichage des Vrais Logos Officiels des Technologies (`react-icons/si`)
- **Bibliothèque intégrée** : Installation de `react-icons` et exploitation de Simple Icons (`react-icons/si`) couvrant l'ensemble de l'écosystème moderne (Python, JavaScript, Django, Git, React, TypeScript, Node.js, Tailwind CSS, PostgreSQL, Docker, Vite, Next.js, HTML5, CSS3, etc.).
- **Composant dédié `TechLogo` & `TechCard`** :
  - Chaque compétence / technologie dispose d'un conteneur sombre zinc élégant (`bg-zinc-100 dark:bg-zinc-950/90 border border-zinc-200/80 dark:border-zinc-800`).
  - Au survol de la carte, une lueur colorée (glow / reflet) et une bordure subtile correspondant exactement à la couleur officielle de la technologie (ex: `#61DAFB` pour React, `#3776AB` pour Python, `#44B78B` pour Django, `#06B6D4` pour Tailwind) s'animent en douceur.
- **Déploiement sur le site** :
  - **Accueil / "Cœur de ma stack"** (`HomeSkillsPreview.tsx`) : cartes avec logo officiel centré bien visible et glow interactif.
  - **Page "Compétences & Écosystème"** (`SkillsPage.tsx`) : cartes détaillées par pilier (Frontend, Backend, Bases de données & Cloud, Outils) avec logos officiels et badges.
  - **Cartes de Projets** (`ProjectCard.tsx`) : tags de compétences enrichis avec leur micro-logo officiel.

---

### 2. Discrétion Technique Backend & Suppression Totale des Mentions "Supabase" en Dur
- **Principe de discrétion d'infrastructure** : Aucune mention publique d'infrastructure propriétaire en dur (comme "Supabase") n'est désormais visible pour les visiteurs.
- **Remplacements effectués** :
  - Page Projets (`ProjectsPage.tsx`) : suppression de "alimentés par Supabase" et "base de données Supabase", remplacés par des descriptions professionnelles et neutres.
  - Page Compétences (`SkillsPage.tsx`) : catégorie renommée en "Bases de données & Cloud", badge mis à jour en "Synchronisé en direct".
  - Section Hero (`Hero.tsx`) : badge de métrique mis à jour avec la technologie standard "PostgreSQL / Database".
  - Page de connexion administrateur (`AdminLoginPage.tsx`) : en-tête sobrement intitulé **"Espace Administrateur"**, sous-titre "Authentification requise", et messages d'erreur génériques protégeant la configuration interne.

---

### 3. Mise en Valeur Visuelle du Projet "À la une" (`is_featured: true`)
- **Badge distinctif chic** : Ajout d'un badge pill exclusif avec une étoile discrète `★ Projet à la une` (dégradé subtil ambre/indigo, bordure dorée fine `border-amber-500/30 dark:border-amber-400/30`, typographie monospace soignée).
- **Filigrane & Lueur d'ambiance technologique** :
  - Extraction automatique de la technologie principale du projet (`skills[0]`).
  - Projection en arrière-plan d'un filigrane grand format du logo officiel de cette technologie (opacité subtile et zoom doux au survol).
  - Lueur d'ambiance diffuse reprenant la couleur officielle de cette technologie principale, conférant un contraste et un impact visuel immédiat par rapport aux réalisations standards.

---

## [2026-11-05] — Résolution Définitive du Cache Avatar & Rendu Instantané Synchrone

### 1. Problème Identifié & Cause Racine
- **Problème** : Après la sélection d'une nouvelle photo de profil, la toute première image restait obstinément affichée à l'écran dans le Dashboard et la Navbar.
- **Causes Racines** :
  1. **Cache HTTP Agressif** : Supabase Storage et le navigateur mettaient en cache les images avec un en-tête `cacheControl: '3600'`.
  2. **Réutilisation du DOM HTMLImageElement par React** : La mutation de l'attribut `src` sur une balise `<img>` déjà existante ne forçait pas toujours un rafraîchissement immédiat de la surface de rendu.
  3. **Composants non synchronisés sans rechargement** : La Navbar ne rechargeait le profil qu'au montage initial du composant (`useEffect` unique).
  4. **Fichiers orphelins** : Les anciennes photos de profil n'étaient pas purgées du bucket de stockage.

---

### 2. Solutions Techniques Implémentées

1. **Nom Unique, Cache-Buster & `cacheControl: '0'`** (`portfolioService.ts`) :
   - Génération d'un nom de fichier avec horodatage strict et sel aléatoire : `avatars/avatar-${timestamp}-${rand}.${fileExt}`.
   - Envoi de l'image avec `cacheControl: '0'` et `upsert: true` pour désactiver la mise en cache HTTP intermédiaire.
   - Ajout d'un paramètre de Cache-Buster `?t=${timestamp}` à l'URL publique générée.

2. **Événement Global de Synchronisation & Remontage Forcé (React Keys)** :
   - Émission d'un événement global `window.dispatchEvent(new CustomEvent('portfolio:profile-updated', { detail: updates }))` dès la mise à jour du profil.
   - Écoute active de cet événement dans `Navbar.tsx` pour refléter la nouvelle photo en direct sur toute l'interface sans aucun rafraîchissement.
   - Ajout d'attributs `key={profile.avatar_url}` et `key={profileForm.avatar_url}` sur toutes les balises `<img>` d'avatar (Navbar, Top Bar Dashboard, Onglet Profil) pour forcer le démontage/remontage immédiat dans le Virtual DOM.

3. **Nettoyage & Suppression des Anciennes Photos** (`portfolioService.deleteMedia`) :
   - Fonction dédiée extrayant le chemin de stockage depuis l'URL Supabase pour exécuter `supabase.storage.from('portfolio').remove([path])`.
   - Suppression automatique de l'ancienne photo lors d'un remplacement ou lors d'un retrait d'avatar pour éviter l'accumulation de fichiers orphelins.

4. **Réinitialisation Complète des Inputs Fichiers** :
   - Réinitialisation simultanée de la ref et de l'événement cible (`avatarInputRef.current.value = ''` et `e.target.value = ''`) pour autoriser des modifications répétées illimitées.

---

## [2026-11-05] — Modifications Répétées Illimitées de l'Avatar & Option Upsert

### 1. Problème Identifié & Comportement Corrigé
- **Problème** : Après un premier téléversement d'avatar, la sélection d'une nouvelle photo pouvait être bloquée, car l'élément `<input type="file">` conservait sa valeur précédente (empêchant le déclenchement de l'événement `onChange`), et le nom de fichier ou la politique d'upload pouvait entrer en collision.
- **Comportement Corrigé** :
  1. **Upload Supabase Storage avec `upsert: true`** : L'option `{ cacheControl: '3600', upsert: true }` est systématiquement envoyée, combinée à une convention de nommage avec horodatage dynamique `avatars/avatar-${Date.now()}.${fileExt}` pour contourner le cache navigateur.
  2. **Persistance & Rendu Instantané** : L'URL publique issue de `getPublicUrl(fileName)` met à jour immédiatement la table `profile` (`avatar_url`) et synchronise instantanément l'état local React (`profile` et `profileForm`), reflétant la nouvelle image à l'écran sans aucun rafraîchissement manuel.
  3. **Nettoyage automatique de l'input de fichier** : Réinitialisation systématique (`avatarInputRef.current.value = ''` et `e.target.value = ''`) après chaque sélection, permettant d'enchaîner plusieurs changements de photo consécutifs sans restriction.

---

## [2026-11-05] — Persistance Avatar, Upload Projets & Refonte Responsive Dashboard

### 1. Problèmes Identifiés & Comportements Attendus

| Composant / Fonctionnalité | Problème Antérieur | Comportement Attendu & Corrigé |
| :--- | :--- | :--- |
| **Avatar Profil (`DashboardPage.tsx`)** | L'avatar téléversé n'était stocké que dans le state React local temporaire (`profileForm`) sans commit synchrone en base. Au rafraîchissement (F5), la photo disparaissait. | L'image est immédiatement envoyée dans Supabase Storage (`portfolio/avatars/`), son URL publique est générée et un `UPDATE` direct en base de données PostgreSQL (`profile.avatar_url`) est exécuté. L'image persiste définitivement après rafraîchissement. |
| **Affichage Logo / Avatar (`Navbar.tsx` & Top Bar)** | La barre de navigation publique affichait uniquement l'initiale dans un carré arrondi (`rounded-lg`), et le tableau de bord n'affichait pas la photo de profil dans l'en-tête. | Si `profile.avatar_url` existe, affichage de la photo dans un cercle parfait (`rounded-full`, centré, bordure fine). Si aucun avatar n'est renseigné, affichage d'une icône utilisateur moderne et élégante en fallback. |
| **Importation des captures de projets** | Le formulaire réclamait une URL externe textuelle sans possibilité d'importer directement depuis l'appareil. | Suppression définitive du champ texte d'URL. Ajout d'un bouton d'importation de fichier `<input type="file" accept="image/*">` (photothèque smartphone ou explorateur PC) avec prévisualisation immédiate en direct et téléversement automatique dans `portfolio/projects/` à la soumission. |
| **Ergonomie & Responsive de la modale Projet** | Le formulaire débordait de l'écran, le titre disparaissait vers le haut et les boutons de validation étaient inaccessibles sans faire défiler tout l'écran. | Modale enveloppée dans un conteneur contraint `max-h-[90vh]` avec en-tête fixe (Sticky Header), pied de page d'actions fixe (Sticky Footer) et corps de formulaire défilant verticalement en toute fluidité (`overflow-y-auto`). |

---

### 2. Fichiers et Composants Modifiés

1. **`frontend/src/pages/DashboardPage.tsx`** :
   - Ajout des états `projectCoverFile` et `projectCoverPreview` pour la gestion des captures locales.
   - Refonte de la modale de création / édition de projet avec en-tête et pied de page fixes (`Sticky Header` & `Sticky Footer`), corps défilant `max-h-[90vh] overflow-y-auto p-6 rounded-2xl`.
   - Remplacement du champ URL textuel par un sélecteur de fichier direct compatible photothèque mobile et aperçu interactif.
   - Intégration de l'avatar circulaire dans l'en-tête (Top Bar) du Dashboard avec fallback icône utilisateur.
   - Synchronisation automatique et immédiate de l'avatar de profil lors de l'upload et de la suppression (`handleAvatarFileSelect`, `handleRemoveAvatar`).

2. **`frontend/src/services/portfolioService.ts`** :
   - Mise à jour de `uploadMedia` pour générer des chemins uniques avec horodatage : `avatars/${Date.now()}-${file.name}` et `projects/${Date.now()}-${file.name}`.
   - Mise à jour de `updateProfile` avec vérification Supabase PostgREST et bascule automatique sur l'API backend Express en cas de restriction RLS.
   - Mise à jour de `createProject` et `updateProject` pour persister la colonne `cover_image_url` et synchroniser le tableau `images`.
   - Invalidation immédiate du cache mémoire après toute mise à jour.

3. **`frontend/src/components/Navbar.tsx`** :
   - Affichage de l'avatar en cercle parfait (`rounded-full`, objet centré, bordure fine).
   - Fallback élégant avec icône utilisateur `Icon name="user"` au lieu d'une simple initiale textuelle.

4. **`frontend/src/components/ProjectCard.tsx`** :
   - Prise en charge de l'affichage de l'image de couverture `cover_image_url` ou `images[0]` avec ratio vidéo responsive et effet de zoom au survol.

5. **`frontend/src/types/database.ts`** :
   - Ajout du champ optionnel `cover_image_url?: string | null` dans l'interface TypeScript stricte `DbProject`.

6. **`backend/index.js`** :
   - Ajout de la route sécurisée `PUT /api/profile` pour permettre la mise à jour directe en base PostgreSQL par requête paramétrée, assurant la persistance garantie de `avatar_url`.

---

### 3. Évolutions de la Structure des Données (Base de données & Stockage)

- **PostgreSQL / Supabase - Table `projects`** :
  - Ajout de la colonne `cover_image_url TEXT` :
    ```sql
    ALTER TABLE projects ADD COLUMN IF NOT EXISTS cover_image_url TEXT;
    UPDATE projects SET cover_image_url = images->>0 WHERE cover_image_url IS NULL AND images IS NOT NULL;
    ```
- **PostgreSQL / Supabase - Table `profile`** :
  - Colonne `avatar_url TEXT` utilisée pour stocker l'URL publique de l'avatar.
- **Supabase Storage - Bucket `portfolio` (Public)** :
  - Dossier `avatars/` : Stockage des photos de profil au format `avatars/{timestamp}-{clean_filename}`.
  - Dossier `projects/` : Stockage des captures de projets au format `projects/{timestamp}-{clean_filename}`.
  - Politiques RLS actives sur `storage.objects` :
    - `Public Access` (SELECT) : Lecture publique de tous les objets du bucket `portfolio`.
    - `Admin Upload` (INSERT) : Upload réservé à l'administrateur authentifié (`auth.uid() IS NOT NULL`).
    - `Admin Update` (UPDATE) : Remplacement / mise à jour d'un fichier existant réservé à l'administrateur (`bucket_id = 'portfolio' AND auth.uid() IS NOT NULL`).
    - `Admin Delete` (DELETE) : Suppression de fichiers (anciennes photos / captures) réservée à l'administrateur (`bucket_id = 'portfolio' AND auth.uid() IS NOT NULL`).

---

### 4. Tests et Validation
- **Vitest** : 14/14 tests validés avec succès (`npm --prefix frontend test`).
- **TypeScript & Vite** : Compilation stricte réussie sans aucune erreur ni warning bloquant (`npm --prefix frontend run build`).
- **Persistance** : Validée par requêtes directes en base de données sur la table `profile` et `projects`.

