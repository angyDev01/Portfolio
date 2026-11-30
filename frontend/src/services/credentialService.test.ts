import { describe, it, expect } from 'vitest'
import {
  sortCredentials,
  isCredentialExpired,
  formatCredentialPeriod,
  getDocumentType,
} from './credentialService'
import type { DbCredential } from '../types/database'

describe('credentialService helpers', () => {
  it('trie correctement avec les featured en premier, puis display_order, puis issue_date', () => {
    const list: DbCredential[] = [
      {
        id: '1',
        kind: 'certification',
        title: 'Cert A',
        issuer: 'Org',
        issue_date: '2023-01-01',
        skills: [],
        is_featured: false,
        display_order: 1,
      },
      {
        id: '2',
        kind: 'degree',
        title: 'Degree B',
        issuer: 'Uni',
        issue_date: '2022-01-01',
        skills: [],
        is_featured: true,
        display_order: 2,
      },
      {
        id: '3',
        kind: 'degree',
        title: 'Degree C',
        issuer: 'Uni',
        issue_date: '2024-01-01',
        skills: [],
        is_featured: true,
        display_order: 1,
      },
    ]

    const sorted = sortCredentials(list)
    expect(sorted[0]?.id).toBe('3') // featured + display_order: 1
    expect(sorted[1]?.id).toBe('2') // featured + display_order: 2
    expect(sorted[2]?.id).toBe('1') // not featured
  })

  it('détecte correctement les dates d expiration', () => {
    expect(isCredentialExpired(null)).toBe(false)
    expect(isCredentialExpired(undefined)).toBe(false)
    expect(isCredentialExpired('2020-01-01')).toBe(true)
    expect(isCredentialExpired('2099-12-31')).toBe(false)
    expect(isCredentialExpired('invalid-date')).toBe(false)
  })

  it('formate la période d obtention et expiration en français', () => {
    const periodSingle = formatCredentialPeriod('2024-05-15')
    expect(periodSingle).toContain('2024')
    expect(periodSingle).toContain('Délivré en')

    const periodExpired = formatCredentialPeriod('2022-01-01', '2023-01-01')
    expect(periodExpired).toContain('Expiré')

    const periodValid = formatCredentialPeriod('2024-01-01', '2099-01-01')
    expect(periodValid).toContain('Valide jusqu')
  })

  it('identifie le type de document d après son URL', () => {
    expect(getDocumentType(null)).toBe('none')
    expect(getDocumentType('')).toBe('none')
    expect(getDocumentType('https://domain.com/proof.pdf')).toBe('pdf')
    expect(getDocumentType('https://domain.com/proof.pdf?token=123')).toBe('pdf')
    expect(getDocumentType('https://domain.com/proof.PNG?t=123')).toBe('image')
    expect(getDocumentType('https://domain.com/proof.webp')).toBe('image')
    expect(getDocumentType('https://domain.com/proof.docx')).toBe('none')
  })
})
