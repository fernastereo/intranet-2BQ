import PrivateLayout from '@/private_app/layout/wrapper/PrivateLayout.vue';
import LoginView from '@/private_app/auth/LoginView.vue';
import { createRouter, createWebHashHistory } from 'vue-router';
import { useAuth } from '@/shared/composables/useAuth';
import VentanillaPublicView from '@/public_app/ventanilla/views/VentanillaPublicView.vue';


const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'ventanilla-public',
      component: VentanillaPublicView,
      meta: { requiresAuth: false },
      children: [
        {
          path: '',
          name: 'ventanilla-public-home',
          component: () => import('@/public_app/ventanilla/components/VentanillaBody.vue'),
        },
        {
          path: '/nueva-solicitud',
          name: 'nueva-solicitud',
          component: () => import('@/public_app/solicitud/views/NuevaSolicitudView.vue')
        },
        {
          path: '/consultar',
          name: 'consultar',
          component: () => import('@/public_app/solicitud/views/ConsultarSolicitudView.vue')
        },
        {
          // Acceso del tercero a un traslado: /#/traslado?codigo=...
          path: '/traslado',
          name: 'traslado',
          component: () => import('@/public_app/solicitud/views/TrasladoView.vue')
        },
        {
          path: '/solicitud/:solicitud_id',
          name: 'detalle-solicitud',
          component: () => import('@/public_app/solicitud/views/DetalleSolicitudView.vue'),
          props: true
        },
      ],
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { requiresAuth: false },
    },
    {
      path: '/home',
      component: PrivateLayout,
      meta: { requiresAuth: true, breadcrumb: 'Inicio', breadcrumbTo: { name: 'home' } },
      children: [
        {
          path: '', // Esta será la ruta por defecto -> '/dashboard'
          name: 'home',
          component: () => import('@/private_app/dashboard/wrapper/DashboardView.vue'),
          meta: { breadcrumb: 'Dashboard' },
        },
        {
          path: 'dashboard',
          name: 'dashboard',
          redirect: { name: 'home' },
        },
        {
          path: 'turnos',
          component: () => import('@/private_app/turnos/wrapper/TurnosView.vue'),
          meta: { breadcrumb: 'Turnos', breadcrumbTo: { name: 'turnos' } },
          children: [
            {
              path: '',
              name: 'turnos',
              component: () => import('@/private_app/turnos/wrapper/TurnosView.vue'),
            },
            {
              path: 'nuevo',
              name: 'nuevo-turno',
              component: () => import('@/private_app/turnos/views/TurnosForm.vue'),
              meta: { breadcrumb: 'Nuevo Turno' },
            },
            {
              path: 'editar/:id',
              name: 'editar-turno',
              component: () => import('@/private_app/turnos/views/TurnosForm.vue'),
              meta: { breadcrumb: 'Editar Turno' },
            },
          ],
        },
        {
          path: 'ventanilla',
          component: () => import('@/private_app/ventanilla/wrapper/VentanillaView.vue'),
          meta: { breadcrumb: 'Ventanilla', breadcrumbTo: { name: 'ventanilla' } },
          children: [
            {
              path: '',
              name: 'ventanilla',
              component: () => import('@/private_app/ventanilla/views/VentanillaList.vue'),
            },
            {
              path: 'nuevo',
              name: 'nuevo-ventanilla',
              component: () => import('@/private_app/ventanilla/views/VentanillaForm.vue'),
              meta: { breadcrumb: 'Nueva Solicitud' },
            },
            {
              path: 'editar/:id',
              name: 'editar-ventanilla',
              component: () => import('@/private_app/ventanilla/views/VentanillaEditForm.vue'),
              props: true,
              meta: { breadcrumb: 'Editar Solicitud' },
            },
          ],
        },
        {
          path: 'reportes',
          component: () => import('@/private_app/reportes/wrapper/ReportesView.vue'),
          meta: { breadcrumb: 'Reportes', breadcrumbTo: { name: 'reportes' } },
          children: [
            {
              path: '',
              name: 'reportes',
              component: () => import('@/private_app/reportes/views/ReportesList.vue'),
            },
            {
              path: 'solicitudes-recibidas',
              name: 'reporte-solicitudes-recibidas',
              component: () => import('@/private_app/reportes/views/ReporteSolicitudesRecibidasView.vue'),
              meta: { breadcrumb: 'Solicitudes Recibidas' },
            },
            {
              path: 'asignaciones',
              name: 'reporte-asignaciones',
              component: () => import('@/private_app/reportes/views/ReporteAsignacionesView.vue'),
              meta: { breadcrumb: 'Asignaciones por usuario' },
            },
          ],
        },
        {
          path: 'perfil',
          name: 'perfil',
          component: () => import('@/private_app/perfil/views/PerfilView.vue'),
          meta: { breadcrumb: 'Mi perfil' },
        },
      ],
    },
    {
      path: '/about',
      name: 'about',
      // route level code-splitting
      // this generates a separate chunk (About.[hash].js) for this route
      // which is lazy-loaded when the route is visited.
      // component: () => import('../views/PqrView.vue'),
    },
    // {
    //   path: '/:pathMatch(.*)*',
    //   name: 'not-found',
    //   component: 'NotFoundView',
    // },
  ],
});

// Bandera para prevenir loops infinitos
let isCheckingAuth = false;

router.beforeEach(async (to, from, next) => {
  const { isAuthenticated, checkAuth } = useAuth();
  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth);

  // Si la ruta no requiere autenticación, dejar pasar
  if (!requiresAuth) {
    if (to.name === 'login' && isAuthenticated.value) {
      // Prevenir loop: si ya estamos intentando ir a home, no redirigir
      if (isCheckingAuth) {
        next();
        return;
      }
      next({ name: 'home' });
    } else {
      next();
    }
    return;
  }

  // Si no está autenticado, redirigir al login
  if (!isAuthenticated.value) {
    next({
      name: 'login',
      query: { redirect: to.fullPath },
    });
    return;
  }

  // Prevenir verificaciones múltiples simultáneas
  if (isCheckingAuth) {
    next();
    return;
  }

  // Verificar el token solo una vez
  isCheckingAuth = true;
  try {
    const isValidToken = await checkAuth();
    if (!isValidToken) {
      next({
        name: 'login',
        query: { redirect: to.fullPath },
      });
      return;
    }
    next();
  } catch (error) {
    console.error('Error en verificación de autenticación:', error);
    next({
      name: 'login',
      query: { redirect: to.fullPath },
    });
  } finally {
    isCheckingAuth = false;
  }
});
export default router;
