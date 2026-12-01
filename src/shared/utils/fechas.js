/**
 * Utilidades de fechas y horas.
 *
 * CONTEXTO (importante para cualquier feature que muestre fechas):
 * - MySQL corre en UTC. Las columnas `created_at` / `updated_at` / `expires_at` (DATETIME con DEFAULT
 *   CURRENT_TIMESTAMP o NOW()) llegan del API como "YYYY-MM-DD HH:MM:SS" SIN zona horaria, pero en UTC.
 * - `new Date("2026-11-26 21:15:57")` interpreta esa cadena como hora LOCAL del navegador, y el resultado
 *   sale desfasado (5 h en Colombia). Por eso los timestamps UTC se deben pasar por `parseUtc`.
 * - Las columnas `fecha` (DATE) y `hora` (TIME) las escribe PHP en hora de Colombia (America/Bogota).
 *   Ya son hora local de Colombia: NO se convierten, solo se formatean (ver `formatFechaHoraLocal`).
 *
 * Todo se muestra siempre en hora de Colombia, sin importar la zona del navegador del usuario.
 */

export const TIMEZONE = 'America/Bogota'
const LOCALE = 'es-CO'

const tieneZona = (s) => /(Z|[+-]\d{2}:?\d{2})$/i.test(s)

/** Fecha de hoy en Colombia como "YYYY-MM-DD" (para inputs type="date" y filtros), sin importar la zona del navegador. */
export const hoyColombia = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())

/**
 * Convierte un timestamp del API (UTC, normalmente sin zona) en un Date correcto.
 * Devuelve null si el valor está vacío o no es una fecha válida.
 */
export const parseUtc = (valor) => {
  if (!valor) return null
  if (valor instanceof Date) return isNaN(valor) ? null : valor

  const s = String(valor).trim()
  // Solo fecha ("YYYY-MM-DD"): no es un instante en el tiempo, se toma como mediodía UTC para que
  // al mostrarla en Colombia nunca cambie de día.
  const normalizado = !s.includes(':')
    ? `${s}T12:00:00Z`
    : tieneZona(s) ? s : `${s.replace(' ', 'T')}Z`

  const d = new Date(normalizado)
  return isNaN(d) ? null : d
}

/** Timestamp UTC del API → "26 de noviembre de 2026, 04:15 p. m." (hora de Colombia). */
export const formatDateTimeUtc = (valor, opciones = {}) => {
  const d = parseUtc(valor)
  if (!d) return '-'
  return d.toLocaleString(LOCALE, {
    timeZone: TIMEZONE,
    year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
    ...opciones,
  })
}

/** Timestamp UTC del API → solo la fecha en hora de Colombia ("26 de noviembre de 2026"). */
export const formatDateUtc = (valor, opciones = {}) => {
  const d = parseUtc(valor)
  if (!d) return '-'
  return d.toLocaleDateString(LOCALE, {
    timeZone: TIMEZONE,
    year: 'numeric', month: 'long', day: 'numeric',
    ...opciones,
  })
}

/**
 * Par `fecha` (DATE) + `hora` (TIME) escritos por PHP en hora de Colombia → texto.
 * No convierte zona horaria: la cadena sin zona se interpreta como local y se formatea tal cual.
 */
export const formatFechaHoraLocal = (fecha, hora, opciones = {}) => {
  if (!fecha) return '-'
  const d = new Date(`${String(fecha).slice(0, 10)}T${hora || '00:00:00'}`)
  if (isNaN(d)) return '-'
  return d.toLocaleString(LOCALE, {
    year: 'numeric', month: 'long', day: 'numeric',
    ...(hora ? { hour: '2-digit', minute: '2-digit' } : {}),
    ...opciones,
  })
}
