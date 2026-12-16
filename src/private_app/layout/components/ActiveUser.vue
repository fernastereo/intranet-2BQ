<template>
  <LoadingSpinner class="pb-4" v-if="isLoading" :size="24" :showMessage="false"/>
  <RouterLink
    v-else
    :to="{ name: 'perfil' }"
    title="Mi perfil"
    :class="[collapsed ? 'justify-center' : '', 'flex items-center gap-x-4 md:py-3 rounded-md hover:bg-gray-800']"
  >
    <span class="sr-only">Mi perfil</span>
    <img v-if="profile?.avatar" class="size-8 rounded-full bg-gray-800 object-cover" :src="profile.avatar" :alt="`${profile.name} avatar`" />
    <div v-else class="size-8 rounded-full bg-gray-400 flex justify-center items-center">
      <span class="text-gray-900">{{ getUserInitials(profile?.name) }}</span>
    </div>
    <span v-if="!collapsed" class="hidden md:block" aria-hidden="true">{{ profile?.name }}</span>
  </RouterLink>
</template>

<script setup>
  import { ref, onMounted } from 'vue'
  import { RouterLink } from 'vue-router'
  import { useAuth } from '@/shared/composables/useAuth'
  import { useProfile } from '@/shared/composables/useProfile'
  import LoadingSpinner from '@/shared/components/common/LoadingSpinner.vue'

  defineProps({
    collapsed: { type: Boolean, default: false },
  })

  const isLoading = ref(false);

  const { getUserInitials } = useAuth()
  // El perfil es compartido: si se edita el nombre o la foto en "Mi perfil", este bloque se actualiza solo
  const { profile, loadProfile } = useProfile()

  const fetchUserData = async () => {
    if (isLoading.value) return;

    // Solo muestra el spinner la primera vez (el bloque aparece dos veces en el layout: escritorio y móvil)
    isLoading.value = !profile.value;
    try {
      await loadProfile()
    } catch (err) {
      console.error('Error fetching user data:', err);
    } finally {
      isLoading.value = false
    }
  }

  onMounted(fetchUserData)
</script>
