<script setup lang="ts">
import selangaLogo from '@/assets/images/brand/selanga-logo.png';
import { API_URL } from '@/config/config';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

type LoadingVariant = 'default' | 'administrator' | 'school';

const props = withDefaults(
  defineProps<{
    minDuration?: number;
    appName?: string;
    subLabel?: string;
    logo?: string;
    alt_logo?: string;
    variant?: LoadingVariant;
  }>(),
  {
    minDuration: 2000,
    appName: 'Sedang Memuat',
    subLabel: 'Harap Tunggu Sebentar',
    logo: '',
    alt_logo: '',
    variant: 'default',
  },
);

const isVisible = ref(true);
const isFadingOut = ref(false);
const percentage = ref(0);

let progressInterval: ReturnType<typeof setInterval> | null = null;
let finishTimeout: ReturnType<typeof setTimeout> | null = null;
let hideTimeout: ReturnType<typeof setTimeout> | null = null;
let isUnmounted = false;

const isAdministrator = computed(() => props.variant === 'administrator');
const hasSchoolLogo = computed(
  () =>
    props.variant !== 'administrator' &&
    Boolean(props.logo) &&
    !['default.webp', 'selanga.png', 'favicon.ico'].includes(props.logo),
);
const logoSrc = computed(() =>
  hasSchoolLogo.value ? `${API_URL}/public/sekolah/logo/${props.logo}` : selangaLogo,
);
const logoAlt = computed(() =>
  hasSchoolLogo.value
    ? props.alt_logo || `Logo ${props.appName}`
    : isAdministrator.value
      ? 'Logo Selanga'
      : 'Logo Selanga',
);
const statusLabel = computed(() => `Memuat ${props.appName}`);

const clearProgressInterval = () => {
  if (progressInterval) {
    clearInterval(progressInterval);
    progressInterval = null;
  }
};

const finishLoading = () => {
  if (isUnmounted || isFadingOut.value) return;

  clearProgressInterval();
  percentage.value = 100;
  isFadingOut.value = true;
  hideTimeout = setTimeout(() => {
    if (!isUnmounted) {
      isVisible.value = false;
    }
  }, 360);
};

onMounted(() => {
  progressInterval = setInterval(() => {
    if (percentage.value >= 96) {
      clearProgressInterval();
      return;
    }

    const increment = percentage.value > 80 ? 1 : Math.floor(Math.random() * 4) + 2;
    percentage.value = Math.min(percentage.value + increment, 96);
  }, 45);

  finishTimeout = setTimeout(finishLoading, Math.max(props.minDuration, 300));
});

onBeforeUnmount(() => {
  isUnmounted = true;
  clearProgressInterval();

  if (finishTimeout) clearTimeout(finishTimeout);
  if (hideTimeout) clearTimeout(hideTimeout);
  finishTimeout = null;
  hideTimeout = null;
});
</script>

<template>
  <Teleport to="body">
    <Transition name="loading">
      <div
        v-if="isVisible"
        :class="[
          isAdministrator ? 'administrator-loading' : 'tenant-loading',
          { 'fade-out': isFadingOut },
        ]"
        role="status"
        aria-live="polite"
        :aria-label="statusLabel"
      >
        <template v-if="isAdministrator">
          <div class="admin-grid" aria-hidden="true"></div>
          <div class="admin-glow admin-glow--cyan" aria-hidden="true"></div>
          <div class="admin-glow admin-glow--gold" aria-hidden="true"></div>
          <div class="admin-petal admin-petal--one" aria-hidden="true"></div>
          <div class="admin-petal admin-petal--two" aria-hidden="true"></div>

          <div class="admin-content">
            <div class="admin-logo-orbit" aria-hidden="true">
              <span class="orbit-ring"></span>
              <span class="orbit-petal orbit-petal--one"></span>
              <span class="orbit-petal orbit-petal--two"></span>
              <span class="orbit-petal orbit-petal--three"></span>
              <div class="admin-logo-surface">
                <img :src="logoSrc" :alt="logoAlt" />
              </div>
            </div>

            <p class="admin-eyebrow">Administrator Panel</p>
            <h1>{{ appName }}</h1>
            <p class="admin-status">Menyiapkan ruang kerja Anda</p>

            <div class="admin-progress">
              <div class="admin-progress-meta">
                <span>{{ subLabel }}</span>
                <span>{{ Math.round(percentage) }}%</span>
              </div>
              <div
                class="admin-progress-track"
                role="progressbar"
                aria-label="Indikator waktu tampilan"
                aria-valuemin="0"
                aria-valuemax="100"
                :aria-valuenow="Math.round(percentage)"
              >
                <span :style="{ width: `${percentage}%` }"></span>
              </div>
              <p>Indikator waktu tampilan</p>
            </div>
          </div>
        </template>

        <template v-else>
          <div class="tenant-logo-card">
            <img :src="logoSrc" :alt="logoAlt" />
          </div>
          <div class="tenant-copy">
            <h1>{{ appName }}</h1>
            <p>{{ subLabel }}</p>
          </div>
        </template>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.administrator-loading,
.tenant-loading {
  position: fixed;
  inset: 0;
  z-index: 9999;
  overflow: hidden;
  transition:
    opacity 0.35s ease,
    transform 0.35s ease;
}

.fade-out {
  opacity: 0;
  transform: scale(1.015);
  pointer-events: none;
}

.administrator-loading {
  --admin-navy: #082d78;
  --admin-navy-deep: #051e52;
  --admin-cyan: #04aeea;
  --admin-gold: #ffc928;

  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  color: #ffffff;
  background:
    radial-gradient(circle at 74% 18%, rgba(4, 174, 234, 0.24), transparent 24rem),
    linear-gradient(145deg, var(--admin-navy-deep), var(--admin-navy) 64%, #0648a2);
  font-family: 'Satoshi', sans-serif;
}

.admin-grid {
  position: absolute;
  inset: 0;
  opacity: 0.22;
  background-image:
    linear-gradient(rgba(4, 174, 234, 0.14) 1px, transparent 1px),
    linear-gradient(90deg, rgba(4, 174, 234, 0.14) 1px, transparent 1px);
  background-size: 34px 34px;
  mask-image: linear-gradient(to bottom, #000, transparent 92%);
}

.admin-glow {
  position: absolute;
  border-radius: 999px;
  filter: blur(85px);
}

.admin-glow--cyan {
  top: -12rem;
  right: -10rem;
  width: 32rem;
  height: 32rem;
  background: rgba(4, 174, 234, 0.22);
}

.admin-glow--gold {
  bottom: -13rem;
  left: -9rem;
  width: 28rem;
  height: 28rem;
  background: rgba(255, 201, 40, 0.1);
}

.admin-petal {
  position: absolute;
  width: 14rem;
  height: 5rem;
  border: 1px solid rgba(255, 201, 40, 0.15);
  border-radius: 68% 14% 62% 22%;
  background: linear-gradient(120deg, rgba(255, 201, 40, 0.08), transparent);
}

.admin-petal--one {
  top: 15%;
  left: -5rem;
  transform: rotate(-28deg);
}

.admin-petal--two {
  right: -5rem;
  bottom: 14%;
  transform: rotate(154deg);
}

.admin-content {
  position: relative;
  z-index: 1;
  display: flex;
  width: min(430px, 100%);
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.admin-logo-orbit {
  position: relative;
  display: flex;
  width: 174px;
  height: 174px;
  align-items: center;
  justify-content: center;
  margin-bottom: 1.6rem;
}

.orbit-ring {
  position: absolute;
  inset: 0;
  border: 1px solid rgba(4, 174, 234, 0.24);
  border-radius: 999px;
  background: radial-gradient(circle, rgba(4, 174, 234, 0.1), transparent 68%);
  box-shadow:
    0 0 0 18px rgba(4, 174, 234, 0.035),
    0 0 55px rgba(4, 174, 234, 0.17);
  animation: orbit-pulse 3s ease-in-out infinite;
}

.orbit-petal {
  position: absolute;
  width: 3.1rem;
  height: 1.15rem;
  border-radius: 65% 16% 58% 22%;
  background: linear-gradient(120deg, rgba(255, 201, 40, 0.5), rgba(4, 174, 234, 0.18));
}

.orbit-petal--one {
  top: 16px;
  right: 18px;
  transform: rotate(-38deg);
}

.orbit-petal--two {
  bottom: 20px;
  left: 14px;
  transform: rotate(145deg);
}

.orbit-petal--three {
  right: 8px;
  bottom: 44px;
  width: 1.7rem;
  height: 0.75rem;
  transform: rotate(70deg);
}

.admin-logo-surface {
  position: relative;
  z-index: 1;
  display: flex;
  width: 104px;
  height: 104px;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(4, 174, 234, 0.28);
  border-radius: 2rem;
  background: rgba(5, 30, 82, 0.46);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 20px 45px rgba(5, 30, 82, 0.32);
  backdrop-filter: blur(14px);
}

.admin-logo-surface img {
  width: 74px;
  height: 74px;
  object-fit: contain;
  filter: drop-shadow(0 5px 12px rgba(5, 30, 82, 0.32));
}

.admin-eyebrow {
  color: #b8efff;
  font-size: 0.66rem;
  font-weight: 900;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}

.admin-content h1 {
  margin-top: 0.45rem;
  color: #ffffff;
  font-size: clamp(2.2rem, 6vw, 3rem);
  font-weight: 900;
  line-height: 1;
  letter-spacing: -0.035em;
}

.admin-status {
  margin-top: 0.75rem;
  color: rgba(239, 248, 255, 0.68);
  font-size: 0.94rem;
  font-weight: 500;
}

.admin-progress {
  width: min(280px, 82vw);
  margin-top: 2rem;
}

.admin-progress-meta {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.55rem;
  color: rgba(255, 255, 255, 0.74);
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.admin-progress-track {
  height: 4px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.13);
}

.admin-progress-track span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--admin-cyan), #8de6ff 54%, var(--admin-gold));
  box-shadow: 0 0 14px rgba(4, 174, 234, 0.38);
  transition: width 0.15s ease;
}

.admin-progress > p {
  margin-top: 0.65rem;
  color: rgba(184, 239, 255, 0.42);
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.tenant-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #ffffff;
  font-family: 'Satoshi', sans-serif;
}

.tenant-logo-card {
  display: flex;
  width: 7rem;
  height: 7rem;
  align-items: center;
  justify-content: center;
  margin-bottom: 1.5rem;
  border: 1px solid #f1f5f9;
  border-radius: 1rem;
  background: #ffffff;
  box-shadow: 0 15px 35px rgba(7, 91, 203, 0.1);
}

.tenant-logo-card img {
  width: 3rem;
  height: 3rem;
  object-fit: contain;
  animation: tenant-pulse 1.8s ease-in-out infinite;
}

.tenant-copy {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.tenant-copy h1 {
  color: #0f2155;
  font-size: 1.15rem;
  font-weight: 900;
}

.tenant-copy p {
  color: #2563eb;
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.3em;
  text-transform: uppercase;
}

@keyframes orbit-pulse {
  0%,
  100% {
    transform: scale(1);
    opacity: 0.86;
  }
  50% {
    transform: scale(1.035);
    opacity: 1;
  }
}

@keyframes tenant-pulse {
  0%,
  100% {
    opacity: 0.72;
  }
  50% {
    opacity: 1;
  }
}

@media (max-width: 480px) {
  .administrator-loading {
    padding: 1rem;
  }

  .admin-logo-orbit {
    width: 148px;
    height: 148px;
  }

  .admin-logo-surface {
    width: 92px;
    height: 92px;
    border-radius: 1.7rem;
  }

  .admin-logo-surface img {
    width: 66px;
    height: 66px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .administrator-loading *,
  .tenant-loading * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }

  .orbit-ring,
  .tenant-logo-card img {
    animation: none;
  }

  .fade-out {
    transform: none;
  }
}
</style>
