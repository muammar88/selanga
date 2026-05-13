<script setup lang="ts">
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { pengaturanUmumService } from '@/service/sekolah/pengaturan_umum';
import { onMounted, ref } from 'vue';
import DangerButton from '../../../components/Button/DangerButton.vue';
import DeleteIcon from '../../../components/Icons/DeleteIcon.vue';

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();
const { showConfirmDialog, confirmTitle, confirmMessage, displayConfirmation, confirm, cancel } =
  useConfirmation();

interface PrestasiItem {
  icon: string;
  title: string;
  desc: string;
  year: string;
}

const prestasi = ref<PrestasiItem[]>([]);
const isLoading = ref(false);
const isSaving = ref(false);
const deleteIndex = ref<number | null>(null);

const showFormModal = ref(false);
const editIndex = ref<number | null>(null);
const form = ref<PrestasiItem>({ icon: '🏅', title: '', desc: '', year: '' });

const fetchData = async () => {
  isLoading.value = true;
  try {
    const res = await pengaturanUmumService.get();
    prestasi.value = res?.data?.meta?.prestasi ?? [];
  } catch {
    displayNotification('Gagal memuat data prestasi', 'error');
  } finally {
    isLoading.value = false;
  }
};

const openAdd = () => {
  editIndex.value = null;
  form.value = { icon: '🏅', title: '', desc: '', year: new Date().getFullYear().toString() };
  showFormModal.value = true;
};

const openEdit = (idx: number) => {
  editIndex.value = idx;
  form.value = { ...prestasi.value[idx] };
  showFormModal.value = true;
};

const handleSave = async () => {
  if (!form.value.title.trim()) {
    displayNotification('Judul prestasi tidak boleh kosong', 'error');
    return;
  }
  isSaving.value = true;
  try {
    const updated = [...prestasi.value];
    if (editIndex.value !== null) {
      updated[editIndex.value] = { ...form.value };
    } else {
      updated.push({ ...form.value });
    }
    await pengaturanUmumService.updateMeta({ prestasi: updated });
    prestasi.value = updated;
    showFormModal.value = false;
    displayNotification(
      editIndex.value !== null ? 'Prestasi berhasil diperbarui' : 'Prestasi berhasil ditambahkan',
      'success',
    );
  } catch {
    displayNotification('Gagal menyimpan prestasi', 'error');
  } finally {
    isSaving.value = false;
  }
};

const handleDelete = (idx: number) => {
  deleteIndex.value = idx;
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus prestasi <strong>${prestasi.value[idx].title}</strong>?`,
    async () => {
      const updated = prestasi.value.filter((_, i) => i !== deleteIndex.value);
      try {
        await pengaturanUmumService.updateMeta({ prestasi: updated });
        prestasi.value = updated;
        displayNotification('Prestasi berhasil dihapus', 'success');
      } catch {
        displayNotification('Gagal menghapus prestasi', 'error');
      }
    },
  );
};

onMounted(fetchData);
</script>

<template>
  <div class="px-8 py-6">
    <!-- Header -->
    <div class="mb-8 flex items-center justify-between">
      <div>
        <h1
          class="text-3xl text-[#0f2155] dark:text-white mb-2 uppercase tracking-tight font-semibold"
        >
          Daftar Prestasi
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Kelola pencapaian dan prestasi unggulan sekolah
        </p>
      </div>
      <button
        @click="openAdd"
        class="flex items-center gap-2 px-4 py-2.5 bg-[#0f2155] text-white text-sm font-semibold rounded-xl hover:bg-[#1a3478] transition-all shadow-md"
      >
        <font-awesome-icon icon="fa-solid fa-plus" class="text-xs" />
        Tambah Prestasi
      </button>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="flex justify-center py-20 text-gray-400">
      <font-awesome-icon icon="fa-solid fa-spinner" class="animate-spin text-2xl" />
    </div>

    <!-- Empty State -->
    <div
      v-else-if="prestasi.length === 0"
      class="text-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm"
    >
      <div class="text-5xl mb-4">🏅</div>
      <p class="text-gray-700 font-semibold">Belum ada prestasi</p>
      <p class="text-gray-400 text-sm mt-1">
        Klik tombol "Tambah Prestasi" untuk menambahkan pencapaian sekolah.
      </p>
    </div>

    <!-- Grid -->
    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <div
        v-for="(item, idx) in prestasi"
        :key="idx"
        class="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-all group"
      >
        <div class="flex items-start justify-between mb-3">
          <div class="text-4xl">{{ item.icon || '🏅' }}</div>
          <div class="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              @click="openEdit(idx)"
              class="w-8 h-8 flex items-center justify-center rounded-lg bg-amber-50 text-amber-500 hover:bg-amber-100 transition-colors"
              title="Edit"
            >
              <font-awesome-icon icon="fa-solid fa-pen" class="text-xs" />
            </button>
            <DangerButton @click="handleDelete(idx)"><DeleteIcon></DeleteIcon> </DangerButton>
          </div>
        </div>
        <h3 class="font-bold text-gray-800 text-sm mb-1">{{ item.title }}</h3>
        <p class="text-gray-500 text-xs leading-relaxed mb-2">{{ item.desc }}</p>
        <span
          class="inline-block bg-blue-50 text-blue-600 text-[10px] font-bold px-2.5 py-1 rounded-full"
        >
          🗓 {{ item.year || 'Terbaru' }}
        </span>
      </div>
    </div>

    <!-- Form Modal -->
    <div
      v-if="showFormModal"
      class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
      @click.self="showFormModal = false"
    >
      <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-fadeIn">
        <h2 class="text-lg font-bold text-gray-800 mb-5">
          {{ editIndex !== null ? 'Edit Prestasi' : 'Tambah Prestasi' }}
        </h2>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-semibold text-gray-700 mb-1">Emoji/Icon</label>
            <input
              v-model="form.icon"
              type="text"
              placeholder="🏅"
              class="w-full rounded-xl border border-gray-200 py-2.5 px-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition"
            />
          </div>
          <div>
            <label class="block text-sm font-semibold text-gray-700 mb-1">
              Judul Prestasi <span class="text-red-500">*</span>
            </label>
            <input
              v-model="form.title"
              type="text"
              placeholder="Contoh: Juara 1 OSN Matematika"
              class="w-full rounded-xl border border-gray-200 py-2.5 px-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition"
            />
          </div>
          <div>
            <label class="block text-sm font-semibold text-gray-700 mb-1">Deskripsi</label>
            <textarea
              v-model="form.desc"
              rows="2"
              placeholder="Deskripsi singkat prestasi..."
              class="w-full rounded-xl border border-gray-200 py-2.5 px-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition resize-none"
            ></textarea>
          </div>
          <div>
            <label class="block text-sm font-semibold text-gray-700 mb-1">Tahun</label>
            <input
              v-model="form.year"
              type="text"
              placeholder="2024"
              class="w-full rounded-xl border border-gray-200 py-2.5 px-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition"
            />
          </div>
        </div>
        <div class="flex justify-end gap-3 mt-6">
          <button
            @click="showFormModal = false"
            class="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition"
          >
            Batal
          </button>
          <button
            @click="handleSave"
            :disabled="isSaving"
            class="px-5 py-2 text-sm font-semibold bg-[#0f2155] text-white rounded-xl hover:bg-[#1a3478] transition disabled:opacity-60"
          >
            <font-awesome-icon
              v-if="isSaving"
              icon="fa-solid fa-spinner"
              class="animate-spin mr-1"
            />
            {{ isSaving ? 'Menyimpan...' : 'Simpan' }}
          </button>
        </div>
      </div>
    </div>

    <Notification
      :show-notification="showNotification"
      :notification-type="notificationType"
      :notification-message-html="notificationMessage"
      @close="hideNotification"
    />
    <Confirmation
      :show-confirm-dialog="showConfirmDialog"
      :confirm-title="confirmTitle"
      :confirm-message="confirmMessage"
    >
      <button
        @click="cancel"
        class="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        Batal
      </button>
      <button
        @click="confirm"
        class="rounded-md px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700"
      >
        Hapus
      </button>
    </Confirmation>
  </div>
</template>

<style scoped>
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: scale(0.97);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
.animate-fadeIn {
  animation: fadeIn 0.2s ease-out;
}
</style>
