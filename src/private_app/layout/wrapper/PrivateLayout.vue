<template>
  <!--
    This example requires updating your template:

    ```
    <html class="h-full bg-white">
    <body class="h-full">
    ```
  -->
  <div>
    <TransitionRoot as="template" :show="sidebarOpen">
      <Dialog class="relative z-50 lg:hidden" @close="sidebarOpen = false">
        <TransitionChild as="template" enter="transition-opacity ease-linear duration-300" enter-from="opacity-0" enter-to="opacity-100" leave="transition-opacity ease-linear duration-300" leave-from="opacity-100" leave-to="opacity-0">
          <div class="fixed inset-0 bg-gray-900/80" />
        </TransitionChild>

        <div class="fixed inset-0 flex">
          <TransitionChild as="template" enter="transition ease-in-out duration-300 transform" enter-from="-translate-x-full" enter-to="translate-x-0" leave="transition ease-in-out duration-300 transform" leave-from="translate-x-0" leave-to="-translate-x-full">
            <DialogPanel class="relative mr-16 flex w-full max-w-xs flex-1">
              <TransitionChild as="template" enter="ease-in-out duration-300" enter-from="opacity-0" enter-to="opacity-100" leave="ease-in-out duration-300" leave-from="opacity-100" leave-to="opacity-0">
                <div class="absolute top-0 left-full flex w-16 justify-center pt-5">
                  <button type="button" class="-m-2.5 p-2.5" @click="sidebarOpen = false">
                    <span class="sr-only">Close sidebar</span>
                    <XMarkIcon class="size-6 text-white" aria-hidden="true" />
                  </button>
                </div>
              </TransitionChild>
              <!-- Sidebar component, swap this element with another sidebar if you like -->
              <div class="flex grow flex-col gap-y-5 overflow-y-auto bg-gray-900 px-6 pb-2 ring-1 ring-white/10">
                <div class="flex h-16 shrink-0 items-center">
                  <img class="h-8 w-auto" src="@/assets/logo-removebg.png" alt="Curaduria 2 Barranquilla" />
                </div>
                <nav class="flex flex-1 flex-col">
                  <ul role="list" class="flex flex-1 flex-col gap-y-7">
                    <li>
                      <MenuItems @logout="handleLogout"/>
                    </li>
                  </ul>
                </nav>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </Dialog>
    </TransitionRoot>

    <!-- Static sidebar for desktop -->
    <div :class="[collapsed ? 'lg:w-20' : 'lg:w-72', 'hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:flex-col transition-[width] duration-200']">
      <!-- Sidebar component, swap this element with another sidebar if you like -->
      <div :class="[collapsed ? 'px-3' : 'px-6', 'flex grow flex-col gap-y-5 overflow-y-auto overflow-x-hidden bg-gray-900']">
        <div class="flex h-16 shrink-0 items-center justify-center">
          <img :class="[collapsed ? 'h-10' : 'h-14', 'w-auto object-contain']" src="@/assets/logo-removebg.png" alt="Curaduria 2 Barranquilla" />
        </div>
        <!-- Botón para contraer/expandir el menú (solo icono) -->
        <div :class="[collapsed ? 'justify-center' : 'justify-between items-center', 'flex shrink-0']">
          <span :class="[collapsed ? 'hidden' : 'text-sm text-white font-bold']">Ventanilla Unica</span>
          <button
            type="button"
            class="rounded-md p-1.5 text-gray-400 hover:bg-gray-800 hover:text-white cursor-pointer"
            :title="collapsed ? 'Expandir menú' : 'Contraer menú'"
            @click="toggleCollapsed"
          >
            <span class="sr-only">{{ collapsed ? 'Expandir menú' : 'Contraer menú' }}</span>
            <ChevronDoubleRightIcon v-if="collapsed" class="size-5" aria-hidden="true" />
            <ChevronDoubleLeftIcon v-else class="size-5" aria-hidden="true" />
          </button>
        </div>
        <nav class="flex flex-1 flex-col">
          <ul role="list" class="flex flex-1 flex-col gap-y-7">
            <li>
              <MenuItems :collapsed="collapsed" @logout="handleLogout"/>
            </li>
            <li :class="[collapsed ? '-mx-3' : '-mx-6', 'mt-auto']">
              <RouterLink to="/profile" :class="[collapsed ? 'justify-center px-0' : 'px-6', 'flex items-center gap-x-4 py-3 text-sm/6 font-semibold text-white hover:bg-gray-800']">
                <ActiveUser :collapsed="collapsed"/>
              </RouterLink>
            </li>
          </ul>
        </nav>
      </div>
    </div>

    <div class="sticky top-0 z-40 flex items-center gap-x-6 bg-gray-900 px-4 py-4 shadow-xs sm:px-6 lg:hidden">
      <button type="button" class="-m-2.5 p-2.5 text-gray-400 lg:hidden" @click="sidebarOpen = true">
        <span class="sr-only">Open sidebar</span>
        <Bars3Icon class="size-6" aria-hidden="true" />
      </button>
      <div class="flex-1 text-sm/6 font-semibold text-white">Dashboard</div>
      <RouterLink to="/profile">
        <ActiveUser/>
      </RouterLink>
    </div>

    <main :class="[collapsed ? 'lg:pl-20' : 'lg:pl-72', 'pb-5 transition-[padding] duration-200']">
      <div>
        <!-- Contenido de las rutas -->
        <RouterView />
      </div>
    </main>
  </div>
</template>

<script setup>
  import { ref } from 'vue'
  import { Dialog, DialogPanel, TransitionChild, TransitionRoot } from '@headlessui/vue'
  import { Bars3Icon, XMarkIcon, ChevronDoubleLeftIcon, ChevronDoubleRightIcon } from '@heroicons/vue/24/outline'
  import { RouterLink, RouterView, useRouter } from 'vue-router'
  import { useAuth } from '@/shared/composables/useAuth'
  import { useSessionTimeout } from '@/shared/composables/useSessionTimeout'
  import ActiveUser from '@/private_app/layout/components/ActiveUser.vue'
  import MenuItems from '@/private_app/layout/components/MenuItems.vue'

  const { logout } = useAuth()
  const router = useRouter()

  const sidebarOpen = ref(false)

  // Menú de escritorio contraído (solo iconos). Se recuerda entre sesiones en el navegador.
  const COLLAPSED_KEY = 'sidebar_collapsed'
  const collapsed = ref(localStorage.getItem(COLLAPSED_KEY) === '1')
  const toggleCollapsed = () => {
    collapsed.value = !collapsed.value
    localStorage.setItem(COLLAPSED_KEY, collapsed.value ? '1' : '0')
  }

  const handleLogout = async () => {
    const success = await logout()
    if (success) {
      router.push({ name: 'login' })
    }
  }

  useSessionTimeout({
    onTimeout: async () => {
      await logout()
      router.push({ name: 'login' })
    }
  })
</script>