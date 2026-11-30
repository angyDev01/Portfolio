import { describe, expect, it } from 'vitest'
import { urlBase64ToUint8Array } from './pushService'

describe('pushService.urlBase64ToUint8Array', () => {
  it('décode une chaîne Base64URL sans padding en Uint8Array', () => {
    // "Hello" en Base64URL = "SGVsbG8"
    const bytes = urlBase64ToUint8Array('SGVsbG8')
    expect(Array.from(bytes)).toEqual([72, 101, 108, 108, 111])
  })

  it('gère les caractères - et _ propres à Base64URL', () => {
    // 0xfb, 0xff => Base64 "+/8=" => Base64URL "-_8"
    const bytes = urlBase64ToUint8Array('-_8')
    expect(Array.from(bytes)).toEqual([0xfb, 0xff])
  })
})
