<script setup>
import { ref, reactive, computed } from 'vue';
import { usePpdbData } from './usePpdbData';
import {
  IconCheck,
  IconArrowRight,
  IconSchool,
  IconHome,
  IconTrophy,
  IconHeart,
  IconUpload,
} from '@tabler/icons-vue';
import BaseModal from '@/components/Modal/Form.vue';
import api from '@/service/api_sekolah';

const { ppdbData, isRegistrationOpen, isRegistrationEnded, isRegistrationNotStarted } =
  usePpdbData();

const showModal = ref(false);
const selectedJalur = ref(null);
const isSubmitting = ref(false);
const submitSuccess = ref(false);
const submitError = ref('');
const fileError = ref('');
const fileInput = ref(null);

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const MAX_FILES = 10;
const ALLOWED_FILE_TYPES = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
};

const formData = reactive({
  name: '',
  nem: '',
  phone: '',
  address: '',
  asal_sekolah: '',
  files: null,
});

const validateFiles = (files) => {
  if (files.length > MAX_FILES) {
    return `Maksimal ${MAX_FILES} berkas.`;
  }

  for (const file of files) {
    if (file.size > MAX_FILE_SIZE) {
      return `Berkas ${file.name} melebihi 2 MiB.`;
    }

    const lastDot = file.name.lastIndexOf('.');
    const extension = lastDot > 0 ? file.name.slice(lastDot + 1).toLowerCase() : '';
    const expectedMime = ALLOWED_FILE_TYPES[extension];
    if (!expectedMime || file.type.toLowerCase() !== expectedMime) {
      return 'Gunakan PDF, JPEG, atau PNG yang valid.';
    }
  }

  return '';
};

const handleFileChange = (event) => {
  const files = Array.from(event.target.files || []);
  const error = validateFiles(files);

  fileError.value = error;
  formData.files = error ? [] : files;

  if (error) {
    event.target.value = '';
  }
};

const openRegistrationModal = (jalur) => {
  selectedJalur.value = jalur;
  formData.name = '';
  formData.nem = '';
  formData.phone = '';
  formData.address = '';
  formData.asal_sekolah = '';
  formData.files = null;
  submitSuccess.value = false;
  submitError.value = '';
  fileError.value = '';
  if (fileInput.value) fileInput.value.value = '';
  showModal.value = true;
};

const closeModal = () => {
  showModal.value = false;
};

const submitRegistration = async () => {
  const selectedFiles = Array.from(formData.files || []);
  const error = validateFiles(selectedFiles);
  if (error) {
    fileError.value = error;
    formData.files = [];
    if (fileInput.value) fileInput.value.value = '';
    return;
  }

  isSubmitting.value = true;
  submitError.value = '';
  submitSuccess.value = false;
  fileError.value = '';

  try {
    const payload = new FormData();
    payload.append('sekolah_id', ppdbData.value.sekolah_id);
    payload.append('ppdb_id', ppdbData.value.id);
    payload.append('ppdb_jalur_id', selectedJalur.value.id);
    payload.append('name', formData.name);
    payload.append('nem', formData.nem);

    const dataObj = {
      phone: formData.phone,
      address: formData.address,
      asal_sekolah: formData.asal_sekolah,
    };
    payload.append('data', JSON.stringify(dataObj));

    if (formData.files && formData.files.length > 0) {
      for (let i = 0; i < formData.files.length; i++) {
        payload.append('berkas_syarat', formData.files[i]);
      }
    }

    const response = await api.post('/public/ppdb/register', payload, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    if (response.data) {
      submitSuccess.value = true;
      setTimeout(() => {
        closeModal();
      }, 2500);
    }
  } catch (error) {
    submitError.value = error.response?.data?.message || 'Gagal mendaftar. Silakan coba lagi.';
  } finally {
    isSubmitting.value = false;
  }
};

const getIconComponent = (iconStr) => {
  if (iconStr === '🏠') return IconHome;
  if (iconStr === '🏆') return IconTrophy;
  if (iconStr === '💛') return IconHeart;
  return null;
};

const jalurList = computed(() => {
  return (
    ppdbData.value?.ppdbJalur?.map((j) => ({
      id: j.id,
      tag: j.tag,
      tagType: j.tag_type,
      icon: j.icon,
      title: j.name,
      desc: j.description,
      syarat: j.syarat?.map((s) => s.description) || [],
      kuota: j.kuota,
      persen: j.persen,
      featured: j.featured,
    })) || []
  );
});
</script>

<template>
  <section id="jalur" class="py-16 md:py-[72px] bg-sma-abu-terang">
    <div class="max-w-[1200px] mx-auto px-4 md:px-6">
      <!-- Header -->
      <div class="mb-10">
        <span
          class="flex items-center gap-1.5 text-[11px] font-bold tracking-[2px] uppercase text-sma-biru-muda mb-2"
        >
          <IconSchool class="w-3.5 h-3.5" /> Jalur Penerimaan
        </span>
        <h2 class="font-bold text-sma-teks" style="font-size: clamp(22px, 3vw, 32px)">
          Pilih <span class="text-sma-biru">Jalur Masuk</span> Anda
        </h2>
        <p class="text-sma-teks-abu text-sm leading-relaxed mt-2 max-w-lg">
          Terdapat {{ jalurList.length }} jalur penerimaan. Pastikan Anda memenuhi syarat sebelum
          mendaftar.
        </p>
      </div>

      <!-- Cards -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div
          v-for="j in jalurList"
          :key="j.id"
          class="rounded-2xl p-6 border-2 transition-all duration-300 relative overflow-hidden group hover:-translate-y-1 hover:shadow-card"
          :class="
            j.featured
              ? 'border-sma-aksen bg-gradient-to-br from-orange-50 to-white'
              : 'border-sma-abu bg-white hover:border-sma-biru-muda'
          "
        >
          <!-- Top accent bar -->
          <div
            class="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
            :style="
              j.featured
                ? 'background:linear-gradient(90deg,#f07b1a,#f5a94a)'
                : 'background:linear-gradient(90deg,#1a7abf,#3aaee0)'
            "
          />

          <!-- Tag -->
          <span
            class="inline-block text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wide mb-4"
            :class="j.featured ? 'bg-sma-aksen/10 text-sma-aksen' : 'bg-sma-biru/10 text-sma-biru'"
          >
            {{ j.tag }}
          </span>

          <div class="mb-3" :class="j.featured ? 'text-sma-aksen' : 'text-sma-biru'">
            <component
              v-if="getIconComponent(j.icon)"
              :is="getIconComponent(j.icon)"
              class="w-10 h-10"
            />
            <span v-else class="text-4xl">{{ j.icon }}</span>
          </div>
          <h3 class="font-bold text-[17px] text-sma-teks mb-2">{{ j.title }}</h3>
          <p class="text-sma-teks-abu text-[13px] leading-relaxed mb-4">{{ j.desc }}</p>

          <!-- Syarat list -->
          <ul class="space-y-2 mb-5">
            <li
              v-for="s in j.syarat"
              :key="s"
              class="flex items-start gap-2 text-[12.5px] text-sma-teks-abu"
            >
              <IconCheck
                class="mt-0.5 shrink-0"
                :class="j.featured ? 'text-sma-aksen' : 'text-sma-biru'"
              />
              {{ s }}
            </li>
          </ul>

          <!-- Kuota -->
          <div
            class="flex items-center justify-between px-4 py-3 rounded-xl bg-sma-abu-terang text-sm"
          >
            <div>
              <span
                class="font-extrabold text-xl"
                :class="j.featured ? 'text-sma-aksen' : 'text-sma-biru'"
              >
                {{ j.kuota }}
              </span>
              <div class="text-sma-teks-abu text-[11px] mt-0.5">Kursi Tersedia</div>
            </div>
            <span class="font-bold text-sma-teks-abu text-xs">{{ j.persen }} Kuota</span>
          </div>

          <!-- CTA -->
          <template v-if="isRegistrationOpen">
            <button
              @click="openRegistrationModal(j)"
              class="mt-4 flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-[13px] font-semibold transition-all"
              :class="
                j.featured
                  ? 'bg-sma-aksen text-white hover:bg-sma-aksen-muda'
                  : 'bg-sma-biru/10 text-sma-biru hover:bg-sma-biru hover:text-white'
              "
            >
              Daftar Jalur Ini <IconArrowRight class="text-sm" />
            </button>
          </template>
          <template v-else>
            <div
              class="mt-4 flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-[13px] font-semibold text-sma-teks-abu bg-sma-abu-terang cursor-not-allowed"
            >
              {{
                isRegistrationEnded
                  ? 'Pendaftaran Sudah Ditutup'
                  : isRegistrationNotStarted
                    ? 'Pendaftaran Belum Dibuka'
                    : 'Pendaftaran Tidak Tersedia'
              }}
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- Registration Modal -->
    <BaseModal
      :show="showModal"
      :title="`Pendaftaran - ${selectedJalur?.title || 'Jalur'}`"
      size="max-w-lg"
      submitLabel="Daftar Sekarang"
      cancelLabel="Batal"
      :loading="isSubmitting"
      :hideFooter="submitSuccess"
      @close="closeModal"
      @cancel="closeModal"
      @submit="submitRegistration"
    >
      <div v-if="submitSuccess" class="text-center py-8">
        <div
          class="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4"
        >
          <IconCheck class="w-8 h-8" />
        </div>
        <h3 class="text-xl font-bold text-gray-800 mb-2">Pendaftaran Berhasil!</h3>
        <p class="text-gray-600">Data Anda telah kami terima dan sedang dalam proses verifikasi.</p>
      </div>

      <div v-else class="space-y-4">
        <div v-if="submitError" class="p-3 bg-red-50 text-red-600 rounded-lg text-sm mb-4">
          {{ submitError }}
        </div>

        <div class="bg-blue-50/50 p-4 rounded-xl border border-blue-100 mb-4">
          <p class="text-sm text-blue-800">
            Pastikan Anda telah memenuhi syarat untuk mendaftar melalui jalur
            <strong>{{ selectedJalur?.title }}</strong
            >.
          </p>
        </div>

        <div>
          <label for="ppdb-name" class="block text-sm font-medium text-gray-700 mb-1"
            >Nama Lengkap</label
          >
          <input
            id="ppdb-name"
            v-model="formData.name"
            type="text"
            required
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sma-biru focus:border-sma-biru transition-colors"
            placeholder="Masukkan nama lengkap Anda"
          />
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label for="ppdb-nem" class="block text-sm font-medium text-gray-700 mb-1"
              >NEM / Nilai Ujian</label
            >
            <input
              id="ppdb-nem"
              v-model="formData.nem"
              type="text"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sma-biru focus:border-sma-biru transition-colors"
              placeholder="Masukkan NEM"
            />
          </div>
          <div>
            <label for="ppdb-phone" class="block text-sm font-medium text-gray-700 mb-1"
              >No. HP / WA</label
            >
            <input
              id="ppdb-phone"
              v-model="formData.phone"
              type="text"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sma-biru focus:border-sma-biru transition-colors"
              placeholder="08..."
            />
          </div>
        </div>

        <div>
          <label for="ppdb-school" class="block text-sm font-medium text-gray-700 mb-1"
            >Asal Sekolah</label
          >
          <input
            id="ppdb-school"
            v-model="formData.asal_sekolah"
            type="text"
            required
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sma-biru focus:border-sma-biru transition-colors"
            placeholder="SMP / MTs asal"
          />
        </div>

        <div>
          <label for="ppdb-address" class="block text-sm font-medium text-gray-700 mb-1"
            >Alamat Lengkap</label
          >
          <textarea
            id="ppdb-address"
            v-model="formData.address"
            rows="2"
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sma-biru focus:border-sma-biru transition-colors"
            placeholder="Masukkan alamat lengkap"
          ></textarea>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1"
            >Upload Berkas Persyaratan (Opsional)</label
          >
          <div
            class="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:bg-gray-50 transition-colors"
          >
            <input
              ref="fileInput"
              type="file"
              id="berkas"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              :aria-invalid="Boolean(fileError)"
              aria-describedby="berkas-help berkas-error"
              @change="handleFileChange"
              class="hidden"
            />
            <label for="berkas" class="cursor-pointer flex flex-col items-center justify-center">
              <IconUpload class="w-6 h-6 text-gray-400 mb-2" />
              <span class="text-sm text-sma-biru font-medium">Pilih File</span>
              <span id="berkas-help" class="text-xs text-gray-500 mt-1">
                PDF, JPG, PNG. Maksimal 2 MiB per file dan 10 file.
              </span>
            </label>
            <p
              v-if="fileError"
              id="berkas-error"
              role="alert"
              aria-live="polite"
              class="mt-2 text-xs text-red-600"
            >
              {{ fileError }}
            </p>
            <div
              v-if="formData.files && formData.files.length"
              class="mt-2 text-xs text-green-600 font-medium"
            >
              {{ formData.files.length }} file terpilih
            </div>
          </div>
        </div>
      </div>
    </BaseModal>
  </section>
</template>
