import { describe, expect, it } from 'vitest'
import { maskPhone } from './format'

describe('maskPhone', () => {
  it('formata celular e fixo enquanto digita', () => {
    expect(maskPhone('')).toBe('')
    expect(maskPhone('8')).toBe('(8')
    expect(maskPhone('83')).toBe('(83')
    expect(maskPhone('839')).toBe('(83) 9')
    expect(maskPhone('8399999')).toBe('(83) 9999-9')
    expect(maskPhone('83999999999')).toBe('(83) 99999-9999')
    expect(maskPhone('8335125222')).toBe('(83) 3512-5222')
  })
  it('ignora letras e limita a 11 dígitos', () => {
    expect(maskPhone('(83) 99999-9999 99')).toBe('(83) 99999-9999')
    expect(maskPhone('abc')).toBe('')
  })
})
