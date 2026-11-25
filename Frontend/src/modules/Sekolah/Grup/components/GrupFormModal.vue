<script setup lang="ts">
import InputText from '@/components/Form/InputText.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { grupService } from '@/service/sekolah/grup';
import { get_main_data } from '@/service/sekolah';
import * as Icons from '@tabler/icons-vue';
import { ref, watch } from 'vue';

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

const availableMenus = ref<any[]>([]);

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

interface AccessType {
  menus: number[];
  submenus: number[];
  tabs: number[];
}

const defaultForm = () => ({
  name: '',
  access: {
    menus: [],
    submenus: [],
    tabs: [],
  } as AccessType,
});

const form = ref(defaultForm());

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

const loadFormData = async () => {
  isLoading.value = true;
  try {
    // Ambil daftar menu sistem (menggunakan service grup menus yang baru)
    const menuResponse = await grupService.getMenus();
    availableMenus.value = menuResponse.data || [];

    if (props.mode === 'edit' && props.initialData) {
      const response = await grupService.getById(props.initialData.id);
      const data = response.data;
      
      form.value = {
        name: data.name || '',
        access: {
          menus: data.access?.menus || [],
          submenus: data.access?.submenus || [],
          tabs: data.access?.tabs || [],
        },
      };
    } else {
      resetForm();
    }
  } catch (error) {
    console.error('Gagal mengambil detail grup / menu:', error);
    if (props.mode === 'edit') {
        form.value = {
          name: props.initialData?.name || '',
          access: {
            menus: props.initialData?.access?.menus || [],
            submenus: props.initialData?.access?.submenus || [],
            tabs: props.initialData?.access?.tabs || [],
          },
        };
    }
  } finally {
    isLoading.value = false;
  }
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

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (!form.value.name.trim()) {
    errors.value.name = 'Nama grup tidak boleh kosong.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload = {
    name: form.value.name,
    access: form.value.access,
  };

  try {
    if (props.mode === 'add') {
      await grupService.create(payload);
      displayNotification('Grup baru berhasil ditambahkan', 'success');
    } else {
      await grupService.update(props.initialData.id, payload);
      displayNotification('Data grup berhasil diperbarui', 'success');
    }

    emit('close');
    resetForm();
  } catch (error: any) {
    console.error('Submit error:', error);
    const errMessage = error.response?.data?.message || 'Gagal menyimpan data grup';
    displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
  }
};

const handleMenuCheck = (menu: any) => {
  const isChecked = form.value.access.menus.includes(menu.id);
  
  if (!isChecked) {
    // If unchecking a menu, optionally uncheck all submenus and tabs
    if (menu.submenus?.length) {
      menu.submenus.forEach((sub: any) => {
        form.value.access.submenus = form.value.access.submenus.filter((id) => id !== sub.id);
        if (sub.tabs?.length) {
           sub.tabs.forEach((tab: any) => {
             form.value.access.tabs = form.value.access.tabs.filter((id) => id !== tab.id);
           })
        }
      });
    }

    if (menu.tabs?.length) {
      menu.tabs.forEach((tab: any) => {
        form.value.access.tabs = form.value.access.tabs.filter((id) => id !== tab.id);
      })
    }
  } else {
    // If checking a menu, check all submenus and tabs under it
    if (menu.submenus?.length) {
      menu.submenus.forEach((sub: any) => {
        if (!form.value.access.submenus.includes(sub.id)) form.value.access.submenus.push(sub.id);
        if (sub.tabs?.length) {
           sub.tabs.forEach((tab: any) => {
             if (!form.value.access.tabs.includes(tab.id)) form.value.access.tabs.push(tab.id);
           })
        }
      });
    }

    if (menu.tabs?.length) {
      menu.tabs.forEach((tab: any) => {
        if (!form.value.access.tabs.includes(tab.id)) form.value.access.tabs.push(tab.id);
      })
    }
  }
};

const handleSubmenuCheck = (sub: any, menu: any) => {
  const isChecked = form.value.access.submenus.includes(sub.id);

  if (isChecked) {
    // Check parent menu automatically
    if (!form.value.access.menus.includes(menu.id)) {
      form.value.access.menus.push(menu.id);
    }
    // Check all subtabs
    if (sub.tabs?.length) {
      sub.tabs.forEach((tab: any) => {
        if (!form.value.access.tabs.includes(tab.id)) form.value.access.tabs.push(tab.id);
      })
    }
  } else {
    if (sub.tabs?.length) {
       sub.tabs.forEach((tab: any) => {
         form.value.access.tabs = form.value.access.tabs.filter((id) => id !== tab.id);
       })
    }
  }
};

const handleTabCheck = (tab: any, parent: any, isSubmenu: boolean, parentMenu: any = null) => {
  const isChecked = form.value.access.tabs.includes(tab.id);

  if (isChecked) {
    // Check parent automatically
    if (isSubmenu) {
      if (!form.value.access.submenus.includes(parent.id)) {
        form.value.access.submenus.push(parent.id);
      }
      if (parentMenu && !form.value.access.menus.includes(parentMenu.id)) {
        form.value.access.menus.push(parentMenu.id);
      }
    } else {
      if (!form.value.access.menus.includes(parent.id)) {
         form.value.access.menus.push(parent.id);
      }
    }
  }
};

</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Grup Akses Baru' : 'Edit Data Grup'"
    :loading="loading || isLoading"
    :submit-label="mode === 'add' ? 'Tambahkan Grup' : 'Perbarui Perubahan'"
    @close="
      emit('close');
      resetForm();
    "
    :size="`max-w-2xl`"
    @cancel="
      emit('close');
      resetForm();
    "
    @submit="handleSubmit"
  >
    <div v-if="isLoading" class="flex justify-center items-center py-20">
      <LoadingSpinner label="Mengambil data terbaru..." />
    </div>

    <div v-else class="space-y-6">
      <InputText
        v-model="form.name"
        id="name"
        label="Nama Grup"
        placeholder="Masukkan nama grup, contoh: Guru Kelas"
        required
        :errorMessage="errors?.name"
      />

      <div class="space-y-3">
        <label class="block text-sm font-bold text-gray-700">Daftar Hak Akses Menu</label>
        <div class="border rounded-xl border-gray-200 overflow-hidden bg-gray-50/50">
          <div v-if="availableMenus.length === 0" class="p-6 text-center text-sm text-gray-500">
            Tidak ada menu yang tersedia.
          </div>
          
          <div class="max-h-[400px] overflow-y-auto custom-scrollbar p-4 space-y-4">
            <!-- Menus Iteration -->
            <div v-for="menu in availableMenus" :key="`menu-${menu.id}`" class="bg-white rounded-lg p-3 border border-gray-100 shadow-sm transition hover:border-gray-300">
              <label class="flex items-center space-x-3 cursor-pointer">
                <input 
                  type="checkbox" 
                  v-model="form.access.menus" 
                  :value="menu.id" 
                  @change="handleMenuCheck(menu)"
                  class="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-gray-300"
                />
                <div class="flex items-center gap-2">
                  <component v-if="menu.icon" :is="getIcon(menu.icon)" class="text-gray-400 w-4 h-4" />
                  <span class="font-bold text-sm text-gray-800">{{ menu.name }}</span>
                </div>
              </label>

              <!-- Tabs of the Menu -->
              <div v-if="menu.tabs && menu.tabs.length > 0" class="pl-8 mt-2 space-y-2">
                <div v-for="tab in menu.tabs" :key="`menu-tab-${tab.id}`" class="flex items-center">
                  <label class="flex items-center space-x-3 cursor-pointer">
                    <input 
                      type="checkbox" 
                      v-model="form.access.tabs" 
                      :value="tab.id" 
                      @change="handleTabCheck(tab, menu, false)"
                      class="w-3.5 h-3.5 rounded text-indigo-600 focus:ring-indigo-500 border-gray-300"
                    />
                    <span class="text-xs font-semibold text-gray-600 border border-gray-200 bg-gray-50 px-2 py-0.5 rounded-md uppercase tracking-wider">{{ tab.name }} (Tab)</span>
                  </label>
                </div>
              </div>

              <!-- Submenus Iteration -->
              <div v-if="menu.submenus && menu.submenus.length > 0" class="pl-8 mt-3 border-l-2 border-gray-100 space-y-3">
                <div v-for="sub in menu.submenus" :key="`sub-${sub.id}`" class="relative">
                  <label class="flex items-center space-x-3 cursor-pointer">
                    <input 
                      type="checkbox" 
                      v-model="form.access.submenus" 
                      :value="sub.id" 
                      @change="handleSubmenuCheck(sub, menu)"
                      class="w-4 h-4 rounded text-blue-500 focus:ring-blue-500 border-gray-300"
                    />
                    <span class="text-sm font-semibold text-gray-700">{{ sub.name }}</span>
                  </label>

                  <!-- Tabs of Submenu -->
                  <div v-if="sub.tabs && sub.tabs.length > 0" class="pl-7 mt-2 space-y-2 flex flex-wrap gap-2">
                    <div v-for="tab in sub.tabs" :key="`sub-tab-${tab.id}`" class="flex items-center">
                      <label class="flex items-center space-x-2 cursor-pointer">
                        <input 
                          type="checkbox" 
                          v-model="form.access.tabs" 
                          :value="tab.id" 
                          @change="handleTabCheck(tab, sub, true, menu)"
                          class="w-3.5 h-3.5 rounded text-indigo-600 focus:ring-indigo-500 border-gray-300"
                        />
                        <span class="text-[11px] font-semibold text-gray-500 border border-gray-200 bg-gray-50 px-1.5 py-0.5 rounded-md uppercase tracking-wider">{{ tab.name }}</span>
                      </label>
                    </div>
                  </div>
                </div>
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
