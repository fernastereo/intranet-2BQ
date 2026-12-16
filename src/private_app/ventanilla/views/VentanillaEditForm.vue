<template>
  <PageHeader :isLoading="loading" />

  <!-- Error de carga -->
  <div v-if="loadError" class="px-4 sm:px-6 lg:px-8 py-16 text-center">
    <div class="bg-white rounded-lg shadow-sm p-6 max-w-md mx-auto py-12">
      <div class="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
        <svg class="w-8 h-8 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="15" y1="9" x2="9" y2="15" />
          <line x1="9" y1="9" x2="15" y2="15" />
        </svg>
      </div>
      <h2 class="text-lg font-bold text-gray-900 mb-2">Error al cargar</h2>
      <p class="text-sm text-gray-600 mb-6">No se pudo cargar la solicitud.</p>
      <router-link :to="{ name: 'ventanilla' }" class="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1A4972] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#143a5c] transition-colors duration-200">
        Volver a Ventanilla
      </router-link>
    </div>
  </div>

  <!-- Spinner de carga inicial -->
  <div v-else-if="loadingData" class="px-4 sm:px-6 lg:px-8 py-16 text-center">
    <div class="w-12 h-12 rounded-full border-4 border-blue-200 border-t-[#1A4972] animate-spin mx-auto mb-4"></div>
    <p class="text-gray-600">Cargando datos de la solicitud...</p>
  </div>

  <!-- Formulario de edición -->
  <div v-else class="px-4 sm:px-6 lg:px-8 py-8">
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">

      <!-- Columna principal: formulario -->
      <div class="lg:col-span-2">
        <form @submit.prevent="onSubmit" novalidate>
          <div class="max-w-6xl bg-white rounded-lg shadow-sm p-6">

            <!-- Navegación pills -->
            <div class="flex flex-wrap items-center gap-2 -mx-6 -mt-6 px-6 py-4 bg-gray-50 border-b border-gray-200 rounded-t-lg mb-6">
              <button
                v-for="(tab, index) in tabs"
                :key="tab.id"
                type="button"
                @click="activeTab = tab.id"
                class="flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A4972] focus-visible:ring-offset-2"
                :class="[
                  activeTab === tab.id
                    ? 'bg-[#1A4972] text-white shadow-md shadow-[#1A4972]/25'
                    : tabHasErrors(tab.id)
                      ? 'bg-red-100 text-red-700 hover:bg-red-200'
                      : 'bg-white text-gray-500 hover:bg-gray-100 shadow-sm'
                ]"
              >
                <span
                  class="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold transition-colors"
                  :class="[
                    activeTab === tab.id
                      ? 'bg-white/20 text-white'
                      : tabHasErrors(tab.id)
                        ? 'bg-red-200 text-red-700'
                        : 'bg-gray-100 text-gray-500'
                  ]"
                >
                  <svg
                    v-if="tabHasErrors(tab.id) && activeTab !== tab.id"
                    class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                    stroke-linecap="round" stroke-linejoin="round"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <span v-else>{{ index + 1 }}</span>
                </span>
                {{ tab.label }}
              </button>
            </div>

            <!-- Tab: Solicitante -->
            <div v-show="activeTab === 'solicitante'" class="animate-fadeIn">
              <DatosSolicitante
                v-model:form="form"
                :errors="errors"
                :tiposResponsable="tiposResponsable"
              />
            </div>

            <!-- Tab: Solicitud -->
            <div v-show="activeTab === 'solicitud'" class="animate-fadeIn">
              <DatosSolicitud
                v-model:form="form"
                :errors="errors"
                origen="oficina"
                @update:requiereExpediente="requiereExpediente = $event"
                @update:requiereRespuesta="requiereRespuesta = $event"
              />
            </div>

            <!-- Tab: Adjuntos -->
            <div v-show="activeTab === 'adjuntos'" class="animate-fadeIn">
              <DatosAdjuntos
                v-model:form="form"
                :adjuntos="solicitudData?.adjuntos ?? []"
                @delete-adjunto="handleEliminarAdjunto"
              />
            </div>

            <!-- Tab Comentarios (placeholder) -->
            <div v-show="activeTab === 'comentarios'" class="animate-fadeIn">
              <ComentariosSection :solicitudId="id" v-model="form.comentarios" />
            </div>

            <!-- Tab: Respuesta -->
            <div v-show="activeTab === 'respuesta'" class="animate-fadeIn">
              <RespuestaSection
                ref="respuestaSectionRef"
                :solicitudId="id"
                v-model:respuesta="solicitudData.respuesta"
                v-model:radicado-salida="solicitudData.radicado_salida"
                @estado-changed="handleEstadoChanged"
              />

              <!-- Traslados a terceros: solo cuando la solicitud ya tiene su respuesta registrada -->
              <TrasladosSection
                v-if="solicitudData.respuesta"
                class="mt-10 pt-8 border-t border-gray-200"
                :solicitudId="id"
                v-model:traslados="solicitudData.traslados"
                @traslado-enviado="handleTrasladoEnviado"
              />
            </div>

          </div>

          <div class="flex items-center justify-between gap-4 mt-6">
            <Sticker title="Comprobante" :data="stickerData" />
            <div class="flex items-center justify-end gap-4">
              <router-link
                :to="{ name: 'ventanilla' }"
                class="inline-flex items-center justify-center gap-2 rounded-lg bg-white border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-900 shadow-sm hover:bg-gray-50 transition-colors duration-200"
              >
                Regresar
              </router-link>
              <button
                type="submit"
                class="inline-flex items-center justify-center gap-2 rounded-lg bg-[#FFA800] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#E69500] transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                :disabled="isSaving"
              >
                <svg v-if="isSaving" class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
                  <path d="M12 2a10 10 0 0 1 10 10" stroke-opacity="1" />
                </svg>
                <svg v-else class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v14a2 2 0 0 1-2 2z" />
                  <polyline points="17 21 17 13 7 13 7 21" />
                  <polyline points="7 3 7 8 15 8" />
                </svg>
                {{ isSaving ? 'Guardando...' : 'Guardar Cambios' }}
              </button>
            </div>
          </div>
        </form>
      </div>

      <!-- Sidebar -->
      <div v-if="solicitudData" class="max-w-[20rem] flex flex-col gap-6 pb-8">
        <!-- Información general -->
        <div class="bg-white rounded-lg shadow-sm p-6">
          <h3 class="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">Información General</h3>
          <div class="flex flex-col gap-4">
            <div class="flex flex-row gap-16">
              <div>
                <p class="text-xs text-gray-500 mb-1">No. de Solicitud</p>
                <p class="text-sm font-bold font-mono text-[#1A4972]">
                  {{ settings?.prefijo_ventanilla }}-{{ solicitudData.vigencia }}-{{ solicitudData.numerosolicitud?.toString().padStart(4, '0') }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500 mb-1">Vigencia</p>
                <p class="text-sm text-gray-900">{{ solicitudData.vigencia }}</p>
              </div>
            </div>
            <div>
              <p class="text-xs text-gray-500 mb-1">Estado</p>
              <EstadoSelector
                :solicitud-id="id"
                :estado="solicitudData.estado"
                @changed="handleEstadoChanged"
              />
            </div>
            <div>
              <p class="text-xs text-gray-500 mb-1">Fecha de Creación</p>
              <p class="text-sm text-gray-900">{{ formatDateTime(solicitudData.fecha + ' ' + solicitudData.hora) }}</p>
            </div>
            <div>
              <p class="text-xs text-gray-500 mb-1">
                {{ solicitudData.origen === 'web' ? 'Origen' : 'Recibido por' }}
              </p>
              <p class="text-sm text-gray-900 capitalize">
                {{ solicitudData.origen === 'web' ? 'Web' : solicitudData.usuario_receptor?.nombre }}
              </p>
            </div>
            <div v-if="solicitudData.radicado_salida">
              <p class="text-xs text-gray-500 mb-1">Radicado de salida</p>
              <p class="text-sm font-bold font-mono text-[#1A4972]">{{ solicitudData.radicado_salida }}</p>
            </div>
            <div class="flex flex-row gap-16">
              <div>
                <p class="text-xs text-gray-500 mb-1">
                  Comentarios
                </p>
                <p class="text-sm text-gray-900 capitalize">
                  {{ solicitudData.comentarios?.length || "No" }}
                </p>
              </div>
              <div>
                <p class="text-xs text-gray-500 mb-1">
                  Respuesta
                </p>
                <p class="text-sm text-gray-900 capitalize">
                  {{ solicitudData.respuesta ? 'Si' : 'No' }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <AsignacionesSection
          :solicitud-id="id"
          v-model:asignados="solicitudData.asignados"
          :bloqueo="bloqueoAsignacion"
          @estado-cambiado="handleEstadoChanged"
        />

        <!-- Línea de tiempo -->
        <div v-if="solicitudData.historial_estados?.length" class="bg-white rounded-lg shadow-sm p-6">
          <h3 class="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">Línea de Tiempo</h3>
          <div class="flex flex-col gap-0">
            <TimelineItem
              v-for="historial in solicitudData.historial_estados"
              :key="historial.id"
              :label="historial.traslado_id ? 'Traslado a tercero' : historial.estado_nombre"
              :date="formatDateOnly(historial.fecha)"
              :detail="historial.traslado_id ? historial.observaciones : ''"
              :active="!historial.traslado_id && historial.estado_id === solicitudData.estado?.id"
              :isLast="historial.id === solicitudData.historial_estados[solicitudData.historial_estados.length - 1].id"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { ref, computed, onMounted } from 'vue'
  import Swal from 'sweetalert2'
  import PageHeader from '@/shared/components/common/PageHeader.vue'
  import TimelineItem from '@/shared/components/common/TimelineItem.vue'
  import DatosSolicitante from '@/shared/components/solicitud/DatosSolicitante.vue'
  import DatosSolicitud from '@/shared/components/solicitud/DatosSolicitud.vue'
  import DatosAdjuntos from '@/shared/components/solicitud/DatosAdjuntos.vue'
  import ComentariosSection from '@/private_app/ventanilla/shared/components/ComentariosSection.vue'
  import AsignacionesSection from '@/private_app/ventanilla/shared/components/AsignacionesSection.vue'
  import RespuestaSection from '@/private_app/ventanilla/shared/components/RespuestaSection.vue'
  import TrasladosSection from '@/private_app/ventanilla/shared/components/TrasladosSection.vue'
  import { hoyColombia } from '@/shared/utils/fechas'
  import EstadoSelector from '@/private_app/ventanilla/shared/components/EstadoSelector.vue'
  import Sticker from '@/shared/components/solicitud/Sticker.vue'
  import { useSolicitudEditForm } from '@/shared/composables/useSolicitudEditForm'
  import { useAppSettings } from '@/shared/composables/useAppSettings'
  import { PrinterIcon } from '@heroicons/vue/20/solid'

  const props = defineProps({
    id: { type: String, required: true }
  })

  const { settings, fetchSettings } = useAppSettings()

  onMounted(() => {
    fetchSettings()
  })

  const tabs = [
    { id: 'solicitante', label: 'Solicitante' },
    { id: 'solicitud',   label: 'Solicitud' },
    { id: 'adjuntos',    label: 'Adjuntos' },
    { id: 'comentarios', label: 'Comentarios' },
    { id: 'respuesta',   label: 'Respuesta' },
  ]

  const activeTab = ref('solicitante')
  const respuestaSectionRef = ref(null)

  const tabFields = {
    solicitante: ['nombre', 'identificacion', 'email', 'telefono', 'direccion', 'tipoResponsable', 'identificacionRepresentante', 'nombreRepresentante'],
    solicitud:   ['categoria', 'subcategoria', 'expediente', 'descripcion'],
    adjuntos:    [],
    comentarios: [],
    respuesta:   [],
  }

  const {
    form,
    errors,
    requiereExpediente,
    loadingData,
    loadError,
    loading,
    tiposResponsable,
    solicitudData,
    handleUpdate,
  } = useSolicitudEditForm(props.id)

  const stickerData = computed(() => {
    const s = solicitudData.value
    const cfg = settings.value
    if (!s || !cfg) return null

    const titular = s.responsables?.find((r) => r.tiporesponsable_id === 1) ?? s.responsables?.[0]
    const encargadoProvisional = cfg.encargado === 1 ? '(E)' : cfg.provisional === 1 ? '(P)' : ''

    let fecha = ''
    let hora = ''
    // Se usa fecha + hora (que el backend guarda en hora de Colombia) y no created_at,
    // porque created_at lo genera MySQL en UTC y se mostraría desfasado en el comprobante.
    if (s.fecha && s.hora) {
      const d = new Date(`${s.fecha.slice(0, 10)}T${s.hora}`) // sin zona horaria: se interpreta tal cual
      fecha = d.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' })
      hora = d.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', hour12: true })
    } else {
      fecha = s.fecha ?? ''
      hora = s.hora ?? ''
    }

    const usuarioReceptor =
      typeof s.usuario_receptor === 'string' ? s.usuario_receptor : (s.usuario_receptor?.nombre ?? '')

    return {
      numerosolicitud: s.numerosolicitud,
      vigencia: s.vigencia,
      fecha,
      hora,
      solicitante_nombre: titular?.nombre ?? '',
      solicitante_identificacion: titular?.documento ?? '',
      solicitante_email: s.email ?? '',
      folios: s.folios ?? '',
      anexos: s.anexos ?? '',
      origen: s.origen ?? '',
      usuario_receptor: usuarioReceptor,
      qr_image: s.qr_image ?? '',
      configuracion: {
        representante: cfg.representante || '',
        nombreCuraduria: `${cfg.nombre ?? ''} ${encargadoProvisional}`.trim(),
        prefijoVentanilla: cfg.prefijo_ventanilla || '',
        logoUrl: `${import.meta.env.BASE_URL}${cfg.logo}`,
      },
    }
  })

  const isSaving = computed(() => {
    if (activeTab.value === 'respuesta') {
      return respuestaSectionRef.value?.loading ?? false
    }
    return loading.value
  })

  // Subcategorías que no requieren respuesta: solo se pueden asignar con el expediente diligenciado Y guardado.
  // Se valida contra lo que hay en pantalla (el backend valida además contra lo guardado en la BD).
  const requiereRespuesta = ref(true)
  const bloqueoAsignacion = computed(() => {
    if (requiereRespuesta.value) return null

    const enPantalla = (form.value.expediente ?? '').trim()
    const guardado = (solicitudData.value?.expediente ?? '').trim()

    if (!enPantalla) {
      return 'Esta solicitud no requiere respuesta y se incorpora a un expediente. Diligencie el número de expediente (pestaña Solicitud) y guarde antes de asignarla.'
    }
    if (enPantalla !== guardado) {
      return 'El número de expediente digitado aún no está guardado. Guarde la solicitud antes de asignarla.'
    }
    return null
  })

  const tabHasErrors = (tabId) =>
    tabFields[tabId]?.some(field => !!errors.value[field]) ?? false

  // El API devuelve el nuevo estado y la fila de historial; el historial viene del más reciente al más antiguo
  function handleEstadoChanged({ estado, historial }) {
    solicitudData.value = {
      ...solicitudData.value,
      estado,
      historial_estados: [historial, ...(solicitudData.value?.historial_estados ?? [])],
    }
  }

  // Al enviar un traslado el backend deja una línea en el historial (sin cambiar el estado). Se refleja
  // aquí sin recargar; el id sintético evita choques con los ids reales del historial.
  function handleTrasladoEnviado(traslado) {
    solicitudData.value = {
      ...solicitudData.value,
      historial_estados: [{
        id: `traslado-${traslado.id}`,
        fecha: hoyColombia(),
        estado_id: solicitudData.value?.estado?.id,
        estado_nombre: solicitudData.value?.estado?.nombre,
        observaciones: `Traslado enviado a ${traslado.destinatario_nombre} (radicado ${traslado.radicado_salida})`,
        traslado_id: traslado.id,
      }, ...(solicitudData.value?.historial_estados ?? [])],
    }
  }

  function handleEliminarAdjunto(adjunto) {
    solicitudData.value = {
      ...solicitudData.value,
      adjuntos: (solicitudData.value?.adjuntos ?? []).filter((a) => a.id !== adjunto.id),
    }
    form.value.adjuntosEliminados.push(adjunto.id)
  }

  function formatDateTime(dateTimeStr) {
    if (!dateTimeStr) return '-'
    return new Date(dateTimeStr).toLocaleString('es-CO', {
      year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    })
  }

  function formatDateOnly(dateTimeStr) {
    if (!dateTimeStr) return ''
    return new Date(dateTimeStr).toISOString().split('T')[0]
  }

  async function onSubmit() {
    if (activeTab.value === 'respuesta') {
      await respuestaSectionRef.value?.save()
      return
    }

    const success = await handleUpdate()

    if (success) {
      await Swal.fire({
        icon: 'success',
        title: 'Solicitud actualizada',
        text: 'Los cambios se han guardado correctamente.',
        timer: 2000,
        showConfirmButton: false,
      })
      return
    }

    for (const tab of tabs) {
      if (tabHasErrors(tab.id)) {
        activeTab.value = tab.id
        break
      }
    }
  }
</script>

<style scoped>
.animate-fadeIn {
  animation: fadeIn 0.2s ease-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
