<script setup lang="ts">
import BaseModal from '@/components/Modal/Form.vue';
import {
  notificationsService,
  type SchoolNotification,
} from '@/service/sekolah/notifications';
import { onClickOutside } from '@vueuse/core';
import { IconBell, IconRefresh } from '@tabler/icons-vue';
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue';

const isOpen = ref(false);
const isInboxOpen = ref(false);
const isDetailOpen = ref(false);
const unreadCount = ref(0);
const latest = ref<SchoolNotification[]>([]);
const inbox = ref<SchoolNotification[]>([]);
const inboxTotal = ref(0);
const inboxPage = ref(1);
const selected = ref<SchoolNotification | null>(null);
const listError = ref('');
const readError = ref('');
const countLoading = ref(false);
const dropdownRef = useTemplateRef<HTMLElement>('dropdownRef');
let countSequence = 0;
let listSequence = 0;
let detailSequence = 0;
let readSequence = 0;
let timer: ReturnType<typeof setInterval> | null = null;
const inboxPages = computed(() => Math.max(1, Math.ceil(inboxTotal.value / 10)));

onClickOutside(dropdownRef, () => {
  isOpen.value = false;
});

const refreshCount = async () => {
  if (countLoading.value) return;
  const current = ++countSequence;
  countLoading.value = true;
  try {
    const count = await notificationsService.unreadCount();
    if (current === countSequence) unreadCount.value = count;
  } catch {
    // An outage must not be rendered as "nothing unread".
  } finally {
    // A mark-read invalidates the response generation but must not strand the
    // in-flight flag; otherwise all later 30-second polls are skipped forever.
    countLoading.value = false;
  }
};
const refreshLatest = async () => {
  const current = ++listSequence;
  listError.value = '';
  try {
    const result = await notificationsService.list(1, 5);
    if (current !== listSequence) return;
    latest.value = result.list;
    unreadCount.value = result.unreadCount;
  } catch {
    if (current === listSequence) listError.value = 'Pesan gagal dimuat.';
  }
};
const toggleDropdown = async () => {
  isOpen.value = !isOpen.value;
  if (isOpen.value) await Promise.all([refreshCount(), refreshLatest()]);
};
const loadInbox = async (page = inboxPage.value) => {
  const current = ++listSequence;
  listError.value = '';
  inboxPage.value = page;
  try {
    const result = await notificationsService.list(page, 10);
    if (current !== listSequence) return;
    inbox.value = result.list;
    inboxTotal.value = result.total;
    unreadCount.value = result.unreadCount;
  } catch {
    if (current === listSequence) {
      listError.value = 'Kotak pesan gagal dimuat.';
    }
  }
};
const openInbox = async () => {
  isOpen.value = false;
  isInboxOpen.value = true;
  await loadInbox(1);
};
const openDetail = async (notification: SchoolNotification) => {
  const detailRequest = ++detailSequence;
  readError.value = '';
  isOpen.value = false;
  try {
    const loaded = await notificationsService.detail(notification.id);
    if (detailRequest !== detailSequence) return;
    selected.value = loaded;
    isDetailOpen.value = true;
  } catch {
    listError.value = 'Detail pesan gagal dimuat.';
    return;
  }
  await markReadFor(notification.id);
};
const markReadFor = async (messageId: string) => {
  if (
    !selected.value ||
    selected.value.id !== messageId ||
    selected.value.readAt
  ) {
    return;
  }
  const readRequest = ++readSequence;
  countSequence += 1;
  listSequence += 1;
  readError.value = '';
  try {
    const result = await notificationsService.markRead(messageId);
    if (selected.value?.id === messageId) {
      selected.value = { ...selected.value, readAt: result.readAt };
    }
    latest.value = latest.value.map((item) =>
      item.id === messageId ? { ...item, readAt: result.readAt } : item,
    );
    inbox.value = inbox.value.map((item) =>
      item.id === messageId ? { ...item, readAt: result.readAt } : item,
    );
    if (readRequest === readSequence) {
      unreadCount.value = result.unreadCount;
    }
  } catch {
    if (
      readRequest === readSequence &&
      selected.value?.id === messageId
    ) {
      readError.value =
        'Status baca gagal disimpan. Pesan tetap ditandai belum dibaca.';
      void refreshCount();
    }
  }
};
const markSelectedRead = () => {
  const messageId = selected.value?.id;
  if (messageId) void markReadFor(messageId);
};
const onVisibility = () => {
  if (document.visibilityState === 'visible') void refreshCount();
};
const onFocus = () => {
  void refreshCount();
};
const dateTime = (value: string) =>
  new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));

onMounted(() => {
  void Promise.all([refreshCount(), refreshLatest()]);
  timer = setInterval(() => {
    if (document.visibilityState === 'visible') void refreshCount();
  }, 30_000);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('focus', onFocus);
});
onBeforeUnmount(() => {
  countSequence += 1;
  listSequence += 1;
  detailSequence += 1;
  readSequence += 1;
  if (timer) clearInterval(timer);
  timer = null;
  document.removeEventListener('visibilitychange', onVisibility);
  window.removeEventListener('focus', onFocus);
});
</script>

<template>
  <div ref="dropdownRef" class="relative">
    <button
      type="button"
      class="relative flex h-10 w-10 items-center justify-center rounded-xl border border-gray-100 bg-gray-50 text-gray-500 transition hover:text-blue-600 dark:border-gray-700 dark:bg-gray-800"
      aria-label="Notifikasi sekolah"
      aria-controls="school-notification-dropdown"
      :aria-expanded="isOpen"
      @click="toggleDropdown"
    >
      <IconBell size="20" aria-hidden="true" />
      <span
        v-if="unreadCount > 0"
        class="absolute -right-1 -top-1 min-w-5 rounded-full bg-blue-600 px-1 text-center text-[10px] font-black leading-5 text-white"
        :aria-label="`${unreadCount} pesan belum dibaca`"
      >
        {{ unreadCount > 99 ? '99+' : unreadCount }}
      </span>
    </button>

    <div
      v-if="isOpen"
      id="school-notification-dropdown"
      class="absolute right-0 z-50 mt-3 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-gray-100 bg-white p-4 shadow-2xl dark:border-gray-700 dark:bg-gray-800"
    >
      <div class="mb-3 flex items-center justify-between px-1">
        <h3 class="font-bold text-gray-800 dark:text-white">Pesan Sekolah</h3>
        <span class="text-xs text-gray-500">{{ unreadCount }} belum dibaca</span>
      </div>
      <p v-if="listError" role="alert" class="rounded-lg bg-rose-50 p-2 text-xs text-rose-700">
        {{ listError }}
        <button type="button" class="ml-1 font-bold underline" @click="refreshLatest">Coba lagi</button>
      </p>
      <p v-else-if="latest.length === 0" class="p-5 text-center text-sm text-gray-500">Belum ada pesan.</p>
      <button
        v-for="notification in latest"
        :key="notification.id"
        type="button"
        class="flex w-full gap-3 rounded-xl border border-transparent p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700/50"
        @click="openDetail(notification)"
      >
        <span class="mt-1 h-2 w-2 shrink-0 rounded-full" :class="notification.readAt ? 'bg-gray-300' : 'bg-blue-600'" />
        <span class="min-w-0">
          <strong class="block truncate text-xs text-gray-800 dark:text-white">{{ notification.title }}</strong>
          <span class="mt-1 block text-[10px] text-gray-500">{{ notification.source === 'SYSTEM' ? 'Sistem' : 'Administrator' }} · {{ dateTime(notification.sentAt) }}</span>
        </span>
      </button>
      <button type="button" class="mt-3 w-full rounded-xl border border-gray-200 py-2 text-sm font-bold text-seulanga-navy" @click="openInbox">
        Lihat Semua
      </button>
    </div>

    <BaseModal
      :show="isInboxOpen"
      title="Kotak Pesan Sekolah"
      :hide-footer="true"
      @close="isInboxOpen = false"
      @cancel="isInboxOpen = false"
      @submit="isInboxOpen = false"
    >
      <div class="space-y-2">
        <button
          v-for="notification in inbox"
          :key="notification.id"
          type="button"
          class="w-full rounded-xl border border-gray-200 p-3 text-left"
          @click="openDetail(notification)"
        >
          <strong class="block text-sm">{{ notification.title }}</strong>
          <span class="text-xs text-gray-500">{{ dateTime(notification.sentAt) }} · {{ notification.readAt ? 'Sudah dibaca' : 'Belum dibaca' }}</span>
        </button>
        <div class="flex items-center justify-end gap-2 pt-2">
          <button type="button" class="rounded-lg border px-3 py-1 text-xs font-bold" :disabled="inboxPage <= 1" @click="loadInbox(inboxPage - 1)">Sebelumnya</button>
          <span class="text-xs">{{ inboxPage }} / {{ inboxPages }}</span>
          <button type="button" class="rounded-lg border px-3 py-1 text-xs font-bold" :disabled="inboxPage >= inboxPages" @click="loadInbox(inboxPage + 1)">Berikutnya</button>
        </div>
      </div>
    </BaseModal>

    <BaseModal
      :show="isDetailOpen"
      :title="selected?.title || 'Detail Pesan'"
      :hide-footer="true"
      @close="isDetailOpen = false"
      @cancel="isDetailOpen = false"
      @submit="isDetailOpen = false"
    >
      <template v-if="selected">
        <p class="text-xs text-gray-500">{{ dateTime(selected.sentAt) }} · {{ selected.source === 'SYSTEM' ? 'Sistem' : 'Administrator' }}</p>
        <p class="mt-4 whitespace-pre-wrap break-words text-sm leading-6">{{ selected.body }}</p>
        <p v-if="readError" role="alert" class="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{{ readError }}</p>
        <p v-else-if="selected.readAt" class="mt-4 text-xs text-emerald-700">Dibaca {{ dateTime(selected.readAt) }}</p>
        <button v-if="readError" type="button" class="mt-3 inline-flex items-center gap-1 text-xs font-bold text-seulanga-navy" @click="markSelectedRead">
          <IconRefresh size="14" /> Ulangi status baca
        </button>
      </template>
    </BaseModal>
  </div>
</template>
