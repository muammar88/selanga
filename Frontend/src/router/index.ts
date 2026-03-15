/**
 * =========================================================
 * Vue Router Configuration
 * ---------------------------------------------------------
 * Router ini mengatur navigasi untuk:
 * 1. Area Administrator
 * 2. Area Dashboard Sekolah
 * 3. Area Absensi Sekolah
 *
 * Setiap area menggunakan sistem autentikasi token yang berbeda.
 * Token disimpan di localStorage dengan key yang berbeda:
 *
 * - Administrator  → token-administrator
 * - Dashboard      → token-dashboard
 * - Absensi        → token-absensi
 *
 * Selain itu router juga:
 * - Mengambil data sekolah dari API berdasarkan UUID
 * - Menyimpan data sekolah ke global state
 * =========================================================
 */

import axios from 'axios';
import { createRouter, createWebHistory } from 'vue-router';

/**
 * =========================================================
 * View Imports
 * =========================================================
 */

/* Administrator */
import AdministratorPageView from '@/views/administrator/AdministratorView.vue';
import LandingPageAdminView from '@/views/administrator/LandingPageAdminView.vue';
import LoginAdminView from '@/views/administrator/LoginAdminView.vue';

/* Sekolah */
import AbsensiSekolahView from '@/views/sekolah/AbsensiView.vue';
import DashboardSekolahView from '@/views/sekolah/DashboardSekolahView.vue';
import LandingView from '@/views/sekolah/LandingView.vue';
import LoginAbsensiSekolahView from '@/views/sekolah/LoginAbsensiView.vue';
import LoginSekolahView from '@/views/sekolah/LoginView.vue';
import PPDBView from '@/views/sekolah/PPDBView.vue';

/**
 * =========================================================
 * Global State & Utilities
 * =========================================================
 */

import { schoolState } from '@/stores/schoolStore';
import { getApiBaseUrl } from '@/utils/apiBase';

/**
 * Base URL API akan otomatis menyesuaikan domain:
 *
 * contoh:
 * selangan.com           → api.selangan.com
 * sma9abdya.sch.id       → api.sma9abdya.sch.id
 */
const API_BASE_URL = getApiBaseUrl();

/**
 * =========================================================
 * Router Instance
 * =========================================================
 */

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),

  routes: [
    /**
     * -----------------------------------------------------
     * Administrator Landing Page
     * -----------------------------------------------------
     */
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
          // Basic SEO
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

          // Twitter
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

    /**
     * -----------------------------------------------------
     * Administrator Login
     * -----------------------------------------------------
     */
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

    /**
     * -----------------------------------------------------
     * Administrator Dashboard (Protected)
     * -----------------------------------------------------
     */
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

    /**
     * -----------------------------------------------------
     * Sekolah Landing Page
     * -----------------------------------------------------
     */
    {
      path: '/sekolah/:uuid',
      name: 'sekolah-landing-page',
      component: LandingView,
      meta: {
        title: 'Sekolah',
      },
    },

    /**
     * -----------------------------------------------------
     * Login Dashboard Sekolah
     * -----------------------------------------------------
     */
    {
      path: '/sekolah/:uuid/login',
      name: 'login-sekolah',
      component: LoginSekolahView,
      meta: {
        title: 'Login Sekolah',
      },
    },

    /**
     * -----------------------------------------------------
     * Dashboard Sekolah (Protected)
     * -----------------------------------------------------
     */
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

    /**
     * -----------------------------------------------------
     * Login Absensi Sekolah
     * -----------------------------------------------------
     */
    {
      path: '/sekolah/:uuid/login-absensi',
      name: 'login-absensi',
      component: LoginAbsensiSekolahView,
      meta: {
        title: 'Login Absensi Sekolah',
      },
    },

    /**
     * -----------------------------------------------------
     * Halaman Absensi (Protected)
     * -----------------------------------------------------
     */
    {
      path: '/sekolah/:uuid/absensi',
      name: 'absensi',
      component: AbsensiSekolahView,
      // meta: {
      //   title: 'Absensi Sekolah',
      //   requiresAuth: true,
      //   authType: 'absensi',
      // },
    },

    /**
     * -----------------------------------------------------
     * Halaman PPDM (Protected)
     * -----------------------------------------------------
     */
    {
      path: '/sekolah/:uuid/ppdb',
      name: 'absensi',
      component: PPDBView,
      meta: {
        title: 'PPDB Sekolah',
      },
    },

    /**
     * -----------------------------------------------------
     * Halaman Absensi (Protected)
     * -----------------------------------------------------
     */
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/errors/NotFoundView.vue'),
    },
  ],
});

/**
 * =========================================================
 * Global Navigation Guard
 * ---------------------------------------------------------
 * Digunakan untuk:
 *
 * 1. Mengecek autentikasi berdasarkan authType
 * 2. Mengambil data sekolah dari API jika ada UUID
 * 3. Mengatur redirect jika token tidak ditemukan
 * =========================================================
 */

router.beforeEach(async (to, from, next) => {
  /**
   * Jika route tidak membutuhkan autentikasi,
   * langsung lanjutkan navigasi
   */
  if (!to.meta.requiresAuth) {
    return next();
  }

  let tokenKey = '';
  let redirectPath = '/';

  /**
   * ------------------------------------------------------
   * Ambil data sekolah dari API jika route memiliki UUID
   * ------------------------------------------------------
   */
  if (to.params.uuid) {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/sekolah/${to.params.uuid}`);

      /**
       * Simpan data sekolah ke global state
       * agar dapat digunakan oleh komponen lain
       */
      schoolState.nama = res.data.nama;
      schoolState.deskripsi = res.data.deskripsi;
    } catch {
      /**
       * Jika sekolah tidak ditemukan,
       * redirect ke halaman utama
       */
      return next('/');
    }
  }

  /**
   * ------------------------------------------------------
   * Tentukan token berdasarkan jenis autentikasi
   * ------------------------------------------------------
   */
  switch (to.meta.authType) {
    case 'administrator':
      tokenKey = 'token-administrator';
      redirectPath = '/';
      break;

    case 'dashboard':
      tokenKey = 'token-dashboard';
      redirectPath = `/sekolah/${to.params.uuid}`;
      break;

    case 'absensi':
      tokenKey = 'token-absensi';
      redirectPath = `/sekolah/${to.params.uuid}`;
      break;

    default:
      return next('/');
  }

  /**
   * Ambil token dari localStorage
   */
  const token = localStorage.getItem(tokenKey);

  /**
   * Jika token tidak ada,
   * redirect ke halaman yang sesuai
   */
  if (!token) {
    return next(redirectPath);
  }

  /**
   * Jika token valid,
   * lanjutkan navigasi
   */
  next();
});

// router.afterEach((to) => {
//   if (to.meta.title) {
//     document.title = to.meta.title;
//   }
// });

router.afterEach((to) => {
  /**
   * ==========================================
   * Set Title
   * ==========================================
   */
  if (to.meta.title) {
    document.title = to.meta.title as string;
  }

  /**
   * ==========================================
   * Remove old dynamic meta tags
   * ==========================================
   */
  document.querySelectorAll('[data-vue-router-controlled]').forEach((el) => el.remove());

  /**
   * ==========================================
   * Insert Meta Tags
   * ==========================================
   */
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

  /**
   * ==========================================
   * Insert Link Tags (favicon, canonical, etc)
   * ==========================================
   */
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

  /**
   * ==========================================
   * Insert Title on Page Not Found
   * ==========================================
   */
  const defaultTitle = 'Selanga || Error Not Found Pages';

  document.title = to.meta.title ? `${to.meta.title} | ${defaultTitle}` : defaultTitle;
});

export default router;
