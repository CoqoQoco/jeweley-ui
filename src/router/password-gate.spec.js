import { describe, it, expect } from 'vitest'
import { resolvePasswordGate, resolveAfterPasswordChange } from './password-gate.js'

const to = (fullPath) => ({ fullPath, path: fullPath.split('?')[0] })

describe('password-gate', () => {
  it('passes everything when the user is not forced', () => {
    expect(resolvePasswordGate({ mustChangePassword: false, to: to('/dashboard') })).toBeNull()
  })

  it.each(['/change-password', '/change-password?redirect=/x', '/login'])('does not loop on %s', (path) => {
    expect(resolvePasswordGate({ mustChangePassword: true, to: to(path) })).toBeNull()
  })

  it.each(['/dashboard?a=1', '/mobile/dashboard'])('redirects %s and keeps it', (path) => {
    expect(resolvePasswordGate({ mustChangePassword: true, to: to(path) })).toEqual({
      path: '/change-password',
      query: { redirect: path }
    })
  })

  it.each([undefined, '//evil.example', 'https://evil.example', '/login', '/change-password', ['/a'], '/'])(
    'falls back to /dashboard for redirect %s',
    (redirect) => {
      expect(resolveAfterPasswordChange(redirect)).toBe('/dashboard')
    }
  )

  it('returns to a safe internal path', () => {
    expect(resolveAfterPasswordChange('/sale/invoice?x=1')).toBe('/sale/invoice?x=1')
  })
})
