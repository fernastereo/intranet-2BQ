<template>
  <ul role="list" class="-mx-2 space-y-1">
    <li v-for="item in navigation" :key="item.name">
      <RouterLink :to="item.href" :title="collapsed ? item.name : undefined" :class="[isActive(item.href) ? 'bg-gray-800 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white', collapsed ? 'justify-center' : '', 'group flex gap-x-3 rounded-md p-2 text-sm/6 font-semibold']">
        <component :is="item.icon" class="size-6 shrink-0" aria-hidden="true" />
        <span v-if="!collapsed">{{ item.name }}</span>
        <span v-else class="sr-only">{{ item.name }}</span>
      </RouterLink>
    </li>
    <li>
      <button @click="$emit('logout')" :title="collapsed ? 'Cerrar Sesión' : undefined" :class="[collapsed ? 'justify-center w-full' : '', 'text-gray-400 hover:bg-gray-800 hover:text-white group flex gap-x-3 rounded-md p-2 text-sm/6 font-semibold cursor-pointer']">
        <ArrowRightStartOnRectangleIcon class="size-6 shrink-0"/>
        <span v-if="!collapsed">Cerrar Sesión</span>
        <span v-else class="sr-only">Cerrar Sesión</span>
      </button>
    </li>
  </ul>
</template>

<script setup>
  import { computed } from 'vue'
  import { ChartPieIcon, DocumentDuplicateIcon, FolderIcon, HomeIcon, ArrowRightStartOnRectangleIcon } from '@heroicons/vue/24/outline'
  import { RouterLink, useRoute } from 'vue-router'
  
  // Definir el emit
  const emit = defineEmits(['logout'])

  // Modo colapsado (solo iconos): lo usa el menú de escritorio
  defineProps({
    collapsed: { type: Boolean, default: false },
  })
  
  const route = useRoute()
  
  const navigation = [
    { name: 'Dashboard', href: { name: 'home' }, icon: HomeIcon },
    { name: 'Turnos', href: { name: 'turnos' }, icon: FolderIcon },
    { name: 'Ventanilla', href: { name: 'ventanilla' }, icon: DocumentDuplicateIcon },
    { name: 'Reportes', href: { name: 'reportes' }, icon: ChartPieIcon },
  ]

  const isActive = (href) => {
    return computed (() => route.name === href.name).value
  }
</script>