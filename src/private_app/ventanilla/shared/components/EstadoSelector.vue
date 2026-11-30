<template>
  <div class="relative inline-block" :class="{ 'opacity-60': saving }">
    <Badge :color="estado?.class ?? 'gray'">
      {{ estado?.nombre ?? 'Sin estado' }}
      <ChevronDownIcon class="size-3 -mr-0.5 opacity-70" aria-hidden="true" />
    </Badge>

    <!-- Select nativo superpuesto e invisible: abre la lista del navegador sin recortarse en tablas con scroll -->
    <select
      :value="estado?.id"
      :disabled="saving || !estados.length"
      aria-label="Cambiar estado"
      class="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-wait"
      @focus="cargarEstados"
      @mousedown="cargarEstados"
      @change="onChange"
    >
      <option v-for="e in estados" :key="e.id" :value="e.id">{{ e.nombre }}</option>
    </select>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Swal from 'sweetalert2'
import { ChevronDownIcon } from '@heroicons/vue/16/solid'
import Badge from '@/shared/components/common/Badge.vue'
import { useSolicitudes } from '@/shared/composables/useSolicitudes'

const props = defineProps({
  solicitudId: { type: [Number, String], required: true },
  estado: { type: Object, default: null }, // { id, nombre, class }
})

// changed: { estado, historial } devueltos por el API tras el cambio
const emit = defineEmits(['changed'])

const { getEstados, cambiarEstado, apiError } = useSolicitudes()

const estados = ref([])
const saving = ref(false)

const cargarEstados = async () => {
  if (!estados.value.length) estados.value = await getEstados()
}

onMounted(cargarEstados)

const onChange = async (event) => {
  const select = event.target
  const nuevo = estados.value.find((e) => e.id === Number(select.value))

  // Siempre se revierte el select visual al estado actual: el valor real cambia solo si el API confirma
  const revertir = () => { select.value = props.estado?.id }

  if (!nuevo || nuevo.id === props.estado?.id) return revertir()

  saving.value = true
  try {
    const result = await cambiarEstado(props.solicitudId, nuevo.id)
    if (!result) {
      revertir()
      await Swal.fire({ icon: 'error', title: 'No se pudo cambiar el estado', text: apiError.value || 'Error inesperado' })
      return
    }
    emit('changed', result)
  } finally {
    saving.value = false
  }
}
</script>
