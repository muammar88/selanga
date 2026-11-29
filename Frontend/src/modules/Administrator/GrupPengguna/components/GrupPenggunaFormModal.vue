<script setup lang="ts">
import BaseModal from '@/components/Modal/Form.vue';
import type { Navigation } from '@/types/navigation';
import type { UserGroup } from '@/service/administrator/userGroups';
import { computed, ref, watch } from 'vue';

const props = defineProps<{
  show: boolean;
  group: UserGroup | null;
  accessOptions: Navigation;
  loading: boolean;
  serverError: string;
}>();
const emit = defineEmits<{
  (event: 'close'): void;
  (event: 'submit', value: {
    name: string;
    description?: string;
    allowedTabPaths: string[];
  }): void;
}>();

const name = ref('');
const description = ref('');
const selectedPaths = ref<string[]>([]);
const validationError = ref('');
const forbiddenPaths = new Set(['pengguna', 'grup_pengguna', 'broadcast']);
const safeAccessMenus = computed(() =>
  props.accessOptions
    .map((menu) => ({
      ...menu,
      tabs: (menu.tabs ?? []).filter((tab) => !forbiddenPaths.has(tab.path)),
      submenus: (menu.submenus ?? [])
        .map((submenu) => ({
          ...submenu,
          tabs: (submenu.tabs ?? []).filter(
            (tab) => !forbiddenPaths.has(tab.path),
          ),
        }))
        .filter((submenu) => submenu.tabs.length > 0),
    }))
    .filter((menu) => menu.tabs.length > 0 || menu.submenus.length > 0),
);

const catalogLeaves = computed(() => {
  const paths = new Set<string>();
  for (const menu of safeAccessMenus.value) {
    for (const tab of menu.tabs ?? []) paths.add(tab.path);
    for (const submenu of menu.submenus ?? []) {
      for (const tab of submenu.tabs ?? []) paths.add(tab.path);
    }
  }
  return [...paths];
});

const groupPaths = (tabs: Array<{ path: string }>) => tabs.map((tab) => tab.path);
const sectionPaths = (menu: Navigation[number]) => {
  const paths = groupPaths(menu.tabs ?? []);
  for (const submenu of menu.submenus ?? []) paths.push(...groupPaths(submenu.tabs ?? []));
  return paths;
};
const isSelected = (path: string) => selectedPaths.value.includes(path);
const allSelected = (paths: string[]) =>
  paths.length > 0 && paths.every((path) => isSelected(path));
const partiallySelected = (paths: string[]) =>
  paths.some((path) => isSelected(path)) && !allSelected(paths);
const toggleOne = (path: string) => {
  selectedPaths.value = isSelected(path)
    ? selectedPaths.value.filter((item) => item !== path)
    : [...selectedPaths.value, path];
};
const toggleMany = (paths: string[], checked: boolean) => {
  const next = new Set(selectedPaths.value);
  for (const path of paths) {
    if (checked) next.add(path);
    else next.delete(path);
  }
  selectedPaths.value = [...next];
};

watch(
  () => [props.show, props.group?.id],
  ([show]) => {
    if (!show) return;
    name.value = props.group?.name ?? '';
    description.value = props.group?.description ?? '';
    selectedPaths.value = [...(props.group?.allowedTabPaths ?? [])];
    validationError.value = '';
  },
  { immediate: true },
);

const submit = () => {
  validationError.value = '';
  if (!name.value.trim()) {
    validationError.value = 'Nama grup wajib diisi.';
    return;
  }
  const invalid = selectedPaths.value.filter((path) => !catalogLeaves.value.includes(path));
  if (invalid.length > 0) {
    validationError.value = 'Pilihan akses memuat tab yang tidak tersedia.';
    return;
  }
  emit('submit', {
    name: name.value.trim(),
    description: description.value.trim() || undefined,
    allowedTabPaths: [...selectedPaths.value],
  });
};
</script>

<template>
  <BaseModal
    :show="show"
    :title="group ? 'Edit Grup Pengguna' : 'Tambah Grup Pengguna'"
    :loading="loading"
    :submit-label="group ? 'Simpan Perubahan' : 'Tambah Grup'"
    @close="emit('close')"
    @cancel="emit('close')"
    @submit="submit"
  >
    <p v-if="validationError || serverError" role="alert" class="mb-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
      {{ validationError || serverError }}
    </p>
    <div class="space-y-5">
      <label class="grid gap-1 text-sm font-bold text-gray-700">
        Nama grup
        <input v-model="name" maxlength="100" required class="min-h-11 rounded-xl border border-gray-300 px-3 font-normal" />
      </label>
      <label class="grid gap-1 text-sm font-bold text-gray-700">
        Deskripsi
        <textarea v-model="description" maxlength="500" rows="3" class="rounded-xl border border-gray-300 px-3 py-2 font-normal" />
      </label>
      <fieldset class="rounded-2xl border border-gray-200 p-3">
        <legend class="px-2 text-sm font-black text-gray-800">Hak akses fitur</legend>
        <p class="mb-3 text-xs text-gray-500">Sistem dan Broadcast tidak ditawarkan karena hanya untuk ADMINISTRATOR.</p>
        <div v-for="menu in safeAccessMenus" :key="menu.id" class="mb-4">
          <label v-if="menu.tabs?.length" class="mb-2 flex items-center gap-2 font-bold text-gray-800">
            <input
              type="checkbox"
              :checked="allSelected(sectionPaths(menu))"
              :indeterminate="partiallySelected(sectionPaths(menu))"
              @change="toggleMany(sectionPaths(menu), ($event.target as HTMLInputElement).checked)"
            />
            {{ menu.name }}
          </label>
          <div class="ml-5 space-y-2">
            <label v-for="tab in menu.tabs ?? []" :key="tab.id" class="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                :checked="isSelected(tab.path)"
                @change="toggleOne(tab.path)"
              />
              {{ tab.name }}
            </label>
            <section v-for="submenu in menu.submenus ?? []" :key="submenu.id" class="rounded-xl bg-gray-50 p-3">
              <label class="mb-2 flex items-center gap-2 text-sm font-bold">
                <input
                  type="checkbox"
                  :checked="allSelected(groupPaths(submenu.tabs ?? []))"
                  :indeterminate="partiallySelected(groupPaths(submenu.tabs ?? []))"
                  @change="toggleMany(groupPaths(submenu.tabs ?? []), ($event.target as HTMLInputElement).checked)"
                />
                {{ submenu.name }}
              </label>
              <div class="ml-5 grid gap-2 sm:grid-cols-2">
                <label v-for="tab in submenu.tabs ?? []" :key="tab.id" class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isSelected(tab.path)"
                    @change="toggleOne(tab.path)"
                  />
                  {{ tab.name }}
                </label>
              </div>
            </section>
          </div>
        </div>
      </fieldset>
    </div>
  </BaseModal>
</template>
