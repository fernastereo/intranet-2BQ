<template>
  <div class="bg-gray-50 min-h-screen">
    <!-- Page Header -->
    <div class="bg-gray-600">
      <div class="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-10">
        <h1 class="text-3xl md:text-4xl font-bold text-white tracking-tight">Consulta de Traslado</h1>
        <p class="mt-2 text-blue-200">Verifique su correo electrónico para ver el traslado dirigido a su entidad.</p>
      </div>
    </div>

    <div class="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-8 -mt-4">
      <!-- Enlace inválido -->
      <div v-if="!codigo" class="bg-white rounded-lg shadow-sm p-6 text-sm text-gray-700">
        El enlace del traslado no es válido. Use el enlace recibido en el correo electrónico.
      </div>

      <!-- Paso 1: correo -->
      <div v-else-if="step === 'form'" class="bg-white rounded-lg shadow-sm p-6">
        <h2 class="text-xl font-bold text-gray-900 mb-2">Verificación de identidad</h2>
        <p class="text-sm text-gray-600 mb-6">Ingrese el correo electrónico al que se le envió el traslado. Le enviaremos un código de verificación.</p>

        <form @submit.prevent="handleSendOtp" novalidate class="flex flex-col gap-5">
          <div>
            <label for="email" class="block text-sm font-medium text-gray-700 mb-1.5">Correo electrónico <span class="text-red-500">*</span></label>
            <input
              id="email"
              v-model="email"
              type="email"
              class="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1A4972] focus:border-transparent transition-all"
              placeholder="correo@entidad.gov.co"
            />
            <p v-if="emailError" class="mt-1 text-xs text-red-500">{{ emailError }}</p>
          </div>

          <div v-if="errorMessage" class="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {{ errorMessage }}
          </div>

          <button
            type="submit"
            class="inline-flex items-center justify-center gap-2 rounded-lg bg-[#FFA800] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#E69500] transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed w-full"
            :disabled="loading"
          >
            {{ loading ? 'Enviando...' : 'Enviar código de verificación' }}
          </button>
        </form>
      </div>

      <!-- Paso 2: OTP -->
      <div v-else-if="step === 'otp'" class="bg-white rounded-lg shadow-sm p-6 text-center">
        <h2 class="text-xl font-bold text-gray-900 mb-2">Verificación por correo</h2>
        <p class="text-sm text-gray-600 mb-6">
          Se ha enviado un código de 6 dígitos a <strong class="text-gray-900">{{ maskedEmail }}</strong>
        </p>

        <form @submit.prevent="handleVerifyOtp" class="max-w-sm mx-auto">
          <div class="flex justify-center gap-2 mb-6">
            <input
              v-for="(_, index) in 6"
              :key="index"
              :ref="(el) => setOtpRef(el, index)"
              type="text"
              maxlength="1"
              inputmode="numeric"
              class="w-12 h-14 text-center text-xl font-bold rounded-lg border-2 transition-colors duration-200 focus:outline-none"
              :class="otpError ? 'border-red-300 bg-red-50 text-red-700' : 'border-gray-300 bg-white text-gray-900 focus:border-[#1A4972] focus:ring-2 focus:ring-[#1A4972]/20'"
              @input="handleOtpInput(index, $event)"
              @keydown="handleOtpKeydown(index, $event)"
              @paste="handleOtpPaste"
            />
          </div>

          <p v-if="otpError" class="text-sm text-red-500 mb-4">{{ otpError }}</p>

          <button
            type="submit"
            class="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1A4972] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#143a5c] transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed w-full"
            :disabled="loading || otpCode.length < 6"
          >
            {{ loading ? 'Verificando...' : 'Verificar código' }}
          </button>

          <button type="button" @click="step = 'form'" class="mt-4 text-sm text-[#1A4972] hover:underline">
            Volver
          </button>
        </form>
      </div>

      <!-- Paso 3: detalle del traslado -->
      <div v-else-if="step === 'detalle' && traslado" class="flex flex-col gap-4">
        <div class="bg-white rounded-lg shadow-sm p-6">
          <p class="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Radicado de salida</p>
          <p class="text-2xl font-bold font-mono text-[#1A4972]">{{ traslado.radicado_salida }}</p>
          <p class="text-sm text-gray-500 mt-1">
            Dirigido a <span class="font-semibold text-gray-700">{{ traslado.destinatario_nombre }}</span>
            <template v-if="traslado.enviado_at"> · {{ formatDateTimeUtc(traslado.enviado_at) }}</template>
          </p>

          <h3 class="text-sm font-bold text-gray-500 uppercase tracking-wider mt-6 mb-2">Descripción del traslado</h3>
          <p class="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">{{ traslado.descripcion }}</p>

          <template v-if="traslado.adjuntos?.length">
            <h3 class="text-sm font-bold text-gray-500 uppercase tracking-wider mt-6 mb-2">Documentos</h3>
            <div class="flex flex-col gap-2">
              <a
                v-for="archivo in traslado.adjuntos"
                :key="archivo.id"
                :href="archivo.url"
                target="_blank"
                class="flex items-center gap-3 rounded-lg bg-gray-50 px-4 py-3 hover:bg-gray-100 transition-colors group"
              >
                <span class="min-w-0 flex-1 text-sm font-medium text-gray-900 truncate group-hover:text-[#1A4972]">{{ archivo.file_name }}</span>
                <span class="text-xs text-gray-500">{{ formatFileSize(archivo.size_bytes) }}</span>
              </a>
            </div>
          </template>
        </div>

        <div class="bg-white rounded-lg shadow-sm p-6">
          <h3 class="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">Datos de la solicitud</h3>
          <dl class="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
            <div>
              <dt class="text-xs text-gray-500">Referencia</dt>
              <dd class="text-gray-900 font-mono">{{ traslado.solicitud?.referencia }}</dd>
            </div>
            <div>
              <dt class="text-xs text-gray-500">Fecha de la solicitud</dt>
              <dd class="text-gray-900">{{ formatDateOnly(traslado.solicitud?.fecha) }}</dd>
            </div>
            <div>
              <dt class="text-xs text-gray-500">Solicitante</dt>
              <dd class="text-gray-900">{{ traslado.solicitud?.solicitante_nombre || '—' }}</dd>
            </div>
            <div>
              <dt class="text-xs text-gray-500">Categoría</dt>
              <dd class="text-gray-900">
                {{ traslado.solicitud?.categoria || '—' }}<template v-if="traslado.solicitud?.subcategoria"> / {{ traslado.solicitud.subcategoria }}</template>
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div v-if="step === 'detalle' && !traslado && errorMessage" class="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
        {{ errorMessage }}
      </div>
    </div>
  </div>
</template>

<script setup>
  import { ref, computed } from 'vue'
  import { useRoute } from 'vue-router'
  import { useTraslados } from '@/shared/composables/useTraslados'
  import { formatDateTimeUtc } from '@/shared/utils/fechas'

  const route = useRoute()
  const { loading, apiError, solicitarOtpTraslado, verificarOtpTraslado, getTrasladoPublico } = useTraslados()

  // Enlace del correo: /#/traslado?codigo=<32 hex>. El correo NO se prellena: es la verificación de identidad.
  const codigo = computed(() => {
    const v = Array.isArray(route.query.codigo) ? route.query.codigo[0] : route.query.codigo
    return typeof v === 'string' && /^[a-f0-9]{32}$/.test(v.trim()) ? v.trim() : ''
  })

  const step = ref('form')
  const email = ref('')
  const emailError = ref('')
  const errorMessage = ref('')
  const otpError = ref('')
  const traslado = ref(null)

  const otpInputRefs = ref([])
  const otpDigits = ref(['', '', '', '', '', ''])
  const otpCode = computed(() => otpDigits.value.join(''))

  const maskedEmail = computed(() => {
    const [user, domain] = email.value.split('@')
    return domain ? user.substring(0, 2) + '***@' + domain : email.value
  })

  function setOtpRef(el, index) {
    if (el) otpInputRefs.value[index] = el
  }

  async function handleSendOtp() {
    emailError.value = ''
    errorMessage.value = ''
    if (!email.value.trim()) return (emailError.value = 'El correo electrónico es requerido')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) return (emailError.value = 'Ingrese un correo válido')

    const result = await solicitarOtpTraslado({ codigo: codigo.value, email: email.value.trim() })
    if (result) {
      step.value = 'otp'
      otpDigits.value = ['', '', '', '', '', '']
      setTimeout(() => otpInputRefs.value[0]?.focus(), 100)
    } else {
      errorMessage.value = apiError.value || 'No se pudo enviar el código. Intente nuevamente.'
    }
  }

  function handleOtpInput(index, event) {
    const input = event.target
    const value = input.value.replace(/\D/g, '')
    otpDigits.value[index] = value
    input.value = value
    if (value && index < 5) otpInputRefs.value[index + 1]?.focus()
    otpError.value = ''
  }

  function handleOtpKeydown(index, event) {
    if (event.key === 'Backspace' && !otpDigits.value[index] && index > 0) {
      otpInputRefs.value[index - 1]?.focus()
    }
  }

  function handleOtpPaste(event) {
    event.preventDefault()
    const pasted = event.clipboardData?.getData('text')?.replace(/\D/g, '') || ''
    for (let i = 0; i < 6 && i < pasted.length; i++) {
      otpDigits.value[i] = pasted[i]
      if (otpInputRefs.value[i]) otpInputRefs.value[i].value = pasted[i]
    }
    otpInputRefs.value[Math.min(pasted.length, 5)]?.focus()
  }

  async function handleVerifyOtp() {
    if (otpCode.value.length < 6) return
    otpError.value = ''

    const result = await verificarOtpTraslado({ codigo: codigo.value, email: email.value.trim(), otp: otpCode.value })
    if (!result?.traslado_token) {
      otpError.value = apiError.value || 'Código incorrecto. Intente nuevamente.'
      otpDigits.value = ['', '', '', '', '', '']
      otpInputRefs.value[0]?.focus()
      return
    }

    // El token vive solo en memoria: al recargar la página se vuelve a pedir el código.
    const data = await getTrasladoPublico(codigo.value, result.traslado_token)
    if (data) {
      traslado.value = data
    } else {
      errorMessage.value = apiError.value || 'No se pudo cargar el traslado.'
    }
    step.value = 'detalle'
  }

  function formatDateOnly(str) {
    if (!str) return '—'
    return new Date(String(str).slice(0, 10) + 'T00:00:00').toLocaleDateString('es-CO', {
      year: 'numeric', month: 'long', day: 'numeric',
    })
  }

  function formatFileSize(bytes) {
    if (!bytes) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }
</script>
