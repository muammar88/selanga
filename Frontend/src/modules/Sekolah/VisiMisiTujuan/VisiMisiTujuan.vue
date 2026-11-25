<script setup lang="ts">
import { IconLoader2, IconDeviceFloppy } from '@tabler/icons-vue';

import { useNotification } from '@/composables/useNotification';
import { onMounted, ref } from 'vue';
import { visiMisiTujuanService } from '@/service/sekolah/visi_misi_tujuan';

// Components
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import DangerButton from '@/components/Button/DangerButton.vue';
import PrimaryButtonLight from '@/components/Button/PrimaryButtonLight.vue';
import DeleteIcon from '@/components/Icons/DeleteIcon.vue';
import IconPlus from '@/components/Icons/IconPlus.vue';

const { displayNotification } = useNotification();

const form = ref({
  visi: '',
  misi: [''],
  tujuan: [''],
});

const addMisi = () => form.value.misi.push('');
const removeMisi = (index: number) => form.value.misi.splice(index, 1);

const addTujuan = () => form.value.tujuan.push('');
const removeTujuan = (index: number) => form.value.tujuan.splice(index, 1);

const isLoading = ref(false);
const isSubmitting = ref(false);

const fetchData = async () => {
  isLoading.value = true;
  try {
    const response = await visiMisiTujuanService.get();
    if (response && response.data) {
      const data = response.data;
      form.value.visi = data.visi || '';

      if (Array.isArray(data.misi)) {
        form.value.misi = data.misi.length ? data.misi : [''];
      } else {
        form.value.misi = data.misi ? [data.misi] : [''];
      }

      if (Array.isArray(data.tujuan)) {
        form.value.tujuan = data.tujuan.length ? data.tujuan : [''];
      } else {
        form.value.tujuan = data.tujuan ? [data.tujuan] : [''];
      }
    }
  } catch (error) {
    console.error('Gagal memuat data visi, misi, dan tujuan:', error);
    displayNotification('Gagal memuat data visi, misi, dan tujuan', 'error');
  } finally {
    isLoading.value = false;
  }
};

const handleSubmit = async () => {
  isSubmitting.value = true;
  try {
    await visiMisiTujuanService.update(form.value);
    displayNotification('Visi, Misi, dan Tujuan berhasil diperbarui', 'success');
    fetchData();
  } catch (error: any) {
    console.error('Gagal memperbarui visi, misi, dan tujuan:', error);
    const errMessage = error.response?.data?.message || 'Gagal memperbarui visi, misi, dan tujuan';
    displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
  } finally {
    isSubmitting.value = false;
  }
};

onMounted(() => {
  fetchData();
});
</script>

<template>
  <div class="px-8 py-6">
    <!-- Header -->
    <div class="mb-10 flex items-center justify-between">
      <div>
        <h1
          class="text-3xl font-black school-theme-accent dark:text-white mb-2 uppercase tracking-tight font-semibold"
        >
          Visi, Misi & Tujuan
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Manajemen Visi, Misi, dan Tujuan Sekolah
        </p>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="flex justify-center items-center py-24">
      <LoadingSpinner />
    </div>

    <!-- Form Section -->
    <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div class="lg:col-span-2 space-y-6">
        <div
          class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm transition hover:shadow-md"
        >
          <div class="flex items-center gap-3 mb-5">
            <div
              class="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold"
            >
              1
            </div>
            <h2 class="text-lg font-bold text-gray-800">Konten Visi, Misi & Tujuan</h2>
          </div>
          <div class="space-y-4">
            <div class="space-y-1">
              <label class="block text-sm font-bold text-gray-700">Visi</label>
              <textarea
                v-model="form.visi"
                rows="4"
                placeholder="Masukkan visi sekolah..."
                class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition outline-none resize-y"
              ></textarea>
            </div>
            <div class="space-y-3">
              <div class="flex items-center justify-between">
                <label class="block text-sm font-bold text-gray-700">Misi</label>
                <PrimaryButtonLight @click="addMisi" class="text-xs py-1.5 px-3">
                  <IconPlus class="mr-1 w-3 h-3" /> Tambah Misi
                </PrimaryButtonLight>
              </div>
              <div
                v-for="(item, index) in form.misi"
                :key="'misi-' + index"
                class="flex items-center gap-2"
              >
                <input
                  type="text"
                  v-model="form.misi[index]"
                  :placeholder="'Misi ' + (index + 1)"
                  class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition outline-none"
                />
                <DangerButton v-if="form.misi.length > 1" @click="removeMisi(index)" title="Hapus">
                  <DeleteIcon />
                </DangerButton>
              </div>
            </div>

            <div class="space-y-3">
              <div class="flex items-center justify-between">
                <label class="block text-sm font-bold text-gray-700">Tujuan</label>
                <PrimaryButtonLight @click="addTujuan" class="text-xs py-1.5 px-3">
                  <IconPlus class="mr-1 w-3 h-3" /> Tambah Tujuan
                </PrimaryButtonLight>
              </div>
              <div
                v-for="(item, index) in form.tujuan"
                :key="'tujuan-' + index"
                class="flex items-center gap-2"
              >
                <input
                  type="text"
                  v-model="form.tujuan[index]"
                  :placeholder="'Tujuan ' + (index + 1)"
                  class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition outline-none"
                />
                <DangerButton
                  v-if="form.tujuan.length > 1"
                  @click="removeTujuan(index)"
                  title="Hapus"
                >
                  <DeleteIcon />
                </DangerButton>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="space-y-6">
        <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm sticky top-6">
          <h3 class="font-bold text-gray-800 mb-2">Simpan Perubahan</h3>
          <p class="text-xs text-gray-500 mb-6 leading-relaxed">
            Pastikan visi, misi, dan tujuan sudah diisi dengan benar sebelum menyimpan.
          </p>

          <button
            @click="handleSubmit"
            :disabled="isSubmitting"
            class="school-theme-primary-action w-full py-3 px-4 font-bold rounded-xl transition flex items-center justify-center gap-2 shadow-sm"
          >
            <IconLoader2 v-if="isSubmitting" class="animate-spin" />
            <IconDeviceFloppy v-else />
            <span>{{ isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan' }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
