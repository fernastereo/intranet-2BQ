<template>
  <PageHeader :isLoading="loading" @refresh="consultar()" />

  <div class="mx-4 my-4 flex flex-col gap-6 px-4 sm:px-6 lg:px-8">
    <div>
      <h1 class="text-2xl font-semibold text-gray-900">Asignaciones por usuario</h1>
      <p class="mt-1 text-sm text-gray-500">
        Consulte las solicitudes asignadas a un usuario en un día o rango de fechas y envíele el listado por correo.
      </p>
    </div>

    <!-- Filtros -->
    <div class="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
      <div class="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <label for="usuario" class="mb-1.5 block text-sm font-medium text-gray-700">Usuario</label>
          <div class="grid grid-cols-1">
            <select
              id="usuario"
              v-model="filtros.userId"
              class="col-start-1 row-start-1 w-full appearance-none rounded-lg border border-gray-300 bg-white py-2.5 pr-8 pl-3.5 text-sm focus:border-transparent focus:ring-2 focus:ring-[#1A4972] focus:outline-none"
            >
              <option value="">Seleccione un usuario…</option>
              <option v-for="u in usuarios" :key="u.id" :value="u.id">{{ u.name || u.username }}</option>
            </select>
            <ChevronDownIcon class="pointer-events-none col-start-1 row-start-1 mr-2 size-4 self-center justify-self-end text-gray-500" aria-hidden="true" />
          </div>
        </div>
        <div>
          <label for="desde" class="mb-1.5 block text-sm font-medium text-gray-700">Desde</label>
          <input
            id="desde"
            v-model="filtros.desde"
            type="date"
            :max="filtros.hasta || undefined"
            class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm transition-all focus:border-transparent focus:ring-2 focus:ring-[#1A4972]"
          />
        </div>
        <div>
          <label for="hasta" class="mb-1.5 block text-sm font-medium text-gray-700">Hasta</label>
          <input
            id="hasta"
            v-model="filtros.hasta"
            type="date"
            :min="filtros.desde || undefined"
            class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm transition-all focus:border-transparent focus:ring-2 focus:ring-[#1A4972]"
          />
        </div>
        <div class="flex items-end gap-2">
          <button
            type="button"
            @click="asignadasHoy"
            class="inline-flex flex-1 items-center justify-center rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            Asignadas hoy
          </button>
          <button
            type="button"
            @click="consultar()"
            :disabled="loading"
            class="inline-flex flex-1 items-center justify-center rounded-lg bg-[#FFA800] px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#E69500] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Consultar
          </button>
        </div>
      </div>
    </div>

    <!-- Resultado -->
    <div class="rounded-lg border border-gray-200 bg-white shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-6 py-4">
        <p class="text-sm text-gray-600">
          <template v-if="consultado">
            <span class="font-semibold text-gray-900">{{ asignaciones.total }}</span>
            solicitud(es) asignada(s) a
            <span class="font-semibold text-gray-900">{{ asignaciones.usuario?.name }}</span>
            <span class="text-gray-500">({{ periodoTexto }})</span>
          </template>
          <template v-else>Seleccione un usuario y consulte para ver el listado.</template>
        </p>
        <button
          type="button"
          :disabled="enviando || !consultado || !asignaciones.total"
          @click="enviar"
          class="inline-flex items-center gap-2 rounded-lg bg-[#1A4972] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#143a5c] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <EnvelopeIcon class="size-4" />
          {{ enviando ? 'Enviando…' : `Enviar a ${asignaciones.usuario?.name ?? 'usuario'}` }}
        </button>
      </div>

      <div class="px-2 pb-2 sm:px-4">
        <div class="overflow-x-auto">
          <div class="inline-block min-w-full py-2 align-middle">
            <LoadingSpinner v-if="loading" class="flex items-center justify-center pt-16 pb-16" />
            <p v-else-if="apiError" class="py-12 text-center text-sm text-red-500">{{ apiError }}</p>
            <table v-else-if="consultado && asignaciones.solicitudes.length" class="min-w-full divide-y divide-gray-300">
              <thead>
                <tr class="text-left text-sm font-semibold text-gray-900">
                  <th class="py-3.5 pr-3 pl-4 sm:pl-0">Solicitud</th>
                  <th class="px-3 py-3.5">Titular</th>
                  <th class="px-3 py-3.5">Subcategoría</th>
                  <th class="px-3 py-3.5">Estado</th>
                  <th class="px-3 py-3.5">Asignada</th>
                  <th class="px-3 py-3.5">Asignada por</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-200 text-sm text-gray-700">
                <tr v-for="s in asignaciones.solicitudes" :key="s.id" class="hover:bg-gray-50">
                  <td class="py-3 pr-3 pl-4 whitespace-nowrap font-semibold sm:pl-0">
                    <RouterLink :to="{ name: 'editar-ventanilla', params: { id: s.id } }" class="text-[#1A4972] hover:underline">
                      {{ String(s.numerosolicitud).padStart(4, '0') }}-{{ s.vigencia }}
                    </RouterLink>
                  </td>
                  <td class="px-3 py-3 uppercase max-w-[220px] truncate" :title="s.titular">{{ s.titular || '—' }}</td>
                  <td class="px-3 py-3 max-w-[260px] truncate" :title="s.subcategoria">{{ s.subcategoria || '—' }}</td>
                  <td class="px-3 py-3 whitespace-nowrap">
                    <Badge :color="s.estado.class">{{ s.estado.nombre }}</Badge>
                    <span v-if="s.tiene_respuesta" class="ml-1 text-xs text-gray-400">con respuesta</span>
                  </td>
                  <td class="px-3 py-3 whitespace-nowrap">{{ formatDateTimeUtc(s.asignada_at, { month: 'short' }) }}</td>
                  <td class="px-3 py-3 whitespace-nowrap">
                    <span v-if="s.asignado_por">{{ s.asignado_por }}</span>
                    <span v-else class="text-gray-400">Auto-asignada</span>
                  </td>
                </tr>
              </tbody>
            </table>
            <p v-else-if="consultado" class="py-12 text-center text-sm text-gray-400">
              No hay solicitudes asignadas en ese periodo.
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import Swal from 'sweetalert2'
import { ChevronDownIcon } from '@heroicons/vue/16/solid'
import { EnvelopeIcon } from '@heroicons/vue/24/outline'
import { useReportes } from '@/shared/composables/useReportes'
import { useSolicitudes } from '@/shared/composables/useSolicitudes'
import { formatDateTimeUtc, hoyColombia } from '@/shared/utils/fechas'
import PageHeader from '@/shared/components/common/PageHeader.vue'
import LoadingSpinner from '@/shared/components/common/LoadingSpinner.vue'
import Badge from '@/shared/components/common/Badge.vue'

const { asignaciones, loading, enviando, apiError, getAsignaciones, enviarAsignaciones } = useReportes()
const { getUsuarios } = useSolicitudes()

const usuarios = ref([])
const consultado = ref(false)
const filtros = ref({ userId: '', desde: hoyColombia(), hasta: hoyColombia() })

// Periodo con el que se hizo la última consulta (el envío usa este, no lo que haya cambiado después en los filtros)
const consulta = ref({ userId: '', desde: '', hasta: '' })

const fmt = (f) => (f ? f.split('-').reverse().join('/') : '')
const periodoTexto = computed(() => {
  const { desde, hasta } = consulta.value
  return desde === hasta ? fmt(desde) : `${fmt(desde)} al ${fmt(hasta)}`
})

const consultar = async () => {
  if (!filtros.value.userId) {
    await Swal.fire({ icon: 'info', title: 'Seleccione un usuario', confirmButtonColor: '#FFA800' })
    return
  }
  const { userId, desde, hasta } = filtros.value
  const result = await getAsignaciones({ userId, desde: desde || hoyColombia(), hasta: hasta || desde || hoyColombia() })
  if (result) {
    consulta.value = { userId, desde: result.desde, hasta: result.hasta }
    consultado.value = true
  } else {
    consultado.value = false
  }
}

// Atajo: fija hoy (hora de Colombia) como fecha inicial y final y consulta
const asignadasHoy = async () => {
  filtros.value.desde = hoyColombia()
  filtros.value.hasta = hoyColombia()
  await consultar()
}

const enviar = async () => {
  const nombre = asignaciones.value.usuario?.name ?? 'el usuario'
  const total = asignaciones.value.total

  const confirmacion = await Swal.fire({
    title: `Enviar listado a ${nombre}`,
    text: `Se enviará por correo el listado de ${total} solicitud(es) asignada(s) (${periodoTexto.value}).`,
    showCancelButton: true,
    confirmButtonText: 'Enviar',
    cancelButtonText: 'Cancelar',
    confirmButtonColor: '#FFA800',
  })
  if (!confirmacion.isConfirmed) return

  const { userId, desde, hasta } = consulta.value
  const result = await enviarAsignaciones({ userId, desde, hasta })

  if (result) {
    await Swal.fire({ icon: 'success', title: 'Listado enviado', text: `Se envió a ${nombre}.`, confirmButtonColor: '#FFA800' })
  } else {
    await Swal.fire({ icon: 'error', title: 'No se pudo enviar el listado', text: apiError.value || 'Error inesperado' })
    apiError.value = null // el error ya se mostró; no dejar la tabla reemplazada por el mensaje
  }
}

onMounted(async () => {
  usuarios.value = await getUsuarios()
})
</script>
