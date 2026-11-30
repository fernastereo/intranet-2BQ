<template>
  <PageHeader title="Dashboard" :isLoading="isLoading" @refresh="fetchData()" />

  <div class="mx-4 my-4 px-4 sm:px-6 lg:px-8">
    <!-- Filtro por vigencia -->
    <div class="mb-3 flex items-center justify-end gap-3">
      <label for="vigencia" class="text-sm font-medium text-gray-600">Vigencia</label>
      <div class="grid w-40 grid-cols-1">
        <select
          id="vigencia"
          v-model="vigencia"
          @change="fetchData()"
          class="col-start-1 row-start-1 block w-full appearance-none rounded-md bg-white py-1.5 pr-8 pl-3 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 focus:outline-2 focus:-outline-offset-2 focus:outline-indigo-600 sm:text-sm/6"
        >
          <option value="">Todas</option>
          <option v-for="v in vigencias" :key="v" :value="v">{{ v }}</option>
        </select>
        <ChevronDownIcon class="pointer-events-none col-start-1 row-start-1 mr-2 size-5 self-center justify-self-end text-gray-500" aria-hidden="true" />
      </div>
    </div>

    <LoadingSpinner v-if="isLoading" class="flex pt-16 justify-center items-center" />
    <p v-else-if="loadError" class="py-16 text-center text-sm text-gray-500">
      No se pudo cargar el resumen. Intenta nuevamente con el botón de actualizar.
    </p>
    <template v-else>
      <!-- Tarjetas -->
      <div class="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <div
          v-for="card in cards"
          :key="card.label"
          class="overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-gray-200"
        >
          <div class="p-3">
            <div class="flex items-center">
              <div class="flex-shrink-0 rounded-lg p-2" :class="card.iconBg">
                <component :is="card.icon" class="h-5 w-5" :class="card.iconColor" aria-hidden="true" />
              </div>
              <div class="ml-3 min-w-0">
                <p class="text-xs font-medium text-gray-500">{{ card.label }}</p>
                <p class="text-xl font-bold text-gray-900">{{ card.value }}</p>
                <p v-if="card.hint" class="text-xs text-gray-500 truncate" :title="card.hint">{{ card.hint }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Mis solicitudes (asignadas al usuario actual) -->
      <div class="mt-4 overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-gray-200 p-4">
        <h3 class="text-sm font-semibold text-gray-900 mb-3">
          Mis solicitudes
          <span class="text-sm font-normal text-gray-500">
            ({{ misSolicitudes.length }}{{ (resumen?.mis_asignadas?.total ?? 0) > misSolicitudes.length ? ` de ${resumen.mis_asignadas.total}` : '' }})
          </span>
        </h3>
        <div v-if="misSolicitudes.length" class="overflow-x-auto">
          <table class="min-w-full divide-y divide-gray-200">
            <thead>
              <tr class="text-left text-xs font-semibold text-gray-500">
                <th class="py-2 pr-3">Solicitud</th>
                <th class="px-3 py-2">Fecha</th>
                <th class="px-3 py-2">Titular</th>
                <th class="px-3 py-2">Subcategoría</th>
                <th class="px-3 py-2">Estado</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 text-xs text-gray-700">
              <tr v-for="s in misSolicitudes" :key="s.id" class="hover:bg-gray-50">
                <td class="py-2 pr-3 whitespace-nowrap font-semibold">
                  <RouterLink :to="{ name: 'editar-ventanilla', params: { id: s.id } }" class="text-[#1A4972] hover:underline">
                    {{ String(s.numerosolicitud).padStart(4, '0') }}-{{ s.vigencia }}
                  </RouterLink>
                </td>
                <td class="px-3 py-2 whitespace-nowrap">{{ s.fecha }}</td>
                <td class="px-3 py-2 uppercase max-w-[200px] truncate" :title="s.titular">{{ s.titular || '—' }}</td>
                <td class="px-3 py-2 max-w-[260px] truncate" :title="s.subcategoria">{{ s.subcategoria || '—' }}</td>
                <td class="px-3 py-2 whitespace-nowrap">
                  <EstadoSelector :solicitud-id="s.id" :estado="s.estado" @changed="onEstadoChanged" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="text-sm text-gray-500 py-2">No tienes solicitudes asignadas.</p>
      </div>

      <!-- Estado y origen -->
      <div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <!-- Barras: por estado (todos los estados, en el orden del flujo) -->
        <div class="overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-gray-200 p-4">
          <h3 class="text-sm font-semibold text-gray-900 mb-3">Solicitudes por estado</h3>
          <div v-if="estadoBars.length" class="space-y-2">
            <div v-for="bar in estadoBars" :key="bar.id" class="flex items-center gap-3">
              <span class="w-32 text-xs text-gray-600 truncate" :title="bar.nombre">{{ bar.nombre }}</span>
              <div class="flex-1 h-4 bg-gray-100 rounded-full overflow-hidden">
                <div
                  class="h-full rounded-full transition-all duration-500"
                  :class="barColor(bar.class)"
                  :style="{ width: `${bar.pct}%` }"
                />
              </div>
              <span class="w-10 text-xs font-semibold text-gray-900 text-right">{{ bar.total }}</span>
            </div>
          </div>
          <p v-else class="text-sm text-gray-500 py-4">No hay datos para mostrar</p>
        </div>

        <!-- Circular: por origen -->
        <div class="overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-gray-200 p-4">
          <h3 class="text-sm font-semibold text-gray-900 mb-3">Solicitudes por origen</h3>
          <div class="flex flex-col sm:flex-row items-center gap-6">
            <div class="relative w-28 h-28 flex-shrink-0">
              <svg viewBox="0 0 36 36" class="w-full h-full -rotate-90">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e5e7eb" stroke-width="3" />
                <circle
                  cx="18" cy="18" r="15.9" fill="none" stroke="#3b82f6" stroke-width="3"
                  :stroke-dasharray="`${origen.pctWeb} 100`"
                  stroke-linecap="round"
                  class="transition-all duration-700"
                />
                <circle
                  cx="18" cy="18" r="15.9" fill="none" stroke="#1A4972" stroke-width="3"
                  :stroke-dasharray="`${origen.pctOficina} 100`"
                  :stroke-dashoffset="`-${origen.pctWeb}`"
                  stroke-linecap="round"
                  class="transition-all duration-700"
                />
              </svg>
            </div>
            <div class="flex-1 space-y-2">
              <div class="flex items-center gap-2">
                <span class="w-3 h-3 rounded-full bg-blue-500"></span>
                <span class="text-xs text-gray-600">Web</span>
                <span class="ml-auto text-xs font-semibold text-gray-900">{{ origen.web }} ({{ origen.pctWeb }}%)</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="w-3 h-3 rounded-full bg-[#1A4972]"></span>
                <span class="text-xs text-gray-600">Oficina</span>
                <span class="ml-auto text-xs font-semibold text-gray-900">{{ origen.oficina }} ({{ origen.pctOficina }}%)</span>
              </div>
            </div>
          </div>
          <p v-if="origen.total === 0" class="text-sm text-gray-500 mt-4">No hay datos para mostrar</p>
        </div>
      </div>

      <!-- Tendencia mensual -->
      <div class="mt-4 overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-gray-200 p-4">
        <h3 class="text-sm font-semibold text-gray-900 mb-3">
          Solicitudes recibidas por mes
          <span class="text-sm font-normal text-gray-500">
            ({{ vigencia ? `vigencia ${vigencia}` : 'últimos 12 meses' }})
          </span>
        </h3>
        <div class="flex gap-2">
          <div v-for="m in tendenciaBars" :key="m.mes" class="flex flex-1 flex-col items-center min-w-0">
            <!-- Zona de la barra: altura fija; el valor va encima de la barra y la etiqueta queda siempre debajo -->
            <div class="flex h-36 w-full flex-col items-center justify-end">
              <span class="mb-1 text-xs font-semibold text-gray-700">{{ m.total || '' }}</span>
              <div
                class="w-full rounded-t bg-[#1A4972] transition-all duration-500"
                :style="{ height: `${m.pct * 0.85}%`, minHeight: m.total ? '2px' : '0' }"
                :title="`${m.label}: ${m.total}`"
              />
            </div>
            <span class="mt-2 text-xs text-gray-500 truncate">{{ m.label }}</span>
          </div>
        </div>
      </div>

      <!-- Top categorías y subcategorías -->
      <div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div class="overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-gray-200 p-4">
          <h3 class="text-sm font-semibold text-gray-900 mb-3">Categorías más frecuentes</h3>
          <div v-if="topCategorias.length" class="space-y-2">
            <div v-for="c in topCategorias" :key="c.nombre" class="flex items-center gap-3">
              <span class="w-40 text-xs text-gray-600 truncate" :title="c.nombre">{{ c.nombre }}</span>
              <div class="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                <div class="h-full rounded-full bg-[#1A4972] transition-all duration-500" :style="{ width: `${c.pct}%` }" />
              </div>
              <span class="w-10 text-xs font-semibold text-gray-900 text-right">{{ c.total }}</span>
            </div>
          </div>
          <p v-else class="text-sm text-gray-500 py-4">No hay datos para mostrar</p>
        </div>

        <div class="overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-gray-200 p-4">
          <h3 class="text-sm font-semibold text-gray-900 mb-3">Subcategorías más frecuentes</h3>
          <div v-if="topSubcategorias.length" class="space-y-2">
            <div v-for="c in topSubcategorias" :key="c.nombre" class="flex items-center gap-3">
              <span class="w-40 text-xs text-gray-600 truncate" :title="`${c.nombre} (${c.categoria})`">{{ c.nombre }}</span>
              <div class="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                <div class="h-full rounded-full bg-[#FFA800] transition-all duration-500" :style="{ width: `${c.pct}%` }" />
              </div>
              <span class="w-10 text-xs font-semibold text-gray-900 text-right">{{ c.total }}</span>
            </div>
          </div>
          <p v-else class="text-sm text-gray-500 py-4">No hay datos para mostrar</p>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  DocumentTextIcon,
  DocumentCheckIcon,
  InboxIcon,
  ClockIcon,
  CheckBadgeIcon,
  XCircleIcon,
  UserCircleIcon,
  ArrowTrendingUpIcon,
} from '@heroicons/vue/24/outline'
import { ChevronDownIcon } from '@heroicons/vue/16/solid'
import { RouterLink } from 'vue-router'
import { useSolicitudes } from '@/shared/composables/useSolicitudes'
import EstadoSelector from '@/private_app/ventanilla/shared/components/EstadoSelector.vue'
import LoadingSpinner from '@/shared/components/common/LoadingSpinner.vue'
import PageHeader from '@/shared/components/common/PageHeader.vue'

const { getResumen } = useSolicitudes()
const isLoading = ref(false)
const loadError = ref(false)
const resumen = ref(null)
const vigencia = ref('')
const vigencias = ref([]) // se llena con la primera carga y se conserva al filtrar

const normalizar = (str) => (str ?? '').trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')

// Estados con tarjeta propia (por nombre). Todo estado que no sea de estos cuenta como "En trámite",
// así un estado intermedio nuevo se suma solo sin tocar el dashboard.
const ESTADOS_FINALES = ['recibido', 'respuesta generada', 'cerrado', 'cancelado']

// Clases estáticas (Tailwind no detecta clases armadas con interpolación) según `class` del estado en BD
const BAR_COLORS = {
  yellow: 'bg-yellow-400',
  blue: 'bg-blue-500',
  orange: 'bg-orange-400',
  green: 'bg-green-500',
  red: 'bg-red-500',
  gray: 'bg-gray-400',
}
const barColor = (cls) => BAR_COLORS[cls] ?? 'bg-[#1A4972]'

const porEstado = computed(() => resumen.value?.por_estado ?? [])

const totalDe = (nombre) =>
  porEstado.value.find((e) => normalizar(e.nombre) === nombre)?.total ?? 0

const cards = computed(() => {
  const enTramite = porEstado.value
    .filter((e) => !ESTADOS_FINALES.includes(normalizar(e.nombre)))
    .reduce((acc, e) => acc + e.total, 0)

  const mis = resumen.value?.mis_asignadas
  const misDetalle = (mis?.por_estado ?? []).map((e) => `${e.total} ${e.nombre}`).join(' · ')

  const tr = resumen.value?.tiempo_respuesta
  const promedio = tr?.promedio_dias

  return [
    { label: 'Total Solicitudes', value: resumen.value?.total ?? 0, icon: DocumentTextIcon, iconBg: 'bg-[#1A4972]/10', iconColor: 'text-[#1A4972]' },
    { label: 'Recibido', value: totalDe('recibido'), icon: InboxIcon, iconBg: 'bg-yellow-100', iconColor: 'text-yellow-600' },
    { label: 'En trámite', value: enTramite, icon: ClockIcon, iconBg: 'bg-blue-100', iconColor: 'text-blue-600' },
    { label: 'Respuesta Generada', value: totalDe('respuesta generada'), icon: DocumentCheckIcon, iconBg: 'bg-green-100', iconColor: 'text-green-600' },
    { label: 'Cerrado', value: totalDe('cerrado'), icon: CheckBadgeIcon, iconBg: 'bg-gray-100', iconColor: 'text-gray-600' },
    { label: 'Cancelado', value: totalDe('cancelado'), icon: XCircleIcon, iconBg: 'bg-red-100', iconColor: 'text-red-600' },
    { label: 'Mis asignadas', value: mis?.total ?? 0, hint: misDetalle || 'Sin solicitudes asignadas', icon: UserCircleIcon, iconBg: 'bg-indigo-100', iconColor: 'text-indigo-600' },
    {
      label: 'Tiempo de respuesta',
      value: promedio != null ? `${promedio} días` : '—',
      hint: tr?.respondidas ? `Promedio de ${tr.respondidas} respondidas` : 'Sin respuestas aún',
      icon: ArrowTrendingUpIcon, iconBg: 'bg-orange-100', iconColor: 'text-orange-600',
    },
  ]
})

// Todas las barras comparten escala (la del estado con más solicitudes)
const estadoBars = computed(() => {
  const max = Math.max(...porEstado.value.map((e) => e.total), 1)
  return porEstado.value.map((e) => ({ ...e, pct: (e.total / max) * 100 }))
})

const tendenciaBars = computed(() => {
  const meses = resumen.value?.tendencia ?? []
  const max = Math.max(...meses.map((m) => m.total), 1)
  return meses.map((m) => {
    const [y, mm] = m.mes.split('-').map(Number)
    const fecha = new Date(y, mm - 1, 1)
    // Con una vigencia elegida basta el mes; sin ella se agrega el año para distinguir
    // Se arma a mano ("Dic 25"): el formato de Intl da "dic de 25" y el "de" se rompe al capitalizar
    const mes = fecha.toLocaleDateString('es-CO', { month: 'short' }).replace('.', '')
    const mesCap = mes.charAt(0).toUpperCase() + mes.slice(1)
    const label = vigencia.value ? mesCap : `${mesCap} ${String(y).slice(2)}`
    return { ...m, label, pct: (m.total / max) * 100 }
  })
})

const conPorcentaje = (lista = []) => {
  const max = Math.max(...lista.map((c) => c.total), 1)
  return lista.map((c) => ({ ...c, pct: (c.total / max) * 100 }))
}
const topCategorias = computed(() => conPorcentaje(resumen.value?.top_categorias))
const topSubcategorias = computed(() => conPorcentaje(resumen.value?.top_subcategorias))

const origen = computed(() => {
  const web = resumen.value?.por_origen?.web ?? 0
  const oficina = resumen.value?.por_origen?.oficina ?? 0
  const total = web + oficina
  return {
    web,
    oficina,
    total,
    pctWeb: total ? Math.round((web / total) * 100) : 0,
    pctOficina: total ? Math.round((oficina / total) * 100) : 0,
  }
})

const misSolicitudes = computed(() => resumen.value?.mis_asignadas?.solicitudes ?? [])

const fetchData = async ({ silent = false } = {}) => {
  if (!silent) isLoading.value = true
  loadError.value = false
  try {
    resumen.value = await getResumen(vigencia.value)
    loadError.value = !resumen.value
    if (resumen.value?.vigencias?.length) vigencias.value = resumen.value.vigencias
  } finally {
    isLoading.value = false
  }
}

// Tras cambiar un estado desde la lista se recargan los conteos sin mostrar el spinner (la fila ya se actualiza sola)
const onEstadoChanged = () => fetchData({ silent: true })

onMounted(() => fetchData())
</script>
