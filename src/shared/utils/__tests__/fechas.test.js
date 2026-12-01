import { describe, it, expect } from 'vitest'
import { parseUtc, formatDateTimeUtc, formatDateUtc, formatFechaHoraLocal } from '../fechas'

describe('fechas', () => {
  it('interpreta created_at (UTC sin zona) como UTC, no como hora local del navegador', () => {
    expect(parseUtc('2026-11-26 21:15:57').toISOString()).toBe('2026-11-26T21:15:57.000Z')
  })

  it('respeta las fechas que ya traen zona horaria', () => {
    expect(parseUtc('2026-11-26T21:15:57Z').toISOString()).toBe('2026-11-26T21:15:57.000Z')
    expect(parseUtc('2026-11-26T16:15:57-05:00').toISOString()).toBe('2026-11-26T21:15:57.000Z')
  })

  it('devuelve null con valores vacíos o inválidos', () => {
    expect(parseUtc('')).toBeNull()
    expect(parseUtc(null)).toBeNull()
    expect(parseUtc('no es fecha')).toBeNull()
  })

  it('muestra la hora de Colombia (UTC-5) sin importar la zona del navegador', () => {
    // 21:15 UTC = 4:15 p. m. en Colombia
    expect(formatDateTimeUtc('2026-11-26 21:15:57')).toMatch(/4:15/)
  })

  it('no cambia de día al mostrar la fecha de un instante cercano a la medianoche UTC', () => {
    // 02:00 UTC del 27 = 9:00 p. m. del 26 en Colombia
    expect(formatDateUtc('2026-11-27 02:00:00')).toMatch(/26/)
  })

  it('formatFechaHoraLocal no convierte la zona: fecha y hora ya son de Colombia', () => {
    expect(formatFechaHoraLocal('2026-11-24', '11:05:47')).toMatch(/11:05/)
  })

  it('devuelve "-" cuando no hay fecha', () => {
    expect(formatDateTimeUtc(null)).toBe('-')
    expect(formatFechaHoraLocal(null, null)).toBe('-')
  })
})
