<template>
  <div>
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
          <PaperAirplaneIcon class="w-5 h-5 text-amber-700" />
        </div>
        <div>
          <h2 class="text-lg font-bold text-text">Traslados a terceros</h2>
          <p class="text-sm text-gray-500">
            Respuesta adicional dirigida a un tercero, con su propio consecutivo de salida. El solicitante no la ve ni se le notifica.
          </p>
        </div>
      </div>
      <button
        v-if="!formVisible"
        type="button"
        @click="nuevoTraslado"
        class="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#1A4972] hover:bg-[#153b5c] transition-colors duration-200"
      >
        <PlusIcon class="w-4 h-4" />
        Dar traslado
      </button>
    </div>

    <div v-if="apiError" class="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
      {{ apiError }}
    </div>

    <!-- Formulario (nuevo / edición de borrador) -->
    <div v-if="formVisible" class="mb-5 rounded-xl border border-gray-200 bg-gray-50 p-5 flex flex-col gap-4">
      <h3 class="text-sm font-bold text-gray-700">{{ editandoId ? 'Editar traslado (borrador)' : 'Nuevo traslado' }}</h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-semibold text-gray-700 mb-1">Nombre del destinatario <span class="text-red-500">*</span></label>
          <input
            v-model="form.destinatario_nombre"
            type="text"
            maxlength="200"
            placeholder="Entidad o persona a quien se da traslado"
            class="w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-[#1A4972] focus:border-transparent"
            :class="formErrors.destinatario_nombre ? 'border-red-400 bg-red-50' : 'border-gray-300'"
          />
          <p v-if="formErrors.destinatario_nombre" class="mt-1 text-xs text-red-500">{{ formErrors.destinatario_nombre }}</p>
        </div>
        <div>
          <label class="block text-sm font-semibold text-gray-700 mb-1">Correo electrónico <span class="text-red-500">*</span></label>
          <input
            v-model="form.destinatario_email"
            type="email"
            maxlength="150"
            placeholder="correo@entidad.gov.co"
            class="w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-[#1A4972] focus:border-transparent"
            :class="formErrors.destinatario_email ? 'border-red-400 bg-red-50' : 'border-gray-300'"
          />
          <p v-if="formErrors.destinatario_email" class="mt-1 text-xs text-red-500">{{ formErrors.destinatario_email }}</p>
        </div>
      </div>

      <div>
        <label class="block text-sm font-semibold text-gray-700 mb-1">Dirección</label>
        <input
          v-model="form.destinatario_direccion"
          type="text"
          maxlength="255"
          class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1A4972] focus:border-transparent"
        />
      </div>

      <div>
        <label class="block text-sm font-semibold text-gray-700 mb-1">Justificación o descripción <span class="text-red-500">*</span></label>
        <textarea
          v-model="form.descripcion"
          rows="5"
          maxlength="3000"
          placeholder="Motivo del traslado..."
          class="w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-[#1A4972] focus:border-transparent resize-none"
          :class="formErrors.descripcion ? 'border-red-400 bg-red-50' : 'border-gray-300'"
        />
        <div class="flex items-start justify-between mt-1 gap-2">
          <p v-if="formErrors.descripcion" class="text-xs text-red-500">{{ formErrors.descripcion }}</p>
          <p class="text-xs text-gray-400 ml-auto tabular-nums">{{ form.descripcion.length }}&thinsp;/&thinsp;3000</p>
        </div>
      </div>

      <!-- Adjuntos actuales (edición) -->
      <div v-if="adjuntosActuales.length" class="flex flex-col gap-2">
        <p class="text-xs font-semibold text-gray-500 uppercase tracking-wide">Documentos actuales</p>
        <div
          v-for="archivo in adjuntosActuales"
          :key="archivo.id"
          class="flex items-center gap-3 rounded-lg bg-white border border-gray-200 px-4 py-2"
        >
          <PaperClipIcon class="w-4 h-4 text-gray-500 flex-shrink-0" />
          <a :href="archivo.url" target="_blank" class="min-w-0 flex-1 text-sm text-gray-900 truncate hover:text-[#1A4972]">{{ archivo.file_name }}</a>
          <button type="button" @click="quitarAdjunto(archivo.id)" class="text-xs text-red-600 hover:underline">Quitar</button>
        </div>
      </div>

      <FileUpload v-model="form.archivos" label="Documentos del traslado" />

      <div class="flex justify-end gap-3">
        <button
          type="button"
          @click="cerrarForm"
          :disabled="loading"
          class="px-4 py-2 rounded-lg text-sm font-semibold text-gray-600 border border-gray-300 hover:bg-white transition-colors"
        >
          Cancelar
        </button>
        <button
          type="button"
          @click="guardar"
          :disabled="loading"
          class="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#1A4972] hover:bg-[#153b5c] transition-colors disabled:opacity-50"
        >
          {{ loading ? 'Guardando...' : 'Guardar borrador' }}
        </button>
      </div>
    </div>

    <p v-if="!traslados.length && !formVisible" class="text-sm text-gray-500">Esta solicitud no tiene traslados.</p>

    <!-- Lista de traslados -->
    <div class="flex flex-col gap-4">
      <div v-for="t in traslados" :key="t.id" class="rounded-xl border border-gray-200 overflow-hidden">
        <div class="px-5 py-3 bg-gray-50 border-b border-gray-200 flex flex-wrap items-center gap-3">
          <span
            class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
            :class="t.enviado_at ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-700'"
          >
            {{ t.enviado_at ? 'Enviado' : 'Borrador' }}
          </span>
          <span v-if="t.radicado_salida" class="text-sm font-bold font-mono text-[#1A4972]">{{ t.radicado_salida }}</span>
          <span v-else class="text-xs text-gray-500">Sin consecutivo de salida</span>
          <span class="text-xs text-gray-500 ml-auto">
            <template v-if="t.enviado_at">Enviado el {{ formatDateTime(t.enviado_at) }}</template>
            <template v-else>Creado por {{ t.usuario_nombre ?? '—' }} el {{ formatDateTime(t.created_at) }}</template>
          </span>
        </div>

        <div class="px-5 py-4 flex flex-col gap-3">
          <div>
            <p class="text-sm font-semibold text-gray-900">{{ t.destinatario_nombre }}</p>
            <p class="text-xs text-gray-500">
              {{ t.destinatario_email }}<template v-if="t.destinatario_direccion"> · {{ t.destinatario_direccion }}</template>
            </p>
          </div>
          <p class="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">{{ t.descripcion }}</p>

          <div v-if="t.adjuntos?.length" class="flex flex-col gap-2">
            <a
              v-for="archivo in t.adjuntos"
              :key="archivo.id"
              :href="archivo.url"
              target="_blank"
              class="flex items-center gap-3 rounded-lg bg-gray-50 px-4 py-2 hover:bg-gray-100 transition-colors group"
            >
              <PaperClipIcon class="w-4 h-4 text-gray-500 flex-shrink-0" />
              <span class="min-w-0 flex-1 text-sm text-gray-900 truncate group-hover:text-[#1A4972]">{{ archivo.file_name }}</span>
              <span class="text-xs text-gray-500">{{ formatFileSize(archivo.size_bytes) }}</span>
              <ArrowDownTrayIcon class="w-4 h-4 text-gray-400 group-hover:text-[#1A4972] flex-shrink-0" />
            </a>
          </div>
          <p v-else-if="!t.enviado_at" class="text-xs text-amber-700">Falta adjuntar el documento del traslado.</p>
        </div>

        <!-- Acciones -->
        <div class="px-5 py-3 border-t border-gray-100 flex flex-wrap items-center justify-end gap-2">
          <button
            v-if="!t.enviado_at"
            type="button"
            @click="editarTraslado(t)"
            :disabled="loading"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#1A4972] border border-[#1A4972] hover:bg-[#1A4972] hover:text-white transition-colors disabled:opacity-50"
          >
            Editar
          </button>
          <button
            v-if="!t.radicado_salida"
            type="button"
            @click="generarRadicado(t)"
            :disabled="loading"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#1A4972] hover:bg-[#153b5c] transition-colors disabled:opacity-50"
          >
            Generar consecutivo
          </button>
          <button
            v-if="t.radicado_salida"
            type="button"
            @click="enviar(t)"
            :disabled="loading"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#FFA800] hover:bg-[#E69500] transition-colors disabled:opacity-50"
          >
            {{ t.enviado_at ? 'Reenviar correo' : 'Enviar traslado' }}
          </button>
          <button
            v-if="!t.enviado_at && !t.radicado_salida"
            type="button"
            @click="eliminar(t)"
            :disabled="loading"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 border border-red-300 hover:bg-red-50 transition-colors disabled:opacity-50"
          >
            Eliminar
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { reactive, ref, computed } from 'vue'
  import Swal from 'sweetalert2'
  import { PaperAirplaneIcon, PlusIcon, PaperClipIcon, ArrowDownTrayIcon } from '@heroicons/vue/24/outline'
  import FileUpload from '@/shared/components/common/FileUpload.vue'
  import { useTraslados } from '@/shared/composables/useTraslados'
  import { formatDateTimeUtc } from '@/shared/utils/fechas'

  const props = defineProps({
    solicitudId: { type: [String, Number], required: true },
  })

  const traslados = defineModel('traslados', { default: () => [] })

  // traslado-enviado: el padre refleja en la línea de tiempo la línea de historial que crea el backend
  const emit = defineEmits(['traslado-enviado'])

  const {
    loading, apiError,
    crearTraslado, editarTraslado: editarTrasladoApi, eliminarTraslado, radicarTraslado, enviarTraslado,
  } = useTraslados()

  const formatDateTime = formatDateTimeUtc

  // ─── Formulario ─────────────────────────────────────────────────────────────

  const formVisible = ref(false)
  const editandoId = ref(null)
  const formErrors = ref({})
  const adjuntosExistentes = ref([])
  const form = reactive({
    destinatario_nombre: '',
    destinatario_email: '',
    destinatario_direccion: '',
    descripcion: '',
    archivos: [],
    eliminarAdjuntos: [],
  })

  const adjuntosActuales = computed(() =>
    adjuntosExistentes.value.filter((a) => !form.eliminarAdjuntos.includes(a.id))
  )

  function resetForm() {
    form.destinatario_nombre = ''
    form.destinatario_email = ''
    form.destinatario_direccion = ''
    form.descripcion = ''
    form.archivos = []
    form.eliminarAdjuntos = []
    adjuntosExistentes.value = []
    formErrors.value = {}
  }

  function nuevoTraslado() {
    resetForm()
    editandoId.value = null
    formVisible.value = true
  }

  function editarTraslado(t) {
    resetForm()
    form.destinatario_nombre = t.destinatario_nombre ?? ''
    form.destinatario_email = t.destinatario_email ?? ''
    form.destinatario_direccion = t.destinatario_direccion ?? ''
    form.descripcion = t.descripcion ?? ''
    adjuntosExistentes.value = t.adjuntos ?? []
    editandoId.value = t.id
    formVisible.value = true
  }

  function cerrarForm() {
    formVisible.value = false
    editandoId.value = null
    resetForm()
  }

  function quitarAdjunto(id) {
    form.eliminarAdjuntos.push(id)
  }

  function validar() {
    const errs = {}
    if (!form.destinatario_nombre.trim()) errs.destinatario_nombre = 'El nombre es requerido'
    if (!form.destinatario_email.trim()) errs.destinatario_email = 'El correo es requerido'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.destinatario_email.trim())) errs.destinatario_email = 'Ingrese un correo válido'
    if (!form.descripcion.trim()) errs.descripcion = 'La justificación es requerida'
    formErrors.value = errs
    return Object.keys(errs).length === 0
  }

  function reemplazar(t) {
    const lista = [...traslados.value]
    const i = lista.findIndex((x) => x.id === t.id)
    if (i >= 0) lista[i] = t
    else lista.push(t)
    traslados.value = lista
  }

  async function mostrarError(titulo) {
    await Swal.fire({ icon: 'error', title: titulo, text: apiError.value || 'Ocurrió un error.' })
  }

  // ─── Acciones ───────────────────────────────────────────────────────────────

  async function guardar() {
    if (!validar()) return

    const payload = {
      destinatario_nombre: form.destinatario_nombre.trim(),
      destinatario_email: form.destinatario_email.trim(),
      destinatario_direccion: form.destinatario_direccion.trim(),
      descripcion: form.descripcion.trim(),
      archivos: form.archivos,
      eliminarAdjuntos: form.eliminarAdjuntos,
    }
    const resultado = editandoId.value
      ? await editarTrasladoApi(props.solicitudId, editandoId.value, payload)
      : await crearTraslado(props.solicitudId, payload)

    if (!resultado) return mostrarError('No se pudo guardar el traslado')

    reemplazar(resultado)
    cerrarForm()
  }

  async function generarRadicado(t) {
    const resultado = await radicarTraslado(props.solicitudId, t.id)
    if (!resultado) return mostrarError('No se pudo generar el consecutivo')
    reemplazar(resultado)
  }

  async function enviar(t) {
    const reenvio = !!t.enviado_at
    const confirmacion = await Swal.fire({
      icon: 'question',
      title: reenvio ? '¿Reenviar el correo?' : '¿Enviar el traslado?',
      html: `Se notificará a <b>${escapeHtml(t.destinatario_nombre)}</b> (${escapeHtml(t.destinatario_email)}) con el radicado <b>${escapeHtml(t.radicado_salida)}</b>.`,
      showCancelButton: true,
      confirmButtonText: reenvio ? 'Reenviar' : 'Enviar',
      cancelButtonText: 'Cancelar',
    })
    if (!confirmacion.isConfirmed) return

    const resultado = await enviarTraslado(props.solicitudId, t.id)
    if (!resultado) return mostrarError('No se pudo enviar el traslado')

    reemplazar(resultado)
    if (!reenvio) emit('traslado-enviado', resultado)
    await Swal.fire({
      icon: 'success',
      title: reenvio ? 'Correo reenviado' : 'Traslado enviado',
      timer: 2000,
      showConfirmButton: false,
    })
  }

  async function eliminar(t) {
    const confirmacion = await Swal.fire({
      icon: 'warning',
      title: '¿Eliminar el borrador?',
      text: 'Se eliminará el traslado y sus documentos.',
      showCancelButton: true,
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
    })
    if (!confirmacion.isConfirmed) return

    if (!(await eliminarTraslado(props.solicitudId, t.id))) return mostrarError('No se pudo eliminar')
    traslados.value = traslados.value.filter((x) => x.id !== t.id)
  }

  // ─── Utilidades ─────────────────────────────────────────────────────────────

  function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  }

  function formatFileSize(bytes) {
    if (!bytes) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }
</script>
