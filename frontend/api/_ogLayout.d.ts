export const OG_WIDTH: number
export const OG_HEIGHT: number

export interface OgPalette {
  paper: string
  paperAlt: string
  surface: string
  surfaceSoft: string
  ink: string
  muted: string
  line: string
  lineStrong: string
  indigo: string
  indigoInk: string
  indigoSoft: string
  mango: string
  mangoInk: string
  mangoSoft: string
  emerald: string
  emeraldInk: string
  emeraldSoft: string
  dotRed: string
  dotYellow: string
  dotGreen: string
}

export const OG_PALETTES: {
  dark: OgPalette
  light: OgPalette
}

export const OG_THEME_COLORS: {
  profile: string
  project: string
  announcement: string
  poll: string
  credentials: string
}

export interface OgVNode {
  type: string
  props: Record<string, unknown> & {
    style?: Record<string, unknown>
    children?: OgVNode | string | Array<OgVNode | string>
  }
}

export interface OgCredentialEntry {
  title: string
  issuer: string
  kindLabel?: string
}

export interface OgCardInput {
  kind?: 'profile' | 'project' | 'announcement' | 'poll' | 'credentials' | string
  authorName?: string
  siteHost?: string
  badge?: string
  secondaryBadge?: string
  title?: string
  subtitle?: string
  description?: string
  location?: string
  tags?: string[]
  imageDataUrl?: string | null
  avatarDataUrl?: string | null
  previewHost?: string
  dateLabel?: string
  eventDay?: string
  eventMonth?: string
  eventYear?: string
  options?: string[]
  items?: OgCredentialEntry[]
}

export function h(
  type: string,
  props: Record<string, unknown> | null,
  ...children: Array<OgVNode | string | null | undefined | false | Array<OgVNode | string | null | undefined | false>>
): OgVNode

export function isOgCompatibleMime(mimeType: string | null | undefined): boolean

export function truncateOgText(text: string | null | undefined, maxLen?: number): string

export function buildOgCardTree(card?: OgCardInput, theme?: 'dark' | 'light'): OgVNode
