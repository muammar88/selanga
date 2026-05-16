<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useSekolahStore } from '@/stores/sekolahStore';
import { LandingService } from '@/service/public/landing';
import Topbar from './components/TopBar.vue';
import HeaderNav from './components/HeaderNav.vue';
import FooterSection from './components/FooterSection.vue';
import FullScreenLoader from '@/components/Loader/FullScreenLoader.vue';
import { 
  IconPhone, 
  IconMail, 
  IconMapPin, 
  IconClock, 
  IconBrandWhatsapp, 
  IconBrandFacebook, 
  IconBrandInstagram, 
  IconBrandYoutube,
  IconSend
} from '@tabler/icons-vue';

const sekolahStore = useSekolahStore();
const uuid = sekolahStore.uuid;
const landingData = ref<any>(null);
const isPageLoading = ref(true);

const form = ref({
  name: '',
  email: '',
  subject: '',
  message: ''
});

const isSubmitting = ref(false);

const handleSubmit = async () => {
  isSubmitting.value = true;
  // Simulai pengiriman pesan
  setTimeout(() => {
    alert('Pesan Anda telah terkirim! Terima kasih telah menghubungi kami.');
    form.value = { name: '', email: '', subject: '', message: '' };
    isSubmitting.value = false;
  }, 1500);
};

onMounted(async () => {
  try {
    const res = await LandingService.getLandingData(uuid);
    landingData.value = res.data;
  } catch (err) {
    console.error('Gagal mengambil data landing page:', err);
  } finally {
    isPageLoading.value = false;
  }
});
</script>

<template>
  <FullScreenLoader :show="isPageLoading" />
  
  <div v-if="landingData" class="font-poppins text-sma-teks bg-white overflow-x-hidden min-h-screen flex flex-col">
    <Topbar :sekolah="landingData.sekolah" />
    <HeaderNav :sekolah="landingData.sekolah" :ppdb="landingData.ppdb" />
    
    <main class="flex-1">
      <!-- Hero Section -->
      <section class="relative py-20 bg-sma-biru-tua overflow-hidden">
        <!-- Decorative elements -->
        <div class="absolute top-0 right-0 w-96 h-96 bg-sma-aksen/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
        <div class="absolute bottom-0 left-0 w-64 h-64 bg-sma-biru/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>
        
        <div class="max-w-[1200px] mx-auto px-6 relative z-10 text-center">
          <h1 class="text-4xl md:text-5xl font-black text-white mb-6">Hubungi Kami</h1>
          <p class="text-white/70 max-w-2xl mx-auto text-lg">
            Ada pertanyaan atau butuh bantuan? Tim kami siap membantu Anda. Silakan hubungi kami melalui formulir di bawah ini atau melalui kontak resmi sekolah.
          </p>
        </div>
      </section>

      <!-- Contact Content -->
      <section class="py-20 -mt-10">
        <div class="max-w-[1200px] mx-auto px-6">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-12">
            
            <!-- Contact Info -->
            <div class="lg:col-span-5 space-y-8">
              <div class="bg-white p-8 rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100">
                <h2 class="text-2xl font-bold text-sma-biru-tua mb-8">Informasi Kontak</h2>
                
                <div class="space-y-6">
                  <div class="flex items-start gap-4">
                    <div class="w-12 h-12 bg-sma-biru/10 rounded-2xl flex items-center justify-center text-sma-biru shrink-0">
                      <IconMapPin class="w-6 h-6" />
                    </div>
                    <div>
                      <h3 class="font-bold text-gray-900">Alamat Sekolah</h3>
                      <p class="text-gray-600 leading-relaxed mt-1">
                        {{ landingData.sekolah?.meta?.contact?.address || landingData.sekolah?.alamat || 'Alamat belum diatur' }}
                        <span v-if="landingData.sekolah?.kabupaten_kota">, {{ landingData.sekolah.kabupaten_kota }}</span>
                      </p>
                    </div>
                  </div>

                  <div class="flex items-start gap-4">
                    <div class="w-12 h-12 bg-sma-aksen/10 rounded-2xl flex items-center justify-center text-sma-aksen shrink-0">
                      <IconPhone class="w-6 h-6" />
                    </div>
                    <div>
                      <h3 class="font-bold text-gray-900">Telepon / WhatsApp</h3>
                      <p class="text-gray-600 mt-1">{{ landingData.sekolah?.meta?.contact?.phone || '-' }}</p>
                      <p v-if="landingData.sekolah?.meta?.contact?.whatsapp" class="text-gray-600">{{ landingData.sekolah.meta.contact.whatsapp }} (WA)</p>
                    </div>
                  </div>

                  <div class="flex items-start gap-4">
                    <div class="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600 shrink-0">
                      <IconMail class="w-6 h-6" />
                    </div>
                    <div>
                      <h3 class="font-bold text-gray-900">Email Resmi</h3>
                      <p class="text-gray-600 mt-1">{{ landingData.sekolah?.meta?.contact?.email || '-' }}</p>
                    </div>
                  </div>

                  <div class="flex items-start gap-4">
                    <div class="w-12 h-12 bg-green-100 rounded-2xl flex items-center justify-center text-green-600 shrink-0">
                      <IconClock class="w-6 h-6" />
                    </div>
                    <div>
                      <h3 class="font-bold text-gray-900">Jam Operasional</h3>
                      <p class="text-gray-600 mt-1">Senin - Jumat: 07:30 - 16:00</p>
                      <p class="text-gray-600">Sabtu: 08:00 - 13:00</p>
                    </div>
                  </div>
                </div>

                <!-- Sosmed -->
                <div class="mt-12 pt-8 border-t border-gray-100">
                  <h3 class="font-bold text-gray-900 mb-4">Media Sosial</h3>
                  <div class="flex gap-4">
                    <a v-if="landingData.sekolah?.meta?.sosmed?.facebook" :href="landingData.sekolah.meta.sosmed.facebook" target="_blank" class="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center text-gray-600 hover:bg-sma-biru hover:text-white transition-all">
                      <IconBrandFacebook class="w-5 h-5" />
                    </a>
                    <a v-if="landingData.sekolah?.meta?.sosmed?.instagram" :href="landingData.sekolah.meta.sosmed.instagram" target="_blank" class="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center text-gray-600 hover:bg-pink-600 hover:text-white transition-all">
                      <IconBrandInstagram class="w-5 h-5" />
                    </a>
                    <a v-if="landingData.sekolah?.meta?.sosmed?.youtube" :href="landingData.sekolah.meta.sosmed.youtube" target="_blank" class="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center text-gray-600 hover:bg-red-600 hover:text-white transition-all">
                      <IconBrandYoutube class="w-5 h-5" />
                    </a>
                    <a v-if="landingData.sekolah?.meta?.contact?.whatsapp" :href="'https://wa.me/' + landingData.sekolah.meta.contact.whatsapp" target="_blank" class="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center text-gray-600 hover:bg-green-600 hover:text-white transition-all">
                      <IconBrandWhatsapp class="w-5 h-5" />
                    </a>
                  </div>
                </div>
              </div>

              <!-- Map Section -->
              <div class="bg-gray-200 h-64 rounded-3xl overflow-hidden relative group shadow-lg">
                <div v-if="landingData.sekolah?.meta?.contact?.map_url || (landingData.sekolah?.latitude && landingData.sekolah?.longitude)" class="w-full h-full">
                   <iframe 
                    :src="landingData.sekolah?.meta?.contact?.map_url || `https://maps.google.com/maps?q=${landingData.sekolah?.latitude},${landingData.sekolah?.longitude}&t=&z=15&ie=UTF8&iwloc=&output=embed`" 
                    width="100%" 
                    height="100%" 
                    style="border:0;" 
                    allowfullscreen="" 
                    loading="lazy"
                  ></iframe>
                </div>
                <div v-else class="w-full h-full flex flex-col items-center justify-center text-gray-400 bg-gray-100 p-8 text-center">
                  <IconMapPin class="w-12 h-12 mb-3 opacity-20" />
                  <p class="text-sm font-medium">Peta belum tersedia.<br>Silakan hubungi sekolah untuk petunjuk arah.</p>
                </div>
              </div>
            </div>

            <!-- Contact Form -->
            <div class="lg:col-span-7">
              <div class="bg-white p-8 md:p-12 rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100 h-full">
                <div class="mb-10">
                  <h2 class="text-3xl font-bold text-sma-biru-tua mb-4">Kirim Pesan</h2>
                  <p class="text-gray-500">Gunakan formulir ini untuk mengirimkan saran, kritik, atau pertanyaan langsung ke pihak sekolah.</p>
                </div>

                <form @submit.prevent="handleSubmit" class="space-y-6">
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div class="space-y-2">
                      <label class="text-sm font-bold text-gray-700 ml-1">Nama Lengkap</label>
                      <input 
                        v-model="form.name"
                        type="text" 
                        required
                        placeholder="Masukkan nama Anda"
                        class="w-full px-5 py-4 rounded-2xl bg-gray-50 border-gray-100 focus:bg-white focus:border-sma-biru focus:ring-4 focus:ring-sma-biru/10 transition-all outline-none"
                      >
                    </div>
                    <div class="space-y-2">
                      <label class="text-sm font-bold text-gray-700 ml-1">Alamat Email</label>
                      <input 
                        v-model="form.email"
                        type="email" 
                        required
                        placeholder="Contoh: nama@email.com"
                        class="w-full px-5 py-4 rounded-2xl bg-gray-50 border-gray-100 focus:bg-white focus:border-sma-biru focus:ring-4 focus:ring-sma-biru/10 transition-all outline-none"
                      >
                    </div>
                  </div>

                  <div class="space-y-2">
                    <label class="text-sm font-bold text-gray-700 ml-1">Subjek</label>
                    <input 
                      v-model="form.subject"
                      type="text" 
                      required
                      placeholder="Apa topik pesan Anda?"
                      class="w-full px-5 py-4 rounded-2xl bg-gray-50 border-gray-100 focus:bg-white focus:border-sma-biru focus:ring-4 focus:ring-sma-biru/10 transition-all outline-none"
                    >
                  </div>

                  <div class="space-y-2">
                    <label class="text-sm font-bold text-gray-700 ml-1">Pesan Anda</label>
                    <textarea 
                      v-model="form.message"
                      rows="6" 
                      required
                      placeholder="Tuliskan pesan Anda secara detail di sini..."
                      class="w-full px-5 py-4 rounded-2xl bg-gray-50 border-gray-100 focus:bg-white focus:border-sma-biru focus:ring-4 focus:ring-sma-biru/10 transition-all outline-none resize-none"
                    ></textarea>
                  </div>

                  <button 
                    type="submit" 
                    :disabled="isSubmitting"
                    class="w-full md:w-auto px-10 py-4 bg-sma-biru text-white font-bold rounded-2xl shadow-lg shadow-sma-biru/30 hover:bg-sma-biru-tua hover:-translate-y-1 transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:translate-y-0"
                  >
                    <IconSend v-if="!isSubmitting" class="w-5 h-5" />
                    <span v-if="isSubmitting" class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    {{ isSubmitting ? 'Mengirim...' : 'Kirim Pesan Sekarang' }}
                  </button>
                </form>
              </div>
            </div>

          </div>
        </div>
      </section>
    </main>

    <FooterSection
      :sekolah="landingData?.sekolah"
      :sosmed="landingData?.sekolah?.meta?.sosmed"
    />
  </div>
</template>

<style scoped>
/* Transisi input */
input::placeholder, textarea::placeholder {
  color: #9ca3af;
  font-size: 0.95rem;
}
</style>
