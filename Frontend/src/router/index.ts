import axios from 'axios';
import { createRouter, createWebHistory } from 'vue-router';

import AdministratorPageView from '@/views/administrator/AdministratorView.vue';
import LandingPageAdminView from '@/views/administrator/LandingPageAdminView.vue';
import LoginAdminView from '@/views/administrator/LoginAdminView.vue';

import AbsensiSekolahView from '@/views/sekolah/AbsensiView.vue';
import DashboardSekolahView from '@/views/sekolah/DashboardSekolahView.vue';
import LandingView from '@/views/sekolah/LandingView.vue';
import LoginAbsensiSekolahView from '@/views/sekolah/LoginAbsensiView.vue';
import LoginSekolahView from '@/views/sekolah/LoginView.vue';
import PPDBView from '@/views/sekolah/PPDBView.vue';

import { useSekolahStore } from '@/stores/sekolahStore';
import { getApiBaseUrl } from '@/utils/apiBase';

const API_BASE_URL = getApiBaseUrl();

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'admin-landing-page',
      component: LandingPageAdminView,
      meta: {
        title: 'Selanga - Aplikasi SaaS Manajemen Sekolah',
        link: [
          {
            rel: 'icon',
            type: 'image/x-icon',
            href: '/public/favicon.ico',
          },
          {
            rel: 'canonical',
            href: 'https://selanga.com',
          },
        ],
        meta: [
          {
            name: 'description',
            content:
              'Selanga adalah aplikasi SaaS manajemen sekolah untuk membantu administrasi sekolah, pengelolaan siswa, guru, akademik, dan laporan secara digital.',
          },
          {
            name: 'keywords',
            content:
              'Selanga, aplikasi sekolah, sistem informasi sekolah, manajemen sekolah, aplikasi pendidikan, software sekolah, SaaS sekolah, sistem akademik',
          },
          {
            name: 'author',
            content: 'Selanga',
          },
          {
            name: 'robots',
            content: 'index, follow',
          },
          {
            name: 'viewport',
            content: 'width=device-width, initial-scale=1',
          },
          {
            name: 'theme-color',
            content: '#1b45bd',
          },
          {
            property: 'og:title',
            content: 'Selanga - Aplikasi SaaS Manajemen Sekolah',
          },
          {
            property: 'og:description',
            content:
              'Platform SaaS untuk membantu sekolah mengelola data siswa, guru, akademik, dan administrasi secara modern dan efisien.',
          },
          {
            property: 'og:type',
            content: 'website',
          },
          {
            property: 'og:url',
            content: 'https://selanga.com',
          },
          {
            property: 'og:site_name',
            content: 'Selanga',
          },
          {
            property: 'og:image',
            content: 'https://selanga.com/og-image.png',
          },
          {
            name: 'twitter:card',
            content: 'summary_large_image',
          },
          {
            name: 'twitter:title',
            content: 'Selanga - Aplikasi SaaS Manajemen Sekolah',
          },
          {
            name: 'twitter:description',
            content:
              'Aplikasi SaaS untuk manajemen sekolah modern: siswa, guru, akademik, dan administrasi dalam satu platform.',
          },
          {
            name: 'twitter:image',
            content: 'https://selanga.com/og-image.png',
          },
        ],
      },
    },
    {
      path: '/login',
      name: 'login',
      component: LoginAdminView,
      meta: {
        title: 'Login Area || Aplikasi Selanga',
        link: [
          {
            rel: 'icon',
            type: 'image/x-icon',
            href: '/public/favicon.ico',
          },
          {
            rel: 'canonical',
            href: 'https://selanga.com',
          },
        ],
        description: 'Akses panel administrator untuk mengelola data sekolah.',
        meta: [
          {
            name: 'robots',
            content: 'noindex, nofollow',
          },
        ],
      },
    },
    {
      path: '/administrator',
      name: 'administrator',
      component: AdministratorPageView,
      meta: {
        title: 'Administrator Area || Aplikasi Selanga',
        requiresAuth: true,
        authType: 'administrator',
        link: [
          {
            rel: 'icon',
            type: 'image/x-icon',
            href: '/public/favicon.ico',
          },
          {
            rel: 'canonical',
            href: 'https://selanga.com',
          },
        ],
      },
    },
    {
      path: '/sekolah/:uuid',
      name: 'sekolah-landing-page',
      component: LandingView,
      meta: {
        title: 'Sekolah',
      },
    },
    {
      path: '/sekolah/:uuid/login',
      name: 'login-sekolah',
      component: LoginSekolahView,
      meta: {
        title: 'Login Sekolah',
      },
    },
    {
      path: '/sekolah/:uuid/dashboard',
      name: 'dashboard-sekolah',
      component: DashboardSekolahView,
      meta: {
        title: 'Dashboard Sekolah',
        requiresAuth: true,
        authType: 'dashboard',
      },
    },
    {
      path: '/sekolah/:uuid/login-absensi',
      name: 'login-absensi',
      component: LoginAbsensiSekolahView,
      meta: {
        title: 'Login Absensi Sekolah',
      },
    },
    {
      path: '/sekolah/:uuid/absensi',
      name: 'absensi',
      component: AbsensiSekolahView,
    },
    {
      path: '/sekolah/:uuid/ppdb',
      name: 'absensi',
      component: PPDBView,
      meta: {
        title: 'PPDB Sekolah',
      },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/errors/NotFoundView.vue'),
    },
  ],
});

router.beforeEach(async (to, from, next) => {
  const sekolahStore = useSekolahStore();

  if (to.params.uuid) {
    sekolahStore.setUuid(to.params.uuid as string);
  }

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

    case 'dashboard':
      tokenKey = 'token-sekolah';
      redirectPath = `/sekolah/${to.params.uuid}/dashboard`;
      break;

    case 'absensi':
      tokenKey = 'token-absensi';
      redirectPath = `/sekolah/${to.params.uuid}`;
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
