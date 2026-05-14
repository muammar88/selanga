import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';
import { createRouter, createWebHistory } from 'vue-router';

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
      path: '/login-pegawai',
      name: 'login-pegawai',
      component: () => import('@/views/Resolver.vue'),
      meta: {
        title: 'Login Pegawai Sekolah',
        layout: 'login-pegawai-page',
        authType: 'login-pegawai-page',
      },
    },
    {
      path: '/pegawai',
      name: 'pegawai',
      component: () => import('@/views/Resolver.vue'),
      meta: {
        title: 'Area Pegawai Sekolah',
        layout: 'pegawai-page',
        authType: 'pegawai-page',
        requiresAuth: true,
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
      path: '/berita/:slug?',
      name: 'berita',
      component: () => import('@/views/Resolver.vue'),
      meta: {
        title: 'Berita Sekolah',
        layout: 'berita-page',
        authType: 'berita-page',
      },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/errors/NotFoundView.vue'),
      meta: {
        skipDomainCheck: true,
      },
    },
  ],
});

router.beforeEach(async (to, from, next) => {
  const sekolahStore = useSekolahStore();

  if (to.meta.skipDomainCheck) {
    return next();
  }

  if (!sekolahStore.uuid) {
    const host = window.location.host;

    try {
      const res = await fetch(`${API_BASE_URL}/site/check-domain?domain=${host}`, {
        method: 'GET',
        // headers: {
        //   'Content-Type': 'application/json',
        // },
      });

      if (!res.ok) {
        throw new Error('Domain tidak ditemukan');
      }

      const data = await res.json();

      // Tandai sudah dicek, apapun hasilnya
      sekolahStore.setDomainChecked(true); // ← TAMBAH INI

      if (data?.data?.type === 'sekolah' && data?.data?.uuid) {
        sekolahStore.setUuid(data.data.uuid);
      }
    } catch (error) {
      console.error('Domain check error:', error);
      sekolahStore.setDomainChecked(true); // ← Tandai juga saat error, biar tidak loop

      if (to.name !== 'not-found') {
        return next({ name: 'not-found' });
      }

      return next();
    }
  }

  if (!to.meta.requiresAuth) {
    return next();
  }

  // if (to.name === 'pegawai' || to.path.startsWith('/pegawai')) {
  //   const token = localStorage.getItem('pegawai_token');
  //   if (!token) {
  //     return next({ name: 'login-pegawai' });
  //   }
  // }

  // Autentikasi kini ditangani via HTTP-Only Cookies. Pengecekan dilakukan
  // di level API interceptor atau di dalam komponen (catch error 401).
  next();
});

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

  const defaultTitle = 'Selanga';

  document.title = to.meta.title ? `${to.meta.title} | ${defaultTitle}` : defaultTitle;
});

export default router;
