<template>
  <span v-if="!usuarios.length" class="text-sm text-gray-400">—</span>
  <div v-else class="flex items-center justify-center -space-x-1.5" :title="nombres">
    <template v-for="u in visibles" :key="u.id">
      <img
        v-if="u.avatar"
        :src="u.avatar"
        :alt="u.name"
        :title="u.name"
        class="size-6 rounded-full object-cover ring-2 ring-white"
      />
      <span
        v-else
        :title="u.name"
        class="flex size-6 items-center justify-center rounded-full text-[9px] font-semibold text-white ring-2 ring-white"
        :style="{ backgroundColor: color(u.id) }"
      >
        {{ iniciales(u.name) }}
      </span>
    </template>
    <span
      v-if="resto > 0"
      :title="restoNombres"
      class="flex size-6 items-center justify-center rounded-full bg-gray-200 text-[9px] font-semibold text-gray-700 ring-2 ring-white"
    >
      +{{ resto }}
    </span>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  usuarios: { type: Array, default: () => [] }, // [{ id, name, avatar }]
  max: { type: Number, default: 3 },
})

const PALETA = ['#1A4972', '#0F766E', '#7C3AED', '#B45309', '#BE123C', '#475569']

const visibles = computed(() => props.usuarios.slice(0, props.max))
const resto = computed(() => Math.max(0, props.usuarios.length - props.max))
const nombres = computed(() => props.usuarios.map((u) => u.name).join(', '))
const restoNombres = computed(() => props.usuarios.slice(props.max).map((u) => u.name).join(', '))

const color = (id) => PALETA[Number(id) % PALETA.length]
const iniciales = (name) =>
  (name || '?').trim().split(/\s+/).slice(0, 2).map((p) => p.charAt(0).toUpperCase()).join('')
</script>
