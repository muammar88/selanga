<script setup lang="ts">
import BaseModal from '@/components/Modal/Form.vue';
import type { UserGroup } from '@/service/administrator/userGroups';
import type { PlatformUser } from '@/service/administrator/users';
import { ref, watch } from 'vue';

const props = defineProps<{
  show: boolean;
  user: PlatformUser | null;
  groups: UserGroup[];
  loading: boolean;
  serverError: string;
}>();
const emit = defineEmits<{
  (event: 'close'): void;
  (event: 'submit', payload: {
    fullname: string;
    username: string;
    groupId: number;
    password?: string;
  }): void;
}>();

const fullname = ref('');
const username = ref('');
const groupId = ref<number | ''>('');
const password = ref('');
const validationError = ref('');

watch(
  () => [props.show, props.user?.id],
  ([show]) => {
    if (!show) return;
    fullname.value = props.user?.fullname ?? '';
    username.value = props.user?.username ?? '';
    groupId.value = props.user?.groupId ?? props.groups[0]?.id ?? '';
    password.value = '';
    validationError.value = '';
  },
  { immediate: true },
);

const submit = () => {
  validationError.value = '';
  if (!fullname.value.trim() || !username.value.trim() || !groupId.value) {
    validationError.value = 'Nama lengkap, username, dan grup wajib diisi.';
    return;
  }
  if (!props.user && password.value.length < 12) {
    validationError.value = 'Password akun baru minimal 12 karakter.';
    return;
  }
  if (props.user && password.value && password.value.length < 12) {
    validationError.value = 'Password baru minimal 12 karakter.';
    return;
  }
  emit('submit', {
    fullname: fullname.value.trim(),
    username: username.value.trim(),
    groupId: Number(groupId.value),
    ...(password.value ? { password: password.value } : {}),
  });
};
</script>

<template>
  <BaseModal
    :show="show"
    :title="user ? 'Edit Pengguna' : 'Tambah Pengguna'"
    :loading="loading"
    :submit-label="user ? 'Simpan Perubahan' : 'Tambah Pengguna'"
    @close="emit('close')"
    @cancel="emit('close')"
    @submit="submit"
  >
    <p v-if="validationError || serverError" role="alert" class="mb-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
      {{ validationError || serverError }}
    </p>
    <div class="space-y-4">
      <label class="grid gap-1 text-sm font-bold text-gray-700">
        Nama lengkap
        <input v-model="fullname" maxlength="120" required class="min-h-11 rounded-xl border border-gray-300 px-3 font-normal" />
      </label>
      <label class="grid gap-1 text-sm font-bold text-gray-700">
        Username
        <input v-model="username" maxlength="80" required autocomplete="off" class="min-h-11 rounded-xl border border-gray-300 px-3 font-normal" />
      </label>
      <label class="grid gap-1 text-sm font-bold text-gray-700">
        Grup pengguna
        <select v-model.number="groupId" required class="min-h-11 rounded-xl border border-gray-300 px-3 font-normal">
          <option value="" disabled>Pilih grup</option>
          <option v-for="group in groups" :key="group.id" :value="group.id">{{ group.name }}</option>
        </select>
      </label>
      <label class="grid gap-1 text-sm font-bold text-gray-700">
        {{ user ? 'Password baru (opsional)' : 'Password' }}
        <input
          v-model="password"
          type="password"
          minlength="12"
          maxlength="72"
          :required="!user"
          autocomplete="new-password"
          class="min-h-11 rounded-xl border border-gray-300 px-3 font-normal"
        />
        <span class="text-xs font-normal text-gray-500">Minimal 12 karakter, maksimal 72 byte. Kosongkan saat edit jika tidak diubah.</span>
      </label>
    </div>
  </BaseModal>
</template>
