import { ref } from 'vue'
import { useAuth } from './useAuth'

export const useProfile = () => {
  const BASE_API_URL = import.meta.env.VITE_BASE_API_URL
  // `profile` vive en useAuth: es compartido entre la vista de perfil y el bloque de usuario del menú (al editar
  // el nombre o la foto ambos se actualizan sin recargar) y se limpia solo al cerrar sesión.
  const { token, profile, getUser } = useAuth()

  const saving = ref(false)
  const apiError = ref('')

  /** Carga el perfil una sola vez (o de nuevo con force = true). */
  const loadProfile = async (force = false) => {
    if (profile.value && !force) return profile.value
    profile.value = await getUser()
    return profile.value
  }

  // Llamada común: devuelve data.data (o true si no hay datos) y deja el mensaje en apiError si falla
  const request = async (path, { method = 'GET', json, formData } = {}) => {
    apiError.value = null
    saving.value = true

    try {
      const headers = { Authorization: `Bearer ${token.value}` }
      if (json) headers['Content-Type'] = 'application/json'

      const response = await fetch(`${BASE_API_URL}${path}`, {
        method,
        headers,
        body: json ? JSON.stringify(json) : formData,
      })
      const data = await response.json()

      if (data.status === 'error') {
        apiError.value = data.message
        return null
      }
      return data.data ?? true
    } catch (error) {
      apiError.value = error.message
      return null
    } finally {
      saving.value = false
    }
  }

  const guardarPerfil = (resultado) => {
    if (resultado && resultado !== true) profile.value = resultado
    return !!resultado
  }

  const actualizarNombre = async (name) =>
    guardarPerfil(await request('/user', { method: 'PUT', json: { name } }))

  const cambiarPassword = async (currentPassword, newPassword) =>
    !!(await request('/user/password', {
      method: 'POST',
      json: { current_password: currentPassword, new_password: newPassword },
    }))

  const subirAvatar = async (file) => {
    const fd = new FormData()
    fd.append('avatar', file)
    return guardarPerfil(await request('/user/avatar', { method: 'POST', formData: fd }))
  }

  const quitarAvatar = async () =>
    guardarPerfil(await request('/user/avatar', { method: 'DELETE' }))

  return {
    profile,
    saving,
    apiError,
    loadProfile,
    actualizarNombre,
    cambiarPassword,
    subirAvatar,
    quitarAvatar,
  }
}
