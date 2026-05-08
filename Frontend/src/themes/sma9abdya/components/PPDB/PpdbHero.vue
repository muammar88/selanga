<template>
  <section class="relative overflow-hidden py-16 md:py-20"
           style="background:linear-gradient(135deg,#0d4f82 0%,#1a7abf 55%,#3aaee0 100%)">

    <!-- Dot pattern overlay -->
    <div class="absolute inset-0 opacity-[0.04]"
         style="background-image:radial-gradient(#fff 1px,transparent 1px);background-size:28px 28px" />

    <!-- Blob decorations -->
    <div class="absolute -top-28 -right-20 w-96 h-96 rounded-full opacity-10 bg-white" />
    <div class="absolute bottom-[-80px] left-[5%] w-64 h-64 rounded-full opacity-10 bg-white" />

    <div class="max-w-[1200px] mx-auto px-4 md:px-6 relative z-10">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-center">

        <!-- Left: Text -->
        <div>
          <!-- Badge -->
          <div class="inline-flex items-center gap-2 text-white text-xs font-semibold px-4 py-1.5 rounded-full mb-5"
               style="background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.25);backdrop-filter:blur(4px)">
            <i class="ti ti-calendar-event text-sm" />
            Tahun Ajaran 2025/2026
          </div>

          <h1 class="font-extrabold text-white leading-tight mb-4"
              style="font-size:clamp(26px,3.8vw,46px)">
            Penerimaan Peserta<br>
            <span style="color:#f5a94a">Didik Baru</span>
          </h1>

          <p class="text-white/75 text-sm md:text-base leading-relaxed mb-8 max-w-md">
            SMAN 1 Selanga membuka pendaftaran siswa baru untuk Tahun Ajaran 2025/2026.
            Bergabunglah bersama ribuan alumni berprestasi kami.
          </p>

          <div class="flex flex-wrap gap-3">
            <a href="#daftar"
               class="inline-flex items-center gap-2 font-bold text-sm px-7 py-3.5 rounded-full text-white transition-all hover:-translate-y-0.5 no-underline"
               style="background:#f07b1a;box-shadow:0 4px 16px rgba(240,123,26,0.45)">
              <i class="ti ti-pencil" /> Daftar Sekarang
            </a>
            <a href="#jalur"
               class="inline-flex items-center gap-2 font-semibold text-sm px-7 py-3.5 rounded-full text-white transition-all hover:bg-white/15 no-underline"
               style="border:2px solid rgba(255,255,255,0.5)">
              <i class="ti ti-info-circle" /> Info Selengkapnya
            </a>
          </div>

          <!-- Stats row -->
          <div class="grid grid-cols-3 gap-3 mt-10">
            <div v-for="s in stats" :key="s.lbl"
                 class="text-center rounded-xl py-3"
                 style="background:rgba(255,255,255,0.12)">
              <div class="font-extrabold text-xl" style="color:#f5a94a">{{ s.val }}</div>
              <div class="text-white/60 text-[11px] mt-0.5">{{ s.lbl }}</div>
            </div>
          </div>
        </div>

        <!-- Right: Countdown -->
        <div class="rounded-2xl p-6 md:p-8"
             style="background:rgba(255,255,255,0.13);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,0.22)">
          <div class="text-white/70 text-xs font-bold tracking-widest uppercase text-center mb-5">
            ⏳ Penutupan Pendaftaran dalam
          </div>

          <div class="grid grid-cols-4 gap-2 md:gap-3 mb-6">
            <div v-for="(c, i) in countdown" :key="i"
                 class="rounded-xl py-3 text-center"
                 style="background:rgba(255,255,255,0.18)">
              <div class="font-extrabold text-white leading-none" style="font-size:clamp(22px,3vw,32px)">
                {{ c.val }}
              </div>
              <div class="text-white/60 text-[10px] uppercase tracking-wide mt-1">{{ c.lbl }}</div>
            </div>
          </div>

          <!-- Info cards -->
          <div class="space-y-3">
            <div class="flex items-center gap-3 rounded-xl p-3.5"
                 style="background:rgba(255,255,255,0.1)">
              <div class="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-base"
                   style="background:rgba(240,123,26,0.35)">📋</div>
              <div>
                <div class="text-white text-xs font-semibold">Total Kuota Tersedia</div>
                <div class="text-white/55 text-[11px]">360 kursi untuk 3 jalur penerimaan</div>
              </div>
            </div>
            <div class="flex items-center gap-3 rounded-xl p-3.5"
                 style="background:rgba(255,255,255,0.1)">
              <div class="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-base"
                   style="background:rgba(240,123,26,0.35)">🎓</div>
              <div>
                <div class="text-white text-xs font-semibold">Akreditasi A — Unggul</div>
                <div class="text-white/55 text-[11px]">Diakui oleh BAN-SM selama 3 periode</div>
              </div>
            </div>
            <div class="flex items-center gap-3 rounded-xl p-3.5"
                 style="background:rgba(255,255,255,0.1)">
              <div class="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-base"
                   style="background:rgba(240,123,26,0.35)">💰</div>
              <div>
                <div class="text-white text-xs font-semibold">Pendaftaran Gratis</div>
                <div class="text-white/55 text-[11px]">Tidak ada biaya pendaftaran apapun</div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const stats = [
  { val: '360', lbl: 'Kuota Total'  },
  { val: '3',   lbl: 'Jalur Masuk' },
  { val: 'A',   lbl: 'Akreditasi'  },
]

const deadline = new Date()
deadline.setDate(deadline.getDate() + 45)
deadline.setHours(deadline.getHours() + 12, 30, 0, 0)

const countdown = ref([
  { val: '45', lbl: 'Hari'   },
  { val: '12', lbl: 'Jam'    },
  { val: '30', lbl: 'Menit'  },
  { val: '00', lbl: 'Detik'  },
])

function pad (n) { return String(n).padStart(2, '0') }

function tick () {
  const diff = deadline - new Date()
  if (diff <= 0) return
  countdown.value = [
    { val: pad(Math.floor(diff / 86400000)),          lbl: 'Hari'  },
    { val: pad(Math.floor((diff % 86400000) / 3600000)), lbl: 'Jam'   },
    { val: pad(Math.floor((diff % 3600000) / 60000)), lbl: 'Menit' },
    { val: pad(Math.floor((diff % 60000) / 1000)),    lbl: 'Detik' },
  ]
}

let timer
onMounted(() => { tick(); timer = setInterval(tick, 1000) })
onUnmounted(() => clearInterval(timer))
</script>
