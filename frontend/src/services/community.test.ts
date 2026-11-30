import { beforeEach, describe, it, expect, vi } from 'vitest'

const { mockRpc, mockFrom } = vi.hoisted(() => ({
  mockRpc: vi.fn(),
  mockFrom: vi.fn(),
}))

vi.mock('../lib/supabase', () => ({
  supabase: {
    rpc: mockRpc,
    from: mockFrom,
  },
}))

import { computeOptionPercentage, isPollOpen, parseVoteResponse } from './pollService'
import {
  announcementService,
  parseCommentResponse,
  sortModerationComments,
} from './announcementService'
import { announcementCommentSchema, hasUnallowedLink } from '../utils/security'
import { validateImageFile } from '../utils/mediaValidation'
import { fromDatetimeLocalValue, toDatetimeLocalValue } from '../utils/dateTime'
import type { DbAnnouncementComment } from '../types/database'

describe('pollService helpers', () => {
  it('calcule correctement les pourcentages des options', () => {
    expect(computeOptionPercentage(0, 0)).toBe(0)
    expect(computeOptionPercentage(3, 10)).toBe(30)
    expect(computeOptionPercentage(2, 3)).toBe(67)
  })

  it('vérifie si un sondage est ouvert selon is_active et closes_at', () => {
    expect(isPollOpen({ is_active: true, closes_at: null })).toBe(true)
    expect(isPollOpen({ is_active: false, closes_at: null })).toBe(false)
    expect(isPollOpen({ is_active: true, closes_at: '2099-01-01T00:00:00Z' })).toBe(true)
    expect(isPollOpen({ is_active: true, closes_at: '2020-01-01T00:00:00Z' })).toBe(false)
  })

  it('interprète la réponse JSON de la RPC cast_poll_vote', () => {
    expect(parseVoteResponse({ status: 'ok', voted_option_id: 'opt-1' })).toEqual({
      status: 'ok',
      votedOptionId: 'opt-1',
    })
    expect(parseVoteResponse({ status: 'already_voted', voted_option_id: 'opt-2' })).toEqual({
      status: 'already_voted',
      votedOptionId: 'opt-2',
    })
    expect(parseVoteResponse('{"status": "closed", "voted_option_id": null}')).toEqual({
      status: 'closed',
      votedOptionId: null,
    })
    expect(parseVoteResponse(true)).toEqual({
      status: 'ok',
      votedOptionId: null,
    })
    expect(parseVoteResponse(false)).toEqual({
      status: 'already_voted',
      votedOptionId: null,
    })
    expect(parseVoteResponse(null)).toEqual({
      status: 'invalid',
      votedOptionId: null,
    })
  })
})

describe('announcementService parseCommentResponse & sortModerationComments', () => {
  it('interprète correctement les statuts de réponse de modération et publication', () => {
    const mockComment = {
      id: 'c-1',
      announcement_id: 'a-1',
      author_name: 'Bob',
      content: 'Bravo !',
      is_approved: true,
      created_at: '2026-11-20T00:00:00Z',
    }
    expect(parseCommentResponse({ status: 'ok', comment: mockComment })).toEqual({
      status: 'ok',
      comment: mockComment,
    })
    expect(parseCommentResponse({ status: 'pending' })).toEqual({
      status: 'pending',
      comment: null,
    })
    expect(parseCommentResponse({ status: 'link_rejected' })).toEqual({
      status: 'link_rejected',
      comment: null,
    })
    expect(parseCommentResponse({ status: 'rate_limited' })).toEqual({
      status: 'rate_limited',
      comment: null,
    })
    expect(parseCommentResponse('invalid')).toEqual({
      status: 'invalid',
      comment: null,
    })
  })

  it('place les commentaires en attente en tête, puis trie du plus récent au plus ancien', () => {
    const list: DbAnnouncementComment[] = [
      {
        id: 'approved-old',
        announcement_id: 'a-1',
        author_name: 'Claire',
        content: 'Ancien approuvé',
        is_approved: true,
        created_at: '2026-11-01T10:00:00Z',
      },
      {
        id: 'pending-old',
        announcement_id: 'a-1',
        author_name: 'Marc',
        content: 'Ancien en attente',
        is_approved: false,
        created_at: '2026-11-02T10:00:00Z',
      },
      {
        id: 'approved-new',
        announcement_id: 'a-1',
        author_name: 'Nadia',
        content: 'Récent approuvé',
        is_approved: true,
        created_at: '2026-11-10T10:00:00Z',
      },
      {
        id: 'pending-new',
        announcement_id: 'a-1',
        author_name: 'Tariq',
        content: 'Récent en attente',
        is_approved: false,
        created_at: '2026-11-12T10:00:00Z',
      },
    ]

    const sorted = sortModerationComments(list)
    expect(sorted.map((c) => c.id)).toEqual([
      'pending-new',
      'pending-old',
      'approved-new',
      'approved-old',
    ])
  })
})

describe('announcementService modération des commentaires (RPC, filtres & RLS)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('retente automatiquement avec p_website_honeypot si la base retourne PGRST202 et respecte le statut pending', async () => {
    mockRpc
      .mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST202', message: 'Could not find post_announcement_comment with p_website' },
      })
      .mockResolvedValueOnce({
        data: { status: 'pending', comment: null },
        error: null,
      })

    const res = await announcementService.addAnnouncementComment('ann-1', {
      author_name: 'Aminata',
      content: 'Très belle avancée sur le projet !',
      website: '',
    })

    expect(mockRpc).toHaveBeenCalledTimes(2)
    expect(mockRpc.mock.calls[0]?.[1]).toHaveProperty('p_website', '')
    expect(mockRpc.mock.calls[1]?.[1]).toHaveProperty('p_website_honeypot', '')
    expect(res.ok).toBe(true)
    expect(res.status).toBe('pending')
    expect(res.comment).toBeNull()
  })

  it('applique comments_moderated et rejette le honeypot dans le repli direct sans RPC', async () => {
    mockRpc.mockResolvedValue({
      data: null,
      error: { code: 'PGRST202', message: 'Function post_announcement_comment not found' },
    })

    // 1. Honeypot rempli -> rejet sans insertion directe
    const botRes = await announcementService.addAnnouncementComment('ann-1', {
      author_name: 'Bot',
      content: 'Message automatique valide',
      website: 'https://bot-field.example',
    })
    expect(botRes.ok).toBe(false)
    expect(botRes.status).toBe('link_rejected')
    expect(mockFrom).not.toHaveBeenCalled()

    // 2. Annonce modérée -> insertion avec is_approved: false et retour pending
    const insertSingleMock = vi.fn().mockResolvedValue({
      data: {
        id: 'c-new',
        announcement_id: 'ann-1',
        author_name: 'Aminata',
        content: 'Félicitations !',
        is_approved: false,
        created_at: '2026-11-30T00:00:00Z',
      },
      error: null,
    })
    const insertSelectMock = vi.fn().mockReturnValue({ single: insertSingleMock })
    const insertMock = vi.fn().mockReturnValue({ select: insertSelectMock })

    const maybeSingleMock = vi.fn().mockResolvedValue({
      data: { allow_comments: true, is_published: true, comments_moderated: true },
      error: null,
    })
    const eqAnnMock = vi.fn().mockReturnValue({ maybeSingle: maybeSingleMock })
    const selectAnnMock = vi.fn().mockReturnValue({ eq: eqAnnMock })

    mockFrom.mockImplementation((table: string) => {
      if (table === 'announcements') return { select: selectAnnMock }
      if (table === 'announcement_comments') return { insert: insertMock }
      return {}
    })

    const res = await announcementService.addAnnouncementComment('ann-1', {
      author_name: 'Aminata',
      content: 'Félicitations !',
      website: '',
    })

    expect(insertMock).toHaveBeenCalledWith([
      expect.objectContaining({
        announcement_id: 'ann-1',
        is_approved: false,
      }),
    ])
    expect(res.ok).toBe(true)
    expect(res.status).toBe('pending')
    expect(res.comment).toBeNull()
  })

  it('filtre explicitement is_approved=true dans getAnnouncementComments', async () => {
    const eqMock = vi.fn()
    const rangeMock = vi.fn().mockResolvedValue({ data: [], error: null })
    const orderMock = vi.fn().mockReturnValue({ range: rangeMock })
    const builder = { eq: eqMock, order: orderMock }
    eqMock.mockReturnValue(builder)
    const selectMock = vi.fn().mockReturnValue(builder)

    mockFrom.mockReturnValue({ select: selectMock })

    await announcementService.getAnnouncementComments('ann-1')

    expect(eqMock).toHaveBeenCalledWith('announcement_id', 'ann-1')
    expect(eqMock).toHaveBeenCalledWith('is_approved', true)
  })

  it('détecte un refus silencieux RLS (0 ligne affectée) lors de l’approbation ou suppression', async () => {
    const updateSelectMock = vi.fn().mockResolvedValue({ data: [], error: null })
    const updateEqMock = vi.fn().mockReturnValue({ select: updateSelectMock })
    const updateMock = vi.fn().mockReturnValue({ eq: updateEqMock })

    const deleteSelectMock = vi.fn().mockResolvedValue({ data: [], error: null })
    const deleteEqMock = vi.fn().mockReturnValue({ select: deleteSelectMock })
    const deleteMock = vi.fn().mockReturnValue({ eq: deleteEqMock })

    mockFrom.mockReturnValue({
      update: updateMock,
      delete: deleteMock,
    })

    const approveRes = await announcementService.setCommentApproval('c-1', true)
    expect(approveRes.ok).toBe(false)
    expect(approveRes.error).toContain('refusée')

    const deleteRes = await announcementService.deleteAnnouncementComment('c-1')
    expect(deleteRes.ok).toBe(false)
    expect(deleteRes.error).toContain('refusée')
  })

  it('approuve en masse tous les commentaires en attente via approveAllPendingComments', async () => {
    const selectMock = vi.fn().mockResolvedValue({
      data: [{ id: 'c-1' }, { id: 'c-2' }],
      error: null,
    })
    const eqApprovedMock = vi.fn().mockReturnValue({ select: selectMock })
    const eqAnnMock = vi.fn().mockReturnValue({ eq: eqApprovedMock })
    const updateMock = vi.fn().mockReturnValue({ eq: eqAnnMock })

    mockFrom.mockReturnValue({ update: updateMock })

    const res = await announcementService.approveAllPendingComments('ann-1')
    expect(res.ok).toBe(true)
    expect(res.count).toBe(2)
    expect(eqAnnMock).toHaveBeenCalledWith('announcement_id', 'ann-1')
    expect(eqApprovedMock).toHaveBeenCalledWith('is_approved', false)
  })
})

describe('announcementCommentSchema & Sécurité liens', () => {
  it('supprime les caractères de contrôle et valide un commentaire correct', () => {
    const res = announcementCommentSchema.safeParse({
      author_name: 'Alice\u0000 \t',
      content: 'Super projet, bon courage ! <3',
    })
    expect(res.success).toBe(true)
    if (res.success) {
      expect(res.data.author_name).toBe('Alice')
      expect(res.data.content).toBe('Super projet, bon courage ! <3')
    }
  })

  it('rejette un commentaire trop court ou vide', () => {
    const res = announcementCommentSchema.safeParse({
      author_name: 'A',
      content: '   ',
    })
    expect(res.success).toBe(false)
  })

  it('détecte et rejette la présence de liens dans les commentaires', () => {
    expect(hasUnallowedLink('Visitez https://spam.com pour gagner')).toBe(true)
    expect(hasUnallowedLink('Regarde www.example.org')).toBe(true)
    expect(hasUnallowedLink('Test sans aucun lien web')).toBe(false)

    const schemaRes = announcementCommentSchema.safeParse({
      author_name: 'Bob',
      content: 'Visitez https://malicious.com',
    })
    expect(schemaRes.success).toBe(false)
  })
})

describe('mediaValidation', () => {
  it('accepte les formats images valides et dérive l extension depuis le type MIME', () => {
    const res = validateImageFile({ type: 'image/jpeg', size: 1024 * 1024 })
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.ext).toBe('jpg')
    }
  })

  it('refuse expressément les fichiers SVG (risque XSS)', () => {
    const res = validateImageFile({ type: 'image/svg+xml', size: 2048 })
    expect(res.ok).toBe(false)
  })

  it('refuse les fichiers dépassant la taille limite', () => {
    const res = validateImageFile({ type: 'image/png', size: 6 * 1024 * 1024 })
    expect(res.ok).toBe(false)
  })
})

describe('dateTime helpers', () => {
  it('convertit convenablement un ISO UTC en valeur datetime-local et réciproquement', () => {
    const iso = '2026-11-20T14:30:00.000Z'
    const localVal = toDatetimeLocalValue(iso)
    expect(localVal).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)

    const backToIso = fromDatetimeLocalValue(localVal)
    expect(backToIso).toBeTruthy()
    expect(new Date(backToIso!).getTime()).toBe(new Date(localVal).getTime())
  })

  it('gère les valeurs nulles ou invalides avec tolérance', () => {
    expect(toDatetimeLocalValue(null)).toBe('')
    expect(toDatetimeLocalValue('invalid')).toBe('')
    expect(fromDatetimeLocalValue('')).toBeNull()
    expect(fromDatetimeLocalValue(null)).toBeNull()
  })
})
