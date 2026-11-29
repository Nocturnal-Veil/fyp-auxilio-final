import { describe, expect, it } from 'vitest'
import { validatePassword } from './password'

describe('validatePassword()', () => {
  it('accepts a password meeting every rule', () => expect(validatePassword('Auxilio@25')).toBeNull())
  it('rejects a password shorter than 8 characters', () => expect(validatePassword('Ab@1')).toBe('Password must be at least 8 characters.'))
  it('rejects a password with no capital letter', () => expect(validatePassword('auxilio@25')).toBe('Password must include at least 1 capital letter.'))
  it('rejects a password with no number', () => expect(validatePassword('Auxilio@ai')).toBe('Password must include at least 1 number.'))
  it('rejects a password with no special character', () => expect(validatePassword('Auxilio2025')).toBe('Password must include at least 1 special character.'))
  it('rejects an empty password', () => expect(validatePassword('')).toBe('Password must be at least 8 characters.'))
})
