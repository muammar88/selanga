<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { update } from '@/service/update_profile_admin';

const props = defineProps<{
  isOpen: boolean;
}>();
const emit = defineEmits(['close']);

const username = ref('');
const fullname = ref('');
const password = ref('');
const confirmPassword = ref('');
const passwordError = ref('');

const loadAdminData = () => {
  try {
    const token = localStorage.getItem('token-administrator');
    if (!token) {
      console.log('Token tidak ditemukan');
      return;
    }

    const payload = token.split('.')[1];
    const decoded = JSON.parse(atob(payload));

    username.value = decoded.username ?? '';
    fullname.value = decoded.fullname ?? '';
  } catch (error) {
    console.error('Gagal decode token:', error);
  }
};

const handleSave = async () => {
  passwordError.value = '';

  if (password.value || confirmPassword.value) {
    if (password.value !== confirmPassword.value) {
      passwordError.value = 'Password dan konfirmasi tidak cocok';
      return;
    }

    if (password.value.length < 6) {
      passwordError.value = 'Password minimal 6 karakter';
      return;
    }
  }

  const payload: Record<string, string> = {
    fullname: fullname.value,
    username: username.value,
  };

  if (password.value) {
    payload.password = password.value;
  }

  try {
    const token = localStorage.getItem('token-administrator');
    if (!token) {
      console.log('Token tidak ditemukan');
      return;
    }

    const payloadToken = token.split('.')[1];
    const decoded = JSON.parse(atob(payloadToken));

    const id = decoded.id; // id admin dari JWT

    const response = await update(id, payload);

    console.log('data yang di kirim:', payload);
    console.log('response dari server:', response);

    emit('close');
  } catch (error) {
    console.error('Update gagal:', error);
  }
};

onMounted(() => {
  loadAdminData();
});
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="isOpen" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <!-- Backdrop -->
        <div @click="emit('close')" class="absolute inset-0 bg-[#0f2155]/20 backdrop-blur-sm"></div>

        <!-- Modal -->
        <div
          class="modal-card relative w-full max-w-md bg-white dark:bg-gray-800 rounded-[2.5rem] shadow-2xl p-10 border border-gray-100 dark:border-gray-700"
        >
          <!-- Close Button -->
          <button
            @click="emit('close')"
            class="absolute top-6 right-6 w-8 h-8 flex items-center justify-center rounded-full bg-gray-50 dark:bg-gray-700 text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors"
          >
            <font-awesome-icon :icon="['fas', 'xmark']" />
          </button>

          <div class="mb-8">
            <h3 class="font-display font-black text-3xl text-[#0f2155] dark:text-white">
              Edit Profil
            </h3>
            <p class="text-[11px] text-gray-400 font-bold uppercase tracking-[0.2em] mt-2">
              Administrator Account Settings
            </p>
          </div>

          <form class="space-y-5">
            <!-- Nama Lengkap -->
            <div class="space-y-2">
              <label
                class="block text-[11px] font-black text-gray-500 uppercase tracking-widest ml-1"
              >
                Nama Lengkap
              </label>
              <input
                type="text"
                v-model="fullname"
                class="w-full bg-gray-50 dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-700 rounded-2xl px-5 py-4 text-[13px] focus:outline-none focus:border-blue-600 transition-all font-bold dark:text-white"
              />
            </div>

            <!-- Username -->
            <div class="space-y-2">
              <label
                class="block text-[11px] font-black text-gray-500 uppercase tracking-widest ml-1"
              >
                Username
              </label>
              <input
                type="text"
                v-model="username"
                class="w-full bg-gray-50 dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-700 rounded-2xl px-5 py-4 text-[13px] focus:outline-none focus:border-blue-600 transition-all font-bold dark:text-white"
              />
            </div>

            <!-- Divider -->
            <div class="flex items-center gap-3 py-1">
              <div class="flex-1 h-px bg-gray-100 dark:bg-gray-700"></div>
              <span
                class="text-[10px] font-black text-gray-300 dark:text-gray-600 uppercase tracking-widest"
              >
                Ganti Password
              </span>
              <div class="flex-1 h-px bg-gray-100 dark:bg-gray-700"></div>
            </div>

            <!-- Password Baru -->
            <div class="space-y-2">
              <label
                class="block text-[11px] font-black text-gray-500 uppercase tracking-widest ml-1"
              >
                Password Baru
              </label>
              <p class="text-[11px] text-gray-400 ml-1">
                Isi jika ingin mengganti password, kosongkan jika tidak.
              </p>
              <input
                type="password"
                v-model="password"
                placeholder="Kosongkan jika tidak ingin ganti"
                class="w-full bg-gray-50 dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-700 rounded-2xl px-5 py-4 text-[13px] focus:outline-none focus:border-blue-600 transition-all font-bold dark:text-white placeholder:font-normal placeholder:text-gray-300 dark:placeholder:text-gray-600"
              />
            </div>

            <!-- Konfirmasi Password -->
            <div class="space-y-2">
              <label
                class="block text-[11px] font-black text-gray-500 uppercase tracking-widest ml-1"
              >
                Konfirmasi Password
              </label>
              <input
                type="password"
                v-model="confirmPassword"
                placeholder="Ulangi password baru"
                :class="[
                  'w-full bg-gray-50 dark:bg-gray-900 border-2 rounded-2xl px-5 py-4 text-[13px] focus:outline-none transition-all font-bold dark:text-white placeholder:font-normal placeholder:text-gray-300 dark:placeholder:text-gray-600',
                  passwordError
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-gray-100 dark:border-gray-700 focus:border-blue-600',
                ]"
              />
              <!-- Error Message -->
              <p
                v-if="passwordError"
                class="text-[11px] font-bold text-red-400 ml-1 flex items-center gap-1"
              >
                <font-awesome-icon :icon="['fas', 'circle-exclamation']" class="text-[10px]" />
                {{ passwordError }}
              </p>
            </div>

            <!-- Actions -->
            <div class="pt-4 flex gap-3">
              <button
                @click.prevent="emit('close')"
                class="flex-1 px-6 py-4 rounded-2xl text-[13px] font-black text-gray-500 border-2 border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
              >
                Batal
              </button>
              <button
                @click.prevent="handleSave"
                class="flex-1 px-6 py-4 rounded-2xl text-[13px] font-black text-white bg-blue-600 shadow-lg shadow-blue-200/50 hover:bg-blue-700 transition-all active:scale-95"
              >
                Simpan
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&display=swap');

.font-display {
  font-family: 'Playfair Display', serif;
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}
.modal-enter-active .modal-card,
.modal-leave-active .modal-card {
  transition:
    transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1),
    opacity 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
.modal-enter-from .modal-card,
.modal-leave-to .modal-card {
  opacity: 0;
  transform: scale(0.9);
}
</style>
