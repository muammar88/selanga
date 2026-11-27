<script setup lang="ts">
import { useAuthStore } from '@/stores/authStore';
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';

const props = defineProps<{ school?: boolean }>();
const panelId = computed(() =>
  props.school ? 'school-account-panel' : 'administrator-account-panel',
);
const authStore = useAuthStore();
const isOpen = ref(false);
const dropdownRef = ref<HTMLElement | null>(null);
const triggerRef = ref<HTMLButtonElement | null>(null);

const handleDocumentPointerDown = (event: PointerEvent) => {
  const target = event.target;
  if (target instanceof Node && !dropdownRef.value?.contains(target)) {
    isOpen.value = false;
  }
};

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown);
});

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleDocumentPointerDown);
});

const emit = defineEmits<{
  (event: 'openProfile'): void;
  (event: 'openTwoFactor'): void;
  (event: 'logout'): void;
}>();

const cleanIdentityText = (value: string | undefined) => value?.trim().replace(/\s+/g, ' ') || '';

const normalizedName = computed(() => {
  return cleanIdentityText(authStore.user?.fullname) || cleanIdentityText(authStore.user?.name);
});
const displayName = computed(
  () => normalizedName.value || (props.school ? 'Pengguna Sekolah' : 'Administrator'),
);
const displayRole = computed(
  () =>
    cleanIdentityText(authStore.user?.role) ||
    (props.school ? 'Administrator Sekolah' : 'Administrator Platform'),
);
const displayUsername = computed(() => cleanIdentityText(authStore.user?.username));

const userInitials = computed(() => {
  const nameParts = displayName.value.split(' ').filter(Boolean);
  if (nameParts.length > 1) {
    return `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`.toUpperCase();
  }
  return (nameParts[0] || 'AD').substring(0, 2).toUpperCase();
});

const close = () => {
  isOpen.value = false;
};

const closeAndFocusTrigger = () => {
  close();
  void nextTick(() => triggerRef.value?.focus());
};

const openProfile = () => {
  close();
  triggerRef.value?.focus();
  emit('openProfile');
};

const openLogoutConfirm = () => {
  close();
  triggerRef.value?.focus();
  emit('logout');
};

const openTwoFactor = () => {
  close();
  triggerRef.value?.focus();
  emit('openTwoFactor');
};
</script>

<template>
  <div
    ref="dropdownRef"
    class="relative"
    :class="{ 'school-account': school }"
    @keydown.esc.stop.prevent="closeAndFocusTrigger"
  >
    <button
      ref="triggerRef"
      type="button"
      @click="isOpen = !isOpen"
      class="account-trigger flex min-h-11 max-w-[15rem] items-center gap-2.5 rounded-xl border px-2 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-seulanga-blue focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900"
      :class="
        isOpen
          ? 'border-seulanga-blue-soft bg-seulanga-bg-light dark:border-seulanga-blue dark:bg-gray-800'
          : 'border-transparent bg-white/60 hover:border-seulanga-blue-soft hover:bg-seulanga-bg-light dark:bg-transparent dark:hover:border-gray-700 dark:hover:bg-gray-800'
      "
      :aria-expanded="isOpen"
      :aria-controls="panelId"
      :aria-label="school ? 'Menu akun administrator sekolah' : 'Menu akun administrator'"
    >
      <div
        class="account-avatar flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-seulanga-blue text-xs font-black text-white shadow-md shadow-seulanga-blue/20"
      >
        {{ userInitials }}
      </div>
      <div class="hidden min-w-0 pr-1 lg:block">
        <p class="truncate text-xs font-bold text-gray-800 dark:text-white">
          {{ displayName }}
        </p>
        <p class="mt-0.5 truncate text-[11px] font-medium text-gray-500 dark:text-gray-400">
          {{ displayRole }}
        </p>
      </div>
      <font-awesome-icon
        :icon="['fas', 'angle-down']"
        class="shrink-0 text-[11px] text-gray-500 transition-transform duration-200 motion-reduce:transition-none dark:text-gray-400"
        :class="{ 'rotate-180': isOpen }"
      />
    </button>

    <div
      v-if="isOpen"
      :id="panelId"
      class="absolute right-0 top-full z-50 mt-2 w-[min(18rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl shadow-gray-900/10 dark:border-gray-700 dark:bg-gray-900 dark:shadow-black/30"
    >
      <div class="border-b border-gray-100 px-4 py-3 dark:border-gray-800">
        <p class="truncate text-sm font-bold text-gray-900 dark:text-white">
          {{ displayName }}
        </p>
        <p class="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">
          <span v-if="displayUsername">@{{ displayUsername }} · </span>{{ displayRole }}
        </p>
      </div>
      <div class="p-1.5">
        <button
          type="button"
          class="account-profile flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-seulanga-navy transition-colors hover:bg-seulanga-bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-seulanga-blue dark:text-seulanga-blue-soft dark:hover:bg-gray-800"
          @click="openProfile"
        >
          <font-awesome-icon :icon="['fas', 'user-gear']" class="w-4 shrink-0" />
          Edit Profil
        </button>
        <button
          v-if="!school"
          type="button"
          class="account-security flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-seulanga-navy transition-colors hover:bg-seulanga-bg-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-seulanga-blue dark:text-seulanga-blue-soft dark:hover:bg-gray-800"
          @click="openTwoFactor"
        >
          <font-awesome-icon :icon="['fas', 'shield-halved']" class="w-4 shrink-0" />
          Keamanan 2FA
        </button>
        <div class="my-1 border-t border-gray-100 dark:border-gray-800"></div>
        <button
          type="button"
          class="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:text-red-400 dark:hover:bg-red-950/40"
          @click="openLogoutConfirm"
        >
          <font-awesome-icon :icon="['fas', 'right-from-bracket']" class="w-4 shrink-0" />
          Logout
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.school-account .account-avatar {
  background: var(--school-secondary, #0f2155);
  color: var(--school-on-secondary, #fff);
  box-shadow: none;
}
.school-account .account-trigger {
  --tw-ring-color: var(--school-secondary-ink, #0f2155);
}
.school-account .account-trigger:hover,
.school-account .account-trigger[aria-expanded='true'] {
  border-color: var(--school-secondary-ink, #0f2155);
  background: #f9fafb;
}
.school-account .account-profile {
  color: var(--school-secondary-ink, #0f2155);
  --tw-ring-color: var(--school-secondary-ink, #0f2155);
}
.school-account .account-profile:hover {
  background: #f9fafb;
}
.dark .school-account .account-trigger {
  --tw-ring-color: var(--school-secondary-ink-dark, #bfdbfe);
}
.dark .school-account .account-trigger:hover,
.dark .school-account .account-trigger[aria-expanded='true'] {
  border-color: var(--school-secondary-ink-dark, #bfdbfe);
  background: #1f2937;
}
.dark .school-account .account-profile {
  color: var(--school-secondary-ink-dark, #bfdbfe);
  --tw-ring-color: var(--school-secondary-ink-dark, #bfdbfe);
}
.dark .school-account .account-profile:hover {
  background: #1f2937;
}
</style>
