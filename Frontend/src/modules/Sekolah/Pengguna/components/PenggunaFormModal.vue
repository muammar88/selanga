<script setup lang="ts">
import * as Icons from '@tabler/icons-vue';

import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import InputText from '@/components/Form/InputText.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { penggunaService } from '@/service/sekolah/pengguna';
import { grupService } from '@/service/sekolah/grup';
import { pegawaiService } from '@/service/sekolah/pegawai';
import { get_main_data } from '@/service/sekolah';
import { ref, watch, computed } from 'vue';

const props = defineProps<{
  show: boolean;
  mode: 'add' | 'edit';
  initialData: any | null;
  loading: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const errors = ref<Record<string, string>>({});
const isLoading = ref(false);

const availablePegawai = ref<any[]>([]);
const availableGrup = ref<any[]>([]);
const availableMenus = ref<any[]>([]); // Detailed menu metadata
const getIcon = (iconName: string) => {
  if (!iconName) return Icons.IconQuestionMark;
  const pascalName =
    'Icon' +
    iconName
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join('');
  return (Icons as any)[pascalName] || Icons.IconQuestionMark;
};

// Lifecycle
const selectedGrupAccess = ref<any>(null);

const defaultForm = () => ({
  pegawai_id: '' as number | '',
  group_id: '' as number | '',
  access: {
    tabs: {} as Record<number, { read: boolean; create: boolean; update: boolean; delete: boolean }>,
  },
});

const form = ref(defaultForm());

const selectedPegawaiData = computed(() => {
  if (!form.value.pegawai_id) return null;
  return availablePegawai.value.find((p) => p.id === Number(form.value.pegawai_id));
});

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
  selectedGrupAccess.value = null;
};

const loadDependencies = async () => {
  try {
    const [pegawaiRes, grupRes, mainRes] = await Promise.all([
      pegawaiService.getAll('', 1000, 1),
      grupService.getAll('', 1000, 1),
      get_main_data(),
    ]);
    availablePegawai.value = pegawaiRes.data.list || [];
    availableGrup.value = grupRes.data.list || [];
    availableMenus.value = mainRes.data.menus || [];
  } catch (error) {
    console.error('Gagal mengambil dependensi data:', error);
  }
};

const loadGrupAccessConfig = async (groupId: number) => {
  if (!groupId) {
    selectedGrupAccess.value = null;
    return;
  }
  try {
    const res = await grupService.getById(groupId);
    selectedGrupAccess.value = res.data.access || { menus: [], submenus: [], tabs: [] };
    
    // Initialize tab access obj if empty
    if (!selectedGrupAccess.value.tabs) selectedGrupAccess.value.tabs = [];
    
    const tabsAccess = form.value.access.tabs || {};
    
    // Map existing grup tabs into the form if not already present
    selectedGrupAccess.value.tabs.forEach((tabId: number) => {
      if (!tabsAccess[tabId]) {
        tabsAccess[tabId] = { read: true, create: false, update: false, delete: false };
      }
    });
    
    // remove config for tabs no longer in grup
    Object.keys(tabsAccess).forEach((tId) => {
      if (!selectedGrupAccess.value.tabs.includes(Number(tId))) {
        delete tabsAccess[Number(tId)];
      }
    });

    form.value.access.tabs = tabsAccess;
  } catch (err) {
    console.error('Gagal memuat akses grup');
  }
};

const loadFormData = async () => {
  isLoading.value = true;
  await loadDependencies();

  if (props.mode === 'edit' && props.initialData) {
    try {
      const response = await penggunaService.getById(props.initialData.id);
      const data = response.data;
      
      form.value = {
        pegawai_id: data.pegawai_id || '',
        group_id: data.group_id || '',
        access: {
          tabs: data.access?.tabs || {},
        },
      };

      if (data.group_id) {
         await loadGrupAccessConfig(data.group_id);
      }
    } catch (error) {
      console.error('Gagal mengambil detail pengguna:', error);
    }
  } else {
    resetForm();
  }
  isLoading.value = false;
};

watch(
  () => props.show,
  async (isShow) => {
    if (isShow) {
      await loadFormData();
    }
  },
  { immediate: true }
);

const onGroupChange = async () => {
  if (form.value.group_id) {
    await loadGrupAccessConfig(form.value.group_id as number);
  } else {
    selectedGrupAccess.value = null;
    form.value.access.tabs = {};
  }
};

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (!form.value.pegawai_id) {
    errors.value.pegawai_id = 'Pilih pegawai terlebih dahulu.';
    isValid = false;
  }
  if (!form.value.group_id) {
    errors.value.group_id = 'Pilih grup akses terlebih dahulu.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload = {
    pegawai_id: Number(form.value.pegawai_id),
    group_id: Number(form.value.group_id),
    access: JSON.parse(JSON.stringify(form.value.access)), // Clean the proxy object
  };

  try {
    if (props.mode === 'add') {
      await penggunaService.create(payload);
      displayNotification('Pengguna baru berhasil ditambahkan', 'success');
    } else {
      await penggunaService.update(props.initialData.id, payload);
      displayNotification('Data pengguna berhasil diperbarui', 'success');
    }

    emit('close');
    resetForm();
  } catch (error: any) {
    console.error('Submit error:', error);
    const errMessage = error.response?.data?.message || 'Gagal menyimpan data pengguna';
    displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
  }
};

// Help helper to get filtered menus that are active in the selected group
const getActiveMenus = () => {
  if (!selectedGrupAccess.value || !availableMenus.value) return [];
  const groupMenus = selectedGrupAccess.value.menus || [];
  const groupSubmenus = selectedGrupAccess.value.submenus || [];
  const groupTabs = selectedGrupAccess.value.tabs || [];

  return availableMenus.value.map((m: any) => {
    if (!groupMenus.includes(m.id)) return null;
    const clonedMenu = { ...m, tabs: [], submenus: [] };
    
    if (m.tabs) {
       clonedMenu.tabs = m.tabs.filter((t: any) => groupTabs.includes(t.id));
    }
    if (m.submenus) {
       m.submenus.forEach((sub: any) => {
          if (groupSubmenus.includes(sub.id)) {
            const clonedSub = { ...sub, tabs: [] };
            if (sub.tabs) {
               clonedSub.tabs = sub.tabs.filter((t: any) => groupTabs.includes(t.id));
            }
            clonedMenu.submenus.push(clonedSub);
          }
       });
    }
    return clonedMenu;
  }).filter(Boolean);
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Pengguna Baru' : 'Edit Pengguna'"
    :loading="loading || isLoading"
    :submit-label="mode === 'add' ? 'Tambahkan Pengguna' : 'Perbarui Perubahan'"
    @close="emit('close'); resetForm();"
    :size="`max-w-4xl`"
    @cancel="emit('close'); resetForm();"
    @submit="handleSubmit"
  >
    <div v-if="isLoading" class="flex justify-center items-center py-20">
      <LoadingSpinner label="Mengambil data terbaru..." />
    </div>

    <div v-else class="space-y-6">
      <div class="grid grid-cols-2 gap-4">
        <!-- Pegawai Select -->
        <div class="space-y-2">
          <label class="block text-sm font-semibold text-gray-700">Pegawai</label>
          <select
            v-model="form.pegawai_id"
            class="w-full rounded-lg border-gray-300 py-2 px-3 focus:border-blue-500 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-500"
            :disabled="mode === 'edit'"
          >
            <option value="" disabled>Pilih Pegawai...</option>
            <option v-for="peg in availablePegawai" :key="peg.id" :value="peg.id">
              {{ peg.name }} ({{ peg.nip || '-' }})
            </option>
          </select>
          <p v-if="errors?.pegawai_id" class="text-sm text-red-500">{{ errors.pegawai_id }}</p>
        </div>

        <!-- NIP Display (Read-only) -->
        <div class="space-y-2">
          <label class="block text-sm font-semibold text-gray-700">NIP Pegawai</label>
          <div class="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 px-3 text-gray-600 text-sm h-[42px] flex items-center">
            {{ selectedPegawaiData?.nip || '-' }}
          </div>
        </div>

        <!-- Grup Select -->
        <div class="space-y-2">
          <label class="block text-sm font-semibold text-gray-700">Grup Akses</label>
          <select
            v-model="form.group_id"
            @change="onGroupChange"
            class="w-full rounded-lg border-gray-300 py-2 px-3 focus:border-blue-500 focus:ring-blue-500"
          >
            <option value="" disabled>Pilih Grup Akses...</option>
            <option v-for="grp in availableGrup" :key="grp.id" :value="grp.id">
              {{ grp.name }}
            </option>
          </select>
          <p v-if="errors?.group_id" class="text-sm text-red-500">{{ errors.group_id }}</p>
        </div>
      </div>

      <!-- User Specific Permission Config -->
      <div v-if="selectedGrupAccess" class="space-y-3 pt-4 border-t border-gray-200">
        <label class="block text-sm font-bold text-gray-700">Konfigurasi Hak Akses (Spesifik Pengguna)</label>
        <p class="text-xs text-gray-500 italic mb-2">Atur hak akses Create, Read, Update, Delete untuk setiap Tab. (Default: Read)</p>
        <div class="border rounded-xl border-gray-200 overflow-hidden bg-gray-50/50">
          <div class="max-h-[400px] overflow-y-auto custom-scrollbar p-0">
             
            <!-- Render the menus from the group -->
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-gray-100 border-b border-gray-200">
                    <th class="py-2.5 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider w-[40%]">Menu / Tab</th>
                    <th class="py-2.5 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider text-center w-[15%]">View (R)</th>
                    <th class="py-2.5 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider text-center w-[15%]">Add (C)</th>
                    <th class="py-2.5 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider text-center w-[15%]">Edit (U)</th>
                    <th class="py-2.5 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider text-center w-[15%]">Delete (D)</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                  <template v-for="menu in getActiveMenus()" :key="`c-menu-${menu.id}`">
                    <tr class="bg-white hover:bg-gray-50/50">
                      <td colspan="5" class="py-2 px-4 border-b border-gray-100 bg-gray-50">
                        <div class="flex items-center gap-2">
                          <component v-if="menu.icon" :is="getIcon(menu.icon)" class="text-gray-400 w-4 h-4" />
                          <span class="font-bold text-sm text-gray-800">{{ menu.name }}</span>
                        </div>
                      </td>
                    </tr>

                    <!-- Menu Tabs -->
                    <template v-if="menu.tabs && menu.tabs.length > 0">
                      <tr v-for="tab in menu.tabs" :key="`c-mtab-${tab.id}`" class="bg-white hover:bg-gray-50/50 transition">
                        <td class="py-2 px-4 pl-10">
                          <span class="text-xs font-semibold text-gray-600 border border-gray-200 bg-white px-2 py-0.5 rounded uppercase">{{ tab.name }}</span>
                        </td>
                        <td class="py-2 px-4 text-center">
                          <input type="checkbox" v-model="form.access.tabs[tab.id].read" class="w-4 h-4 text-blue-600 rounded border-gray-300" />
                        </td>
                        <td class="py-2 px-4 text-center">
                          <input type="checkbox" v-model="form.access.tabs[tab.id].create" class="w-4 h-4 text-emerald-500 rounded border-gray-300" />
                        </td>
                        <td class="py-2 px-4 text-center">
                          <input type="checkbox" v-model="form.access.tabs[tab.id].update" class="w-4 h-4 text-amber-500 rounded border-gray-300" />
                        </td>
                        <td class="py-2 px-4 text-center">
                          <input type="checkbox" v-model="form.access.tabs[tab.id].delete" class="w-4 h-4 text-rose-500 rounded border-gray-300" />
                        </td>
                      </tr>
                    </template>

                    <!-- Submenus and Subtabs -->
                    <template v-if="menu.submenus && menu.submenus.length > 0">
                      <template v-for="sub in menu.submenus" :key="`c-sub-${sub.id}`">
                        <tr class="bg-white">
                          <td colspan="5" class="py-2 px-4 pl-8 border-b border-gray-50 border-t border-gray-50">
                            <span class="text-sm font-semibold text-gray-700 flex items-center gap-1.5"><Icons.IconChevronRight class="text-gray-400 w-3 h-3" /> {{ sub.name }}</span>
                          </td>
                        </tr>
                        <template v-if="sub.tabs && sub.tabs.length > 0">
                          <tr v-for="tab in sub.tabs" :key="`c-stab-${tab.id}`" class="bg-white hover:bg-gray-50/50 transition">
                            <td class="py-2 px-4 pl-14">
                              <span class="text-[11px] font-semibold text-gray-500 border border-gray-200 bg-white px-1.5 py-0.5 rounded uppercase tracking-wider">{{ tab.name }}</span>
                            </td>
                            <td class="py-2 px-4 text-center">
                              <input type="checkbox" v-model="form.access.tabs[tab.id].read" class="w-4 h-4 text-blue-600 rounded border-gray-300" />
                            </td>
                            <td class="py-2 px-4 text-center">
                              <input type="checkbox" v-model="form.access.tabs[tab.id].create" class="w-4 h-4 text-emerald-500 rounded border-gray-300" />
                            </td>
                            <td class="py-2 px-4 text-center">
                              <input type="checkbox" v-model="form.access.tabs[tab.id].update" class="w-4 h-4 text-amber-500 rounded border-gray-300" />
                            </td>
                            <td class="py-2 px-4 text-center">
                              <input type="checkbox" v-model="form.access.tabs[tab.id].delete" class="w-4 h-4 text-rose-500 rounded border-gray-300" />
                            </td>
                          </tr>
                        </template>
                      </template>
                    </template>

                  </template>
                </tbody>
              </table>
              <div v-if="getActiveMenus().length === 0" class="p-6 text-center text-sm text-gray-500">
                  Grup ini tidak memiliki akses menu/tab aktif.
              </div>
            </div>

          </div>
        </div>
      </div>

    </div>
  </BaseFormModal>

  <!-- Notification Modal -->
  <Notification
    :show-notification="showNotification"
    :notification-type="notificationType"
    :notification-message-html="notificationMessage"
    @close="hideNotification"
  />
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: #cbd5e1;
  border-radius: 20px;
}
</style>
