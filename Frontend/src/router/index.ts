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

import { createRouter, createWebHistory } from 'vue-router';
import axios from 'axios';

/**
 * =========================================================
 * View Imports
 * =========================================================
 */

/* Administrator */
import LoginAdminView from '@/views/LoginAdminView.vue';
// import LandingPageAdminView from '@/modules/Administrator/LandingPageAdminView/LandingPageAdminView.vue';
import LandingPageAdminView from '@/views/LandingPageAdminView.vue';
import AdministratorPageView from '@/views/AdministratorView.vue';

/* Sekolah */
import LandingPageSekolahView from '@/views/LandingPageSekolahView.vue';
import LoginSekolahView from '@/views/LoginSekolahView.vue';
import DashboardSekolahView from '@/views/DashboardSekolahView.vue';

/* Absensi */
import LoginAbsensiSekolahView from '@/views/LoginAbsensiSekolahView.vue';
import AbsensiSekolahView from '@/views/AbsensiSekolahView.vue';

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
        title: 'Aplikasi Administrator',
        description:
          'Platform administrasi untuk mengelola data mustahik dan muzaki secara transparan dan efisien.',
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
        title: 'Login Area || Aplikasi Administrator',
        description:
          'Akses panel administrator untuk mengelola data mustahik, muzaki, verifikasi, dan laporan zakat.',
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
        title: 'Administrator Area',
        requiresAuth: true,
        authType: 'administrator',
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
      component: LandingPageSekolahView,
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
      meta: {
        title: 'Absensi Sekolah',
        requiresAuth: true,
        authType: 'absensi',
      },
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
    } catch (error) {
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

export default router;
