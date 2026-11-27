<script setup lang="ts">
import { IconShieldCheck } from '@tabler/icons-vue';
import { computed, onMounted, onUnmounted, ref } from 'vue';
import {
  getSessionMessage,
  type BreadcrumbItem,
  type SessionMessage,
} from '@/utils/sessionInfo';

const props = withDefaults(
  defineProps<{
    role?: string | null;
    breadcrumb?: BreadcrumbItem[];
    sessionMessage?: SessionMessage;
  }>(),
  {
    role: null,
    breadcrumb: () => [],
  },
);

const message = computed(
  () => props.sessionMessage ?? getSessionMessage(props.role),
);
const now = ref(new Date());
let clockTimer: number | null = null;

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const timeFormatter = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

const formattedDateTime = computed(() => {
  const timeParts = timeFormatter.formatToParts(now.value);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    timeParts.find((item) => item.type === type)?.value ?? '';

  return `${dateFormatter.format(now.value)} · ${part('hour')}:${part('minute')}:${part('second')}`;
});
const isoTimestamp = computed(() => now.value.toISOString());

onMounted(() => {
  now.value = new Date();
  clockTimer = window.setInterval(() => {
    now.value = new Date();
  }, 1_000);
});

onUnmounted(() => {
  if (clockTimer !== null) window.clearInterval(clockTimer);
  clockTimer = null;
});
</script>

<template>
  <section class="session-info-bar" aria-label="Informasi sesi dan lokasi halaman">
    <p class="session-message">
      <IconShieldCheck
        class="session-message__icon"
        size="18"
        stroke-width="1.8"
        aria-hidden="true"
      />
      <span>
        <strong class="session-message__opening">{{ message.opening }}</strong>
        <template v-if="message.detail">{{ ` ${message.detail}` }}</template>
      </span>
    </p>

    <time class="session-datetime" :datetime="isoTimestamp">
      {{ formattedDateTime }}
    </time>

    <nav v-if="breadcrumb.length" class="session-breadcrumb" aria-label="Breadcrumb">
      <ol>
        <li
          v-for="(item, index) in breadcrumb"
          :key="`${item.label}-${index}`"
          class="session-breadcrumb__item"
        >
          <span v-if="index > 0" class="session-breadcrumb__separator" aria-hidden="true"> / </span>
          <span
            class="session-breadcrumb__label"
            :class="{ 'session-breadcrumb__label--current': index === breadcrumb.length - 1 }"
            :aria-current="index === breadcrumb.length - 1 ? 'page' : undefined"
          >
            {{ item.label }}
          </span>
        </li>
      </ol>
    </nav>
  </section>
</template>

<style scoped>
.session-info-bar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  min-width: 0;
  align-items: flex-start;
  gap: 20px;
  padding: 12px 24px;
  color: #4b5563;
  background: transparent;
  font-size: 0.75rem;
  line-height: 1.55;
}

.session-message {
  display: flex;
  min-width: 0;
  align-items: flex-start;
  gap: 9px;
  margin: 0;
  grid-column: 1;
  overflow-wrap: anywhere;
}

.session-message > span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.session-message__icon {
  flex: 0 0 auto;
  margin-top: 1px;
  color: var(--school-secondary-ink, var(--default-primary, #0d4f82));
}

.session-message__opening {
  color: var(--school-secondary-ink, var(--default-primary, #0d4f82));
  font-weight: 700;
}

.session-datetime {
  grid-column: 2;
  align-self: start;
  color: #4b5563;
  font-variant-numeric: tabular-nums;
  text-align: center;
  white-space: nowrap;
}

.session-breadcrumb {
  min-width: 0;
  max-width: 100%;
  grid-column: 3;
  justify-self: stretch;
}

.session-breadcrumb ol {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.session-breadcrumb__item {
  display: inline-flex;
  min-width: 0;
  align-items: center;
  gap: 7px;
}

.session-breadcrumb__separator {
  color: #9ca3af;
}

.session-breadcrumb__label {
  min-width: 0;
  color: #6b7280;
  overflow-wrap: anywhere;
}

.session-breadcrumb__label--current {
  color: #111827;
  font-weight: 700;
}

.dark .session-info-bar {
  color: #d1d5db;
}

.dark .session-message__icon,
.dark .session-message__opening {
  color: var(--school-secondary-ink-dark, var(--default-primary, #7dd3fc));
}

.dark .session-datetime,
.dark .session-breadcrumb__separator,
.dark .session-breadcrumb__label {
  color: #9ca3af;
}

.dark .session-breadcrumb__label--current {
  color: #ffffff;
}

@media (max-width: 900px) {
  .session-info-bar {
    grid-template-columns: minmax(0, 1fr);
    gap: 7px;
    padding: 10px 16px;
  }

  .session-message {
    grid-column: 1;
  }

  .session-datetime {
    width: 100%;
    grid-column: 1;
    white-space: normal;
  }

  .session-breadcrumb {
    width: 100%;
    grid-column: 1;
  }

  .session-breadcrumb ol {
    justify-content: flex-start;
  }
}
</style>
