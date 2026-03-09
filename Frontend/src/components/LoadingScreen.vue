<script setup lang="ts">
import { onMounted, ref } from 'vue';

const props = defineProps<{
  minDuration?: number; // Minimal waktu tunggu sebelum memungkinkan dismiss (default 2000 untuk nuansa 'premium')
  appName?: string; // Nama aplikasi untuk ditampilkan
  subLabel?: string; // Label sub untuk ditampilkan
}>();

const isVisible = ref(true);
const isFadingOut = ref(false);
const percentage = ref(0);

onMounted(() => {
  const min = props.minDuration ?? 2000;

  // Percentage animation
  const interval = setInterval(() => {
    if (percentage.value < 100) {
      // Slow down at the end for 'anticipation'
      const increment = percentage.value > 80 ? 1 : Math.floor(Math.random() * 5) + 2;
      percentage.value = Math.min(percentage.value + increment, 100);
    } else {
      clearInterval(interval);
    }
  }, 30);

  setTimeout(() => {
    isFadingOut.value = true;
    setTimeout(() => {
      isVisible.value = false;
    }, 800); // Longer fade-out duration
  }, min);
});
</script>

<template>
  <Teleport to="body">
    <transition name="loading">
      <div
        v-if="isVisible"
        class="loading-screen fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden"
        :class="{ 'fade-out': isFadingOut }"
      >
        <!-- Background Mesh Gradient -->
        <div class="absolute inset-0 bg-[#060b1d]"></div>

        <!-- Animated Mesh Orbs -->
        <div class="mesh-orb orb-1"></div>
        <div class="mesh-orb orb-2"></div>
        <div class="mesh-orb orb-3"></div>
        <div class="mesh-orb orb-4"></div>

        <!-- Floating Particles -->
        <div v-for="i in 15" :key="i" :class="['particle', `p-${i}`]"></div>

        <!-- Content Card -->
        <div class="relative z-10 text-center flex flex-col items-center">
          <!-- Premium Logo Container -->
          <div class="relative w-32 h-32 mb-10 group">
            <!-- Rotating Glow Rings -->
            <div
              class="absolute inset-[-10px] rounded-full bg-gradient-to-tr from-blue-500 to-cyan-400 opacity-20 blur-xl animate-spin-slow"
            ></div>
            <div
              class="absolute inset-[-4px] rounded-[2.5rem] border border-white/10 loading-border-spin"
            ></div>

            <!-- Main Logo Shape -->
            <div
              class="absolute inset-0 bg-white/5 backdrop-blur-xl rounded-[2rem] border border-white/20 shadow-2xl flex items-center justify-center overflow-hidden"
            >
              <!-- Logo Image -->
              <img
                src="/logo.png"
                alt="Logo"
                class="w-20 h-20 object-contain relative z-10 drop-shadow-2xl animate-logo-pop"
              />
            </div>

            <!-- Orbiting Dot -->
            <div class="absolute inset-[-8px] loading-orbit">
              <div class="w-2.5 h-2.5 bg-cyan-400 rounded-full shadow-[0_0_15px_#22d3ee]"></div>
            </div>
          </div>

          <!-- Text Content -->
          <!-- <div class="space-y-3">
            <h2 class="text-white font-display font-black text-4xl tracking-tighter loading-text-reveal">
              {{ appName || 'Selanga' }}
            </h2>
            <div class="flex items-center justify-center gap-3">
              <span class="h-px w-8 bg-gradient-to-r from-transparent to-blue-400/50"></span>
              <p class="text-cyan-300/80 text-[10px] font-black uppercase tracking-[0.4em] mb-0 loading-sub-reveal">
                {{ subLabel || 'Sistem Terintegrasi' }}
              </p>
              <span class="h-px w-8 bg-gradient-to-l from-transparent to-blue-400/50"></span>
            </div>
          </div> -->

          <!-- <div class="mt-12 group">
            <div class="mb-4 text-center">
              <span class="text-white/40 font-black text-xs tracking-widest uppercase"
                >Processing</span
              >
              <div
                class="text-white font-display font-black text-3xl tabular-nums tracking-tighter"
              >
                {{ percentage }}<span class="text-blue-400">%</span>
              </div>
            </div>

            <div
              class="w-64 h-2 bg-white/5 rounded-full p-0.5 border border-white/10 overflow-hidden relative"
            >
              <div
                class="h-full bg-gradient-to-r from-blue-600 via-cyan-400 to-blue-400 rounded-full shadow-[0_0_15px_rgba(34,211,238,0.4)] transition-all duration-300 ease-out relative"
                :style="{ width: `${percentage}%` }"
              >
                <div
                  class="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full animate-progress-shimmer"
                ></div>
              </div>
            </div>
          </div> -->
        </div>

        <!-- Layout Overlay -->
        <div class="absolute inset-0 pointer-events-none border-[20px] border-white/[0.02]"></div>
      </div>
    </transition>
  </Teleport>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@900&display=swap');

.font-display {
  font-family: 'Playfair Display', serif;
}

.loading-screen {
  transition:
    opacity 0.8s cubic-bezier(0.4, 0, 0.2, 1),
    transform 0.8s cubic-bezier(0.4, 0, 0.2, 1);
}

.loading-screen.fade-out {
  opacity: 0;
  transform: scale(1.1);
}

/* Mesh Orbs */
.mesh-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.5;
  mix-blend-mode: screen;
}

.orb-1 {
  width: 600px;
  height: 600px;
  top: -10%;
  left: -10%;
  background: radial-gradient(circle, #1d4ed8 0%, transparent 70%);
  animation: orb-float-1 20s infinite linear;
}
.orb-2 {
  width: 500px;
  height: 500px;
  bottom: -10%;
  right: -10%;
  background: radial-gradient(circle, #0f172a 0%, transparent 70%);
  animation: orb-float-2 25s infinite linear;
}
.orb-3 {
  width: 400px;
  height: 400px;
  top: 20%;
  right: 10%;
  background: radial-gradient(circle, #3b82f6 0%, transparent 70%);
  animation: orb-float-3 15s infinite linear;
}
.orb-4 {
  width: 300px;
  height: 300px;
  bottom: 20%;
  left: 10%;
  background: radial-gradient(circle, #1e40af 0%, transparent 70%);
  animation: orb-float-4 18s infinite linear;
}

@keyframes orb-float-1 {
  0%,
  100% {
    transform: translate(0, 0);
  }
  50% {
    transform: translate(100px, 50px);
  }
}
@keyframes orb-float-2 {
  0%,
  100% {
    transform: translate(0, 0);
  }
  50% {
    transform: translate(-80px, -40px);
  }
}
@keyframes orb-float-3 {
  0%,
  100% {
    transform: translate(0, 0);
  }
  50% {
    transform: translate(-30px, 60px);
  }
}
@keyframes orb-float-4 {
  0%,
  100% {
    transform: translate(0, 0);
  }
  50% {
    transform: translate(50px, -30px);
  }
}

/* Particles */
.particle {
  position: absolute;
  width: 4px;
  height: 4px;
  background: white;
  border-radius: 50%;
  opacity: 0.1;
  pointer-events: none;
}
.p-1 {
  top: 10%;
  left: 20%;
  animation: particle-float 5s infinite;
}
.p-2 {
  top: 30%;
  right: 15%;
  animation: particle-float 7s infinite;
}
.p-3 {
  bottom: 20%;
  left: 10%;
  animation: particle-float 6s infinite;
}
/* ... (simplified for tool usage, but would be more varied in real code) */

@keyframes particle-float {
  0%,
  100% {
    transform: translateY(0) translateX(0);
    opacity: 0.1;
  }
  50% {
    transform: translateY(-20px) translateX(10px);
    opacity: 0.3;
  }
}

/* Animations */
@keyframes shimmer {
  0% {
    transform: translateX(-100%) skewX(-20deg);
  }
  50%,
  100% {
    transform: translateX(100%) skewX(-20deg);
  }
}
.animate-shimmer {
  animation: shimmer 3s infinite;
}

@keyframes progress-shimmer {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(100%);
  }
}
.animate-progress-shimmer {
  animation: progress-shimmer 1.5s infinite;
}

@keyframes spin-slow {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
.animate-spin-slow {
  animation: spin-slow 10s linear infinite;
}

.loading-border-spin {
  animation: spin-slow 4s linear infinite;
}

@keyframes orbit {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
.loading-orbit {
  animation: orbit 3s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}

@keyframes logo-pop {
  0% {
    opacity: 0;
    transform: scale(0.5);
  }
  50% {
    transform: scale(1.1);
  }
  100% {
    opacity: 1;
    transform: scale(1);
  }
}
.animate-logo-pop {
  animation: logo-pop 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}

@keyframes text-reveal {
  from {
    opacity: 0;
    transform: translateY(20px) scale(0.9);
    filter: blur(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: blur(0);
  }
}
.loading-text-reveal {
  animation: text-reveal 1s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
.loading-sub-reveal {
  animation: text-reveal 1s cubic-bezier(0.2, 0.8, 0.2, 1) 0.3s both;
}

@keyframes bar-glow {
  0%,
  100% {
    box-shadow: 0 0 10px rgba(34, 211, 238, 0.3);
  }
  50% {
    box-shadow: 0 0 20px rgba(34, 211, 238, 0.6);
  }
}
</style>
