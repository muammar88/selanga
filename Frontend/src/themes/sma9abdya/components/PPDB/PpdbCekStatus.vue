<script setup>
import { ref } from 'vue';
import { usePpdbData } from './usePpdbData';
import { IconSearch, IconAlertCircle, IconCheck, IconX, IconClock } from '@tabler/icons-vue';
import api from '@/service/api_sekolah';

const { ppdbData, isRegistrationOpen } = usePpdbData();

const form = ref({
  nem: '',
});

const isChecking = ref(false);
const checkResult = ref(null);
const checkError = ref('');

const handleCheck = async () => {
  if (!form.value.nem) return;

  isChecking.value = true;
  checkResult.value = null;
  checkError.value = '';

  try {
    const payload = {
      sekolah_id: ppdbData.value.sekolah_id,
      ppdb_id: ppdbData.value.id,
      nem: form.value.nem,
    };
    const response = await api.post('/public/ppdb/check-status', payload);
    if (response.data && response.data.data) {
      checkResult.value = response.data.data;
    }
  } catch (error) {
    checkError.value = error.response?.data?.message || 'Terjadi kesalahan saat memeriksa status.';
  } finally {
    isChecking.value = false;
  }
};

const resetCheck = () => {
  checkResult.value = null;
  checkError.value = '';
  form.value.nem = '';
};
</script>

<template>
  <section
    v-if="isRegistrationOpen"
    id="cek-status"
    class="py-20 md:py-32 relative overflow-hidden bg-gradient-to-br from-white to-sma-abu-terang/50"
  >
    <!-- Background Decorators -->
    <div
      class="absolute top-0 right-0 -mt-20 -mr-20 w-80 h-80 bg-sma-biru/5 rounded-full blur-3xl pointer-events-none"
    ></div>
    <div
      class="absolute bottom-0 left-0 -mb-20 -ml-20 w-80 h-80 bg-sma-aksen/5 rounded-full blur-3xl pointer-events-none"
    ></div>

    <div class="max-w-[700px] mx-auto px-4 md:px-6 relative z-10">
      <div class="text-center mb-12">
        <span
          class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-sma-biru/10 text-sma-biru text-xs font-bold tracking-widest uppercase mb-4 shadow-sm border border-sma-biru/20"
        >
          <IconSearch class="w-4 h-4" /> Pantau Hasil
        </span>
        <h2
          class="font-extrabold text-sma-teks tracking-tight"
          style="font-size: clamp(28px, 4vw, 42px)"
        >
          Cek
          <span class="text-transparent bg-clip-text bg-gradient-to-r from-sma-biru to-[#3aaee0]"
            >Status Pendaftaran</span
          >
        </h2>
        <p class="text-sma-teks-abu text-base leading-relaxed mt-4 max-w-lg mx-auto">
          Masukkan NEM / Nilai Ujian yang Anda gunakan saat mendaftar untuk melihat status kelulusan
          Anda secara real-time.
        </p>
      </div>

      <div
        class="bg-white/80 backdrop-blur-xl rounded-3xl p-8 md:p-12 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.1)] border border-white relative overflow-hidden group"
      >
        <!-- Glowing border effect on hover -->
        <div
          class="absolute inset-0 bg-gradient-to-r from-sma-biru/10 to-sma-aksen/10 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"
        ></div>

        <!-- Form Cek -->
        <form v-if="!checkResult" @submit.prevent="handleCheck" class="relative z-10">
          <div
            v-if="checkError"
            class="mb-6 p-4 bg-red-50/80 backdrop-blur-sm border border-red-100 rounded-2xl flex items-start gap-3 animate-[fadeIn_0.3s_ease-out]"
          >
            <IconAlertCircle class="text-red-500 shrink-0 w-5 h-5 mt-0.5" />
            <p class="text-sm text-red-700 font-medium">{{ checkError }}</p>
          </div>

          <div
            class="relative max-w-xl mx-auto shadow-sm rounded-2xl overflow-hidden bg-white border-2 border-gray-100 focus-within:border-sma-biru focus-within:shadow-md transition-all duration-300"
          >
            <div class="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
              <IconSearch
                class="text-gray-400 w-6 h-6 peer-focus:text-sma-biru transition-colors"
              />
            </div>
            <label for="ppdb-nem-check" class="sr-only">NEM atau nilai ujian pendaftar</label>
            <input
              id="ppdb-nem-check"
              v-model="form.nem"
              type="text"
              required
              autocomplete="off"
              class="peer block w-full pl-14 pr-32 md:pr-40 py-5 bg-transparent border-none text-gray-800 focus:ring-0 text-base md:text-lg font-medium placeholder-gray-400 outline-none"
              placeholder="Ketik Nomor NEM Anda..."
            />
            <button
              type="submit"
              :disabled="isChecking"
              :aria-label="isChecking ? 'Sedang memeriksa status' : 'Periksa status pendaftaran'"
              class="absolute right-2 bottom-2 top-2 bg-gradient-to-r from-sma-biru to-[#3aaee0] hover:from-[#156096] hover:to-sma-biru text-white rounded-xl px-4 md:px-6 font-bold text-sm md:text-base transition-all shadow-md flex items-center gap-2 disabled:opacity-70 disabled:grayscale"
            >
              <template v-if="!isChecking"> Cek Sekarang </template>
              <template v-else>
                <div
                  class="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin"
                ></div>
              </template>
            </button>
          </div>
        </form>

        <!-- Result -->
        <div v-else class="text-center py-6 relative z-10 animate-[fadeIn_0.5s_ease-out]">
          <div v-if="checkResult.status_lulus === 'lulus'" class="mb-6">
            <div class="relative w-24 h-24 mx-auto mb-6">
              <div class="absolute inset-0 bg-green-200 rounded-full animate-ping opacity-30"></div>
              <div
                class="relative w-full h-full bg-gradient-to-br from-green-100 to-green-50 text-green-500 rounded-full flex items-center justify-center shadow-lg border-4 border-white"
              >
                <IconCheck class="w-12 h-12 drop-shadow-sm" />
              </div>
            </div>
            <h3 class="text-3xl font-extrabold text-gray-800 mb-2">Selamat, Anda Lulus!</h3>
            <p class="text-gray-600 text-lg">
              Anda diterima melalui
              <strong class="text-sma-biru">Jalur {{ checkResult.jalur }}</strong
              >.
            </p>
          </div>

          <div v-else-if="checkResult.status_lulus === 'tidak_lulus'" class="mb-6">
            <div
              class="w-24 h-24 bg-gradient-to-br from-red-100 to-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg border-4 border-white"
            >
              <IconX class="w-12 h-12" />
            </div>
            <h3 class="text-3xl font-extrabold text-gray-800 mb-2">Mohon Maaf</h3>
            <p class="text-gray-600 text-lg">Anda dinyatakan tidak lulus pada seleksi kali ini.</p>
          </div>

          <div v-else class="mb-6">
            <div
              class="w-24 h-24 bg-gradient-to-br from-orange-100 to-orange-50 text-orange-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg border-4 border-white"
            >
              <IconClock class="w-12 h-12" />
            </div>
            <h3 class="text-3xl font-extrabold text-gray-800 mb-2">Sedang Diproses</h3>
            <p class="text-gray-600 text-lg">Pendaftaran Anda sedang diverifikasi oleh panitia.</p>
          </div>

          <div class="mt-10 pt-8 border-t border-gray-100 flex flex-col items-center">
            <div
              class="text-sm font-medium text-gray-500 mb-6 bg-gray-50 px-6 py-3 rounded-full border border-gray-100"
            >
              Pendaftar:
              <strong class="text-gray-900 text-base ml-1">{{ checkResult.name }}</strong>
            </div>
            <button
              @click="resetCheck"
              class="text-sma-biru hover:text-white hover:bg-sma-biru px-6 py-2.5 rounded-full text-sm font-bold transition-colors border border-sma-biru"
            >
              &larr; Cek Nomor Lainnya
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
