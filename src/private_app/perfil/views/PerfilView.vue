<template>
  <PageHeader title="Mi perfil" :isLoading="false" />

  <div class="mx-4 my-4 flex max-w-3xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
    <div>
      <h1 class="text-2xl font-semibold text-gray-900">Mi perfil</h1>
      <p class="mt-1 text-sm text-gray-500">Administre su información personal y la seguridad de su cuenta.</p>
    </div>

    <LoadingSpinner v-if="!profile" class="flex items-center justify-center pt-16" />

    <template v-else>
      <!-- Información personal -->
      <section class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <h2 class="text-sm font-bold tracking-wide text-gray-500 uppercase">Información personal</h2>

        <!-- Foto -->
        <div class="mt-4 flex items-center gap-5">
          <img
            v-if="profile.avatar"
            :src="profile.avatar"
            :alt="`Foto de ${profile.name}`"
            class="size-20 rounded-full object-cover ring-1 ring-gray-200"
          />
          <div v-else class="flex size-20 items-center justify-center rounded-full bg-gray-300 text-2xl font-semibold text-gray-700">
            {{ getUserInitials(profile.name) }}
          </div>

          <div>
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                :disabled="saving"
                @click="fileInput.click()"
                class="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <CameraIcon class="size-4" />
                {{ profile.avatar ? 'Cambiar foto' : 'Subir foto' }}
              </button>
              <button
                v-if="profile.avatar"
                type="button"
                :disabled="saving"
                @click="quitarFoto"
                class="inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Quitar
              </button>
            </div>
            <p class="mt-2 text-xs text-gray-500">JPG o PNG, hasta 5 MB. Se recorta en cuadrado automáticamente.</p>
            <input ref="fileInput" type="file" accept="image/jpeg,image/png" class="sr-only" @change="onSeleccionarFoto" />
          </div>
        </div>

        <!-- Nombre -->
        <form class="mt-6" @submit.prevent="guardarNombre" novalidate>
          <label for="nombre" class="mb-1.5 block text-sm font-medium text-gray-700">Nombre</label>
          <div class="flex flex-col gap-3 sm:flex-row">
            <input
              id="nombre"
              v-model="nombre"
              type="text"
              maxlength="150"
              autocomplete="name"
              class="w-full rounded-lg border px-3.5 py-2.5 text-sm transition-all focus:border-transparent focus:ring-2 focus:ring-[#1A4972]"
              :class="errorNombre ? 'border-red-300' : 'border-gray-300'"
            />
            <button
              type="submit"
              :disabled="saving || !nombreCambio"
              class="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#FFA800] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#E69500] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Guardar nombre
            </button>
          </div>
          <p v-if="errorNombre" class="mt-1.5 text-xs text-red-600">{{ errorNombre }}</p>
        </form>

        <!-- Datos de solo lectura -->
        <dl class="mt-6 grid grid-cols-1 gap-4 border-t border-gray-100 pt-4 sm:grid-cols-3">
          <div>
            <dt class="text-xs text-gray-500">Usuario</dt>
            <dd class="mt-0.5 text-sm text-gray-900">{{ profile.username }}</dd>
          </div>
          <div class="sm:col-span-1">
            <dt class="text-xs text-gray-500">Correo (con el que inicia sesión)</dt>
            <dd class="mt-0.5 truncate text-sm text-gray-900" :title="profile.email">{{ profile.email }}</dd>
          </div>
          <div>
            <dt class="text-xs text-gray-500">Miembro desde</dt>
            <dd class="mt-0.5 text-sm text-gray-900">{{ formatDateUtc(profile.created_at) }}</dd>
          </div>
        </dl>
        <p class="mt-3 text-xs text-gray-400">Para cambiar el usuario o el correo, comuníquese con el administrador.</p>
      </section>

      <!-- Contraseña -->
      <section class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <h2 class="text-sm font-bold tracking-wide text-gray-500 uppercase">Cambiar contraseña</h2>

        <form class="mt-4 flex flex-col gap-4" @submit.prevent="guardarPassword" novalidate>
          <div>
            <label for="actual" class="mb-1.5 block text-sm font-medium text-gray-700">Contraseña actual</label>
            <input
              id="actual"
              v-model="pwd.actual"
              type="password"
              autocomplete="current-password"
              class="w-full rounded-lg border px-3.5 py-2.5 text-sm transition-all focus:border-transparent focus:ring-2 focus:ring-[#1A4972]"
              :class="errores.actual ? 'border-red-300' : 'border-gray-300'"
            />
            <p v-if="errores.actual" class="mt-1.5 text-xs text-red-600">{{ errores.actual }}</p>
          </div>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label for="nueva" class="mb-1.5 block text-sm font-medium text-gray-700">Nueva contraseña</label>
              <input
                id="nueva"
                v-model="pwd.nueva"
                type="password"
                autocomplete="new-password"
                class="w-full rounded-lg border px-3.5 py-2.5 text-sm transition-all focus:border-transparent focus:ring-2 focus:ring-[#1A4972]"
                :class="errores.nueva ? 'border-red-300' : 'border-gray-300'"
              />
              <p v-if="errores.nueva" class="mt-1.5 text-xs text-red-600">{{ errores.nueva }}</p>
              <p v-else class="mt-1.5 text-xs text-gray-500">Mínimo 8 caracteres.</p>
            </div>
            <div>
              <label for="confirmar" class="mb-1.5 block text-sm font-medium text-gray-700">Confirmar nueva contraseña</label>
              <input
                id="confirmar"
                v-model="pwd.confirmar"
                type="password"
                autocomplete="new-password"
                class="w-full rounded-lg border px-3.5 py-2.5 text-sm transition-all focus:border-transparent focus:ring-2 focus:ring-[#1A4972]"
                :class="errores.confirmar ? 'border-red-300' : 'border-gray-300'"
              />
              <p v-if="errores.confirmar" class="mt-1.5 text-xs text-red-600">{{ errores.confirmar }}</p>
            </div>
          </div>

          <div class="flex items-center justify-between gap-4">
            <p class="text-xs text-gray-500">Al cambiarla se cerrará su sesión en los demás dispositivos.</p>
            <button
              type="submit"
              :disabled="saving"
              class="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#1A4972] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#143a5c] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cambiar contraseña
            </button>
          </div>
        </form>
      </section>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import Swal from 'sweetalert2'
import { CameraIcon } from '@heroicons/vue/24/outline'
import { useAuth } from '@/shared/composables/useAuth'
import { useProfile } from '@/shared/composables/useProfile'
import { formatDateUtc } from '@/shared/utils/fechas'
import PageHeader from '@/shared/components/common/PageHeader.vue'
import LoadingSpinner from '@/shared/components/common/LoadingSpinner.vue'

const MAX_AVATAR_MB = 5

const { getUserInitials } = useAuth()
const { profile, saving, apiError, loadProfile, actualizarNombre, cambiarPassword, subirAvatar, quitarAvatar } = useProfile()

const fileInput = ref(null)
const nombre = ref('')
const errorNombre = ref('')
const pwd = ref({ actual: '', nueva: '', confirmar: '' })
const errores = ref({})

// El campo de nombre se llena cuando el perfil se carga y se mantiene sincronizado si cambia desde otro sitio
watch(() => profile.value?.name, (valor) => { nombre.value = valor ?? '' }, { immediate: true })

const nombreCambio = computed(() => nombre.value.trim() !== (profile.value?.name ?? '').trim())

const mostrarError = (titulo) =>
  Swal.fire({ icon: 'error', title: titulo, text: apiError.value || 'Ocurrió un error inesperado.', confirmButtonColor: '#FFA800' })

const mostrarOk = (titulo, texto) =>
  Swal.fire({ icon: 'success', title: titulo, text: texto, timer: 2000, showConfirmButton: false })

const guardarNombre = async () => {
  errorNombre.value = ''
  const valor = nombre.value.trim()
  if (valor.length < 2) {
    errorNombre.value = 'El nombre debe tener al menos 2 caracteres'
    return
  }
  if (await actualizarNombre(valor)) {
    await mostrarOk('Nombre actualizado')
  } else {
    await mostrarError('No se pudo actualizar el nombre')
  }
}

const onSeleccionarFoto = async (event) => {
  const file = event.target.files?.[0]
  event.target.value = '' // permite volver a elegir el mismo archivo
  if (!file) return

  if (!['image/jpeg', 'image/png'].includes(file.type)) {
    await Swal.fire({ icon: 'warning', title: 'Formato no válido', text: 'La foto debe ser JPG o PNG.', confirmButtonColor: '#FFA800' })
    return
  }
  if (file.size > MAX_AVATAR_MB * 1024 * 1024) {
    await Swal.fire({ icon: 'warning', title: 'Imagen muy pesada', text: `La foto no puede superar ${MAX_AVATAR_MB} MB.`, confirmButtonColor: '#FFA800' })
    return
  }

  if (await subirAvatar(file)) {
    await mostrarOk('Foto actualizada')
  } else {
    await mostrarError('No se pudo subir la foto')
  }
}

const quitarFoto = async () => {
  if (await quitarAvatar()) {
    await mostrarOk('Foto eliminada')
  } else {
    await mostrarError('No se pudo eliminar la foto')
  }
}

const guardarPassword = async () => {
  const { actual, nueva, confirmar } = pwd.value
  errores.value = {}

  if (!actual) errores.value.actual = 'Ingrese su contraseña actual'
  if (nueva.length < 8) errores.value.nueva = 'La nueva contraseña debe tener al menos 8 caracteres'
  else if (nueva === actual) errores.value.nueva = 'Debe ser diferente de la actual'
  if (confirmar !== nueva) errores.value.confirmar = 'Las contraseñas no coinciden'
  if (Object.keys(errores.value).length) return

  if (await cambiarPassword(actual, nueva)) {
    pwd.value = { actual: '', nueva: '', confirmar: '' }
    await mostrarOk('Contraseña actualizada', 'Se cerró su sesión en los demás dispositivos.')
  } else {
    // El mensaje del API (por ejemplo "contraseña actual incorrecta") se muestra junto al campo correspondiente
    if (apiError.value?.toLowerCase().includes('incorrecta')) {
      errores.value.actual = apiError.value
    } else {
      await mostrarError('No se pudo cambiar la contraseña')
    }
  }
}

onMounted(() => loadProfile(true))
</script>
