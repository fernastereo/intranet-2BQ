import { ref } from 'vue'
import { useAuth } from './useAuth'

/**
 * Traslados a terceros ("Dar traslado a...").
 *  - Oficina (Bearer): crear/editar/eliminar borradores, generar radicado y enviar.
 *  - Tercero (X-Traslado-Token): OTP al correo y consulta de su traslado.
 * Todas las funciones devuelven los datos o null (y dejan el mensaje en apiError).
 */
export const useTraslados = () => {
  const BASE_API_URL = import.meta.env.VITE_BASE_API_URL
  const { token } = useAuth()

  const loading = ref(false)
  const apiError = ref('')

  const call = async (path, { method = 'GET', headers = {}, body } = {}) => {
    apiError.value = ''
    loading.value = true
    try {
      const response = await fetch(`${BASE_API_URL}${path}`, { method, headers, body })
      const text = await response.text()
      let data = {}
      try {
        data = text ? JSON.parse(text) : {}
      } catch {
        apiError.value = 'Respuesta no válida del servidor'
        return null
      }
      if (!response.ok || data.status === 'error') {
        apiError.value = data.message || `Error ${response.status}`
        return null
      }
      return data.data ?? data
    } catch (error) {
      apiError.value = error.message
      return null
    } finally {
      loading.value = false
    }
  }

  const bearer = () => ({ Authorization: `Bearer ${token.value}` })

  const buildFormData = (payload) => {
    const fd = new FormData()
    fd.append('destinatario_nombre', payload.destinatario_nombre ?? '')
    fd.append('destinatario_email', payload.destinatario_email ?? '')
    fd.append('destinatario_direccion', payload.destinatario_direccion ?? '')
    fd.append('descripcion', payload.descripcion ?? '')
    if (payload.eliminarAdjuntos?.length) fd.append('eliminar_adjuntos', payload.eliminarAdjuntos.join(','))
    payload.archivos?.forEach((f) => fd.append('files[]', f))
    return fd
  }

  // ── Oficina ──
  const crearTraslado = (solicitudId, payload) =>
    call(`/solicitudes/${solicitudId}/traslados`, { method: 'POST', headers: bearer(), body: buildFormData(payload) })

  const editarTraslado = (solicitudId, trasladoId, payload) =>
    call(`/solicitudes/${solicitudId}/traslados/${trasladoId}`, { method: 'POST', headers: bearer(), body: buildFormData(payload) })

  const eliminarTraslado = async (solicitudId, trasladoId) =>
    (await call(`/solicitudes/${solicitudId}/traslados/${trasladoId}`, { method: 'DELETE', headers: bearer() })) !== null

  const radicarTraslado = (solicitudId, trasladoId) =>
    call(`/solicitudes/${solicitudId}/traslados/${trasladoId}/radicado-salida`, { method: 'POST', headers: bearer() })

  const enviarTraslado = (solicitudId, trasladoId) =>
    call(`/solicitudes/${solicitudId}/traslados/${trasladoId}/enviar`, { method: 'POST', headers: bearer() })

  // ── Tercero (público) ──
  const solicitarOtpTraslado = ({ codigo, email }) =>
    call('/traslados/otp/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codigo, email }),
    })

  const verificarOtpTraslado = ({ codigo, email, otp }) =>
    call('/traslados/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codigo, email, otp }),
    })

  const getTrasladoPublico = (codigo, trasladoToken) =>
    call(`/traslados/${encodeURIComponent(codigo)}`, { headers: { 'X-Traslado-Token': trasladoToken } })

  return {
    loading,
    apiError,
    crearTraslado,
    editarTraslado,
    eliminarTraslado,
    radicarTraslado,
    enviarTraslado,
    solicitarOtpTraslado,
    verificarOtpTraslado,
    getTrasladoPublico,
  }
}
