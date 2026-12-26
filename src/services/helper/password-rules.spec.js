import { describe, it, expect } from 'vitest'
import { checkPassword, isPasswordValid } from './password-rules.js'

const failed = (p) => checkPassword(p).filter((c) => !c.isValid).map((c) => c.key)

// ค่าคาดหวังอ้างกฎของ jewelry-api PasswordValidator.cs
describe('password-rules', () => {
  it('accepts a password that satisfies every rule', () => {
    expect(failed('Kp7#mTw4Rx')).toEqual([])
    expect(isPasswordValid('Kp7#mTw4Rx')).toBe(true)
  })

  it.each([
    ['Kp7#mTw', ['length']],
    ['Kp7#mTw4RxKp7#mTw4Rxa', ['length']],
    ['kp7#mtw4rx', ['upper']],
    ['KP7#MTW4RX', ['lower']],
    ['Kp#mTwqRx', ['digit']],
    ['Kp7xmTw4Rx', ['special']],
    ['Kp7#mTTTw4', ['repeat']],
    ['Kp#mTw123x', ['sequence']],
    ['Kp#mTw987x', ['sequence']],
    ['Kp#mTw1239', ['sequence']],
    ['Kp7#mTw4 Rx', ['allowedChars']],
    ['Kp7#mTw4-Rx', ['allowedChars']]
  ])('%s fails %j', (password, rules) => {
    expect(failed(password)).toEqual(rules)
  })

  it('treats Thai digit sequences like the API does', () => {
    expect(failed('Kp#mTw๑๒๓x')).toEqual(['sequence'])
    expect(failed('Kp#mTw๑๓๕x')).toEqual([])
  })

  it('requires 4 unique characters', () => {
    expect(failed('Aa1!Aa1!')).toEqual([])
    expect(failed('AAaaAAaa')).toContain('unique')
  })
})
