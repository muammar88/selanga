import { createRouter, createWebHistory } from 'vue-router';
import { useSekolahStore } from '@/stores/sekolahStore';
import { API_URL } from '@/config/config';

const API_BASE_URL = API_URL;

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'landing-page',
      component: () => import('@/views/Resolver.vue'),
      meta: {
        layout: 'landing-page',
        authType: 'landing-page',
      },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/Resolver.vue'),
      meta: {
        layout: 'login-page',
        authType: 'login-page',
      },
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('@/views/Resolver.vue'),
      meta: {
        layout: 'dashboard-page',
        authType: 'dashboard-page',
      },
    },
    {
      path: '/login-absensi',
      name: 'login-absensi',
      component: () => import('@/views/Resolver.vue'),
      meta: {
        title: 'Login Absensi Sekolah',
        layout: 'login-absensi-page',
        authType: 'login-absensi-page',
      },
    },
    {
      path: '/absensi',
      name: 'absensi',
      component: () => import('@/views/Resolver.vue'),
      meta: {
        title: 'Absensi Sekolah',
        layout: 'absensi-page',
        authType: 'absensi-page',
      },
    },
    {
      path: '/ppdb',
      name: 'ppdb',
      component: () => import('@/views/Resolver.vue'),
      meta: {
        title: 'PPDB Sekolah',
        layout: 'ppdb-page',
        authType: 'ppdb-page',
      },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/errors/NotFoundView.vue'),
      meta: {
        skipDomainCheck: true, // 🔥 penting
      },
    },
  ],
});

router.beforeEach(async (to, from, next) => {
  const sekolahStore = useSekolahStore();

  // 🔥 1. Skip untuk route tertentu (hindari loop)
  if (to.meta.skipDomainCheck) {
    return next();
  }

  // 🔥 2. Cek domain hanya sekali (cache di store)
  if (!sekolahStore.uuid) {
    const host = window.location.host;

    try {
      const res = await fetch(`${API_BASE_URL}/site/check-domain?domain=${host}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) {
        throw new Error('Domain tidak ditemukan');
      }

      const data = await res.json();

      if (data?.data?.type === 'sekolah' && data?.data?.uuid) {
        sekolahStore.setUuid(data.data.uuid);
      }
      // else {
      //   throw new Error('Invalid domain response');
      // }
    } catch (error) {
      console.error('Domain check error:', error);

      // 🔥 Hindari redirect loop
      if (to.name !== 'not-found') {
        return next({ name: 'not-found' });
      }

      return next();
    }
  }

  // 🔥 3. Handle auth
  if (!to.meta.requiresAuth) {
    return next();
  }

  let tokenKey = '';
  let redirectPath = '/';

  switch (to.meta.authType) {
    case 'administrator':
      tokenKey = 'token-administrator';
      redirectPath = '/';
      break;

    case 'dashboard-page':
      tokenKey = 'token-sekolah';
      redirectPath = '/login';
      break;

    case 'absensi-page':
      tokenKey = 'token-absensi';
      redirectPath = '/login-absensi';
      break;

    default:
      return next('/');
  }

  const token = localStorage.getItem(tokenKey);

  if (!token) {
    return next(redirectPath);
  }

  next();
});
// router.beforeEach(async (to, from, next) => {
//   const host = window.location.host;

//   try {
//     // 🔥 cek ke backend
//     const res = await fetch(`${API_BASE_URL}/site/check-domain?domain=${host}`, {
//       method: 'GET',
//       headers: {
//         'Content-Type': 'application/json',
//       },
//     });

//     if (!res.ok) {
//       throw new Error('Domain tidak ditemukan');
//     }

//     const data = await res.json();

//     console.log('Response dari backend:', data.data.uuid);
//     if (data.data.type === 'sekolah' && data.data.uuid) {
//       const sekolahStore = useSekolahStore();
//       sekolahStore.setUuid(data.data.uuid as string);
//     }
//   } catch (error) {
//     return next({ name: 'not-found' });
//   }

//   if (!to.meta.requiresAuth) {
//     return next();
//   }

//   let tokenKey = '';
//   let redirectPath = '/';

//   switch (to.meta.authType) {
//     case 'administrator':
//       tokenKey = 'token-administrator';
//       redirectPath = '/';
//       break;

//     case 'dashboard':
//       tokenKey = 'token-sekolah';
//       redirectPath = `/dashboard`;
//       break;

//     case 'absensi':
//       tokenKey = 'token-absensi';
//       redirectPath = `/absensi`;
//       break;

//     default:
//       return next('/');
//   }

//   const token = localStorage.getItem(tokenKey);

//   if (!token) {
//     return next(redirectPath);
//   }

//   next();
// });

router.afterEach((to) => {
  if (to.meta.title) {
    document.title = to.meta.title as string;
  }

  document.querySelectorAll('[data-vue-router-controlled]').forEach((el) => el.remove());

  if (to.meta.meta) {
    (to.meta.meta as any[]).forEach((meta) => {
      const tag = document.createElement('meta');

      Object.keys(meta).forEach((key) => {
        tag.setAttribute(key, meta[key]);
      });

      tag.setAttribute('data-vue-router-controlled', '');

      document.head.appendChild(tag);
    });
  }

  if (to.meta.link) {
    (to.meta.link as any[]).forEach((link) => {
      const tag = document.createElement('link');

      Object.keys(link).forEach((key) => {
        tag.setAttribute(key, link[key]);
      });

      tag.setAttribute('data-vue-router-controlled', '');

      document.head.appendChild(tag);
    });
  }

  const defaultTitle = 'Selanga || Error Not Found Pages';

  document.title = to.meta.title ? `${to.meta.title} | ${defaultTitle}` : defaultTitle;
});

export default router;
