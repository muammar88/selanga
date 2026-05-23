<template>
  <section id="jadwal" class="py-16 md:py-[72px] bg-sma-abu-terang">
    <div class="max-w-[1200px] mx-auto px-4 md:px-6">

      <div class="mb-10">
        <span class="flex items-center gap-1.5 text-[11px] font-bold tracking-[2px] uppercase text-sma-biru-muda mb-2">
          <IconCalendar class="w-3.5 h-3.5" /> Kalender PPDB
        </span>
        <h2 class="font-bold text-sma-teks" style="font-size:clamp(22px,3vw,32px)">
          Jadwal <span class="text-sma-biru">Pelaksanaan</span>
        </h2>
        <p class="text-sma-teks-abu text-sm leading-relaxed mt-2 max-w-lg">
          Perhatikan setiap tahapan jadwal agar tidak tertinggal proses pendaftaran.
        </p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">

        <!-- Zonasi & Afirmasi -->
        <div class="bg-white rounded-2xl overflow-hidden shadow-card">
          <div class="flex items-center gap-3 px-5 py-4 text-white"
               style="background:linear-gradient(90deg,#0d4f82,#1a7abf)">
            <IconFlag class="text-xl" />
            <h3 class="font-bold text-sm">Jalur Zonasi &amp; Afirmasi</h3>
          </div>
          <div>
            <div v-for="(row, i) in jadwalZonasi" :key="i"
                 class="flex items-center justify-between px-5 py-3.5 gap-3"
                 :class="i < jadwalZonasi.length - 1 ? 'border-b border-sma-abu' : ''">
              <span class="text-[13px] font-medium text-sma-teks flex-1">{{ row.kegiatan }}</span>
              <span class="text-[12px] font-semibold text-white px-3 py-1 rounded-lg whitespace-nowrap"
                    :class="{
                      'bg-sma-teks-abu':   row.type === 'muted',
                      'bg-sma-aksen':  row.type === 'accent',
                      'bg-sma-biru': !row.type,
                    }">
                {{ row.tgl }}
              </span>
            </div>
          </div>
        </div>

        <!-- Prestasi -->
        <div class="bg-white rounded-2xl overflow-hidden shadow-card">
          <div class="flex items-center gap-3 px-5 py-4 text-white"
               style="background:linear-gradient(90deg,#a05200,#f07b1a)">
            <IconTrophy class="text-xl" />
            <h3 class="font-bold text-sm">Jalur Prestasi</h3>
          </div>
          <div>
            <div v-for="(row, i) in jadwalPrestasi" :key="i"
                 class="flex items-center justify-between px-5 py-3.5 gap-3"
                 :class="i < jadwalPrestasi.length - 1 ? 'border-b border-sma-abu' : ''">
              <span class="text-[13px] font-medium text-sma-teks flex-1">{{ row.kegiatan }}</span>
              <span class="text-[12px] font-semibold text-white px-3 py-1 rounded-lg whitespace-nowrap"
                    :class="{
                      'bg-sma-teks-abu':   row.type === 'muted',
                      'bg-sma-aksen':  row.type === 'accent',
                      'bg-sma-biru': !row.type,
                    }">
                {{ row.tgl }}
              </span>
            </div>
          </div>
        </div>

      </div>

      <!-- Note -->
      <div class="mt-5 flex items-start gap-3 bg-sma-biru/[0.06] border border-sma-biru/20 rounded-xl px-5 py-4">
        <IconInfoCircle class="text-sma-biru text-lg shrink-0 mt-0.5" />
        <p class="text-sm text-sma-teks-abu leading-relaxed">
          <strong class="text-sma-teks">Catatan:</strong> Jadwal dapat berubah sewaktu-waktu mengikuti kebijakan Dinas Pendidikan Kabupaten Aceh Barat.
          Pantau terus website resmi sekolah dan akun media sosial kami untuk informasi terbaru.
        </p>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { usePpdbData } from './usePpdbData'
import { IconFlag, IconTrophy, IconInfoCircle, IconCalendar } from '@tabler/icons-vue'

const { ppdbData } = usePpdbData()

const jadwalZonasi = computed(() => {
  if (!ppdbData.value) return []
  // Find zonasi and afirmasi jalur IDs (often they share schedule, or just Zonasi)
  const zonasiId = ppdbData.value.ppdbJalur?.find(j => j.name.toLowerCase().includes('zonasi'))?.id
  return ppdbData.value.ppdbJadwal?.filter(j => j.jalur_id === zonasiId) || []
})

const jadwalPrestasi = computed(() => {
  if (!ppdbData.value) return []
  const prestasiId = ppdbData.value.ppdbJalur?.find(j => j.name.toLowerCase().includes('prestasi'))?.id
  return ppdbData.value.ppdbJadwal?.filter(j => j.jalur_id === prestasiId) || []
})
</script>
