/**
 * Configuration centralisée des informations légales et éditoriales du portfolio.
 */
export const LEGAL_CONFIG = {
  editorName: 'Angoa Yao Jean',
  brandName: "Angy's Portfolio",
  shortBio: 'Développeur Full-Stack Web passionné par les applications modernes, performantes et scalables.',
  status: 'Développeur web indépendant — créateur de services numériques',
  location: 'Abidjan, Côte d’Ivoire',
  contactEmail: 'angynewdev@gmail.com',
  githubUrl: 'https://github.com/Angy225-dev',
  productionUrl: 'https://portfolio-vs28.vercel.app',

  // Hébergeurs et sous-traitants techniques
  hosting: {
    frontend: {
      name: 'Vercel Inc.',
      address: '440 N Barranca Ave #4133, Covina, CA 91723, États-Unis',
      website: 'https://vercel.com',
    },
    backend: {
      name: 'Supabase Inc.',
      address: '970 Folsom St, San Francisco, CA 94107, États-Unis',
      website: 'https://supabase.com',
    },
  },

  lastUpdated: '30 novembre 2026',
} as const

export interface LegalLinkItem {
  href: string
  label: string
  description: string
}

export const LEGAL_NAV_LINKS: LegalLinkItem[] = [
  {
    href: '/mentions-legales',
    label: 'Mentions légales',
    description: 'Identité de l’éditeur, hébergement et propriété intellectuelle.',
  },
  {
    href: '/confidentialite',
    label: 'Politique de confidentialité',
    description: 'Traitement des messages de contact, cookies minimaux et analytics respectueux.',
  },
  {
    href: '/conditions-utilisation',
    label: 'Conditions d’utilisation',
    description: 'Règles d’usage du portfolio, commentaires, sondages et droits d’auteur.',
  },
]
