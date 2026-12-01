<template>
  <PageHeader :isLoading="isLoading" @refresh="fetchData" />

  <div class="mx-4 my-4 px-4 sm:px-6 lg:px-8">
    <!-- Header -->
    <div class="sm:flex sm:items-center sm:justify-end">
      <div class="mt-4 sm:mt-0 md:flex md:items-center md:gap-6">
        <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center md:mb-0">
          <SwitchGroup as="div" class="flex shrink-0 items-center gap-2">
            <Switch
              :model-value="soloMias"
              @update:model-value="onToggleMias"
              :class="soloMias ? 'bg-[#1A4972]' : 'bg-gray-300'"
              class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-2 focus:outline-offset-2 focus:outline-indigo-600"
            >
              <span
                aria-hidden="true"
                :class="soloMias ? 'translate-x-4' : 'translate-x-0.5'"
                class="inline-block size-4 rounded-full bg-white shadow transition-transform duration-200"
              />
            </Switch>
            <SwitchLabel class="cursor-pointer text-sm text-gray-700 select-none">Solo mis asignadas</SwitchLabel>
          </SwitchGroup>
          <div class="grid w-full grid-cols-1 sm:w-44 sm:shrink-0">
            <select
              v-model="origenFiltro"
              @change="fetchData(1)"
              aria-label="Filtrar por origen"
              class="col-start-1 row-start-1 block w-full appearance-none rounded-md bg-white py-1.5 pr-8 pl-3 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 focus:outline-2 focus:-outline-offset-2 focus:outline-indigo-600 sm:text-sm/6"
            >
              <option value="">Todos los orígenes</option>
              <option value="web">Web</option>
              <option value="oficina">Oficina</option>
            </select>
            <ChevronDownIcon class="pointer-events-none col-start-1 row-start-1 mr-2 size-5 self-center justify-self-end text-gray-500" aria-hidden="true" />
          </div>
          <div class="w-full sm:w-64">
            <SearchInput
              @input="handleLocalSearch"
              @search="handleApiSearch"
              placeholder="Buscar solicitud..."
            />
          </div>
        </div>
        <button
          type="button"
          @click="router.push({ name: 'nuevo-ventanilla' })"
          class="inline-flex items-center justify-center gap-2 rounded-lg bg-[#FFA800] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#E69500] transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <PlusIcon class="-ml-0.5 size-5" aria-hidden="true" />
          Nueva Solicitud
        </button>
      </div>
    </div>

    <!-- Tabla -->
    <div class="mt-8 flow-root">
      <div class="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
        <div class="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
          <LoadingSpinner v-if="isLoading" class="flex pt-32 justify-center items-center" />
          <template v-else>
            <SolicitudesTable :solicitudes="filteredSolicitudes" />
            <Pagination :pagination="solicitudes.pagination" @page-change="changePage" />
          </template>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Switch, SwitchGroup, SwitchLabel } from '@headlessui/vue'
import { PlusIcon, ChevronDownIcon } from '@heroicons/vue/20/solid'
import { useSolicitudes } from '@/shared/composables/useSolicitudes'
import SolicitudesTable from '@/private_app/ventanilla/components/SolicitudesTable.vue'
import Pagination from '@/shared/components/common/Pagination.vue'
import LoadingSpinner from '@/shared/components/common/LoadingSpinner.vue'
import SearchInput from '@/shared/components/common/SearchInput.vue'
import PageHeader from '@/shared/components/common/PageHeader.vue'

const router = useRouter()
const route = useRoute()
const { getSolicitudes, solicitudes } = useSolicitudes()

const isLoading = ref(false)
const searchTerm = ref('')
const currentPage = ref(1)
const PAGE_SIZE = 10

const apiSearchTerm = ref('')
const origenFiltro = ref('')
// "Solo mis asignadas": se puede activar desde el dashboard con ?asignado=me y se conserva en la URL
const soloMias = ref(route.query.asignado === 'me')

const filteredSolicitudes = computed(() => {
  const items = solicitudes.value.solicitudes ?? []
  if (!searchTerm.value || apiSearchTerm.value === searchTerm.value) return items

  const term = searchTerm.value.toLowerCase()
  return items.filter(s =>
    s.numerosolicitud?.toString().includes(term) ||
    s.subcategoria?.nombre?.toLowerCase().includes(term) ||
    s.responsables?.some(r => r.nombre?.toLowerCase().includes(term)) ||
    s.email?.toLowerCase().includes(term) ||
    s.telefono?.includes(term)
  )
})

const fetchData = async (page = 1) => {
  isLoading.value = true
  try {
    await getSolicitudes(page, PAGE_SIZE, apiSearchTerm.value, origenFiltro.value, soloMias.value ? 'me' : '')
    currentPage.value = page
  } finally {
    isLoading.value = false
  }
}

const onToggleMias = (valor) => {
  soloMias.value = valor
  router.replace({ query: soloMias.value ? { ...route.query, asignado: 'me' } : { ...route.query, asignado: undefined } })
  fetchData(1)
}

const handleLocalSearch = (value) => {
  searchTerm.value = value
  if (!value) {
    apiSearchTerm.value = ''
    fetchData(1)
  }
}

const handleApiSearch = (value) => {
  searchTerm.value = value
  apiSearchTerm.value = value
  fetchData(1)
}

const changePage = (page) => {
  fetchData(page)
}

onMounted(() => fetchData())
</script>
