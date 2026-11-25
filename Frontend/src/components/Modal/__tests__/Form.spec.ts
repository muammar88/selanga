import { provideSchoolDashboardTheme } from '@/composables/useSchoolDashboardTheme';
import { createApp, computed, defineComponent, h, nextTick, type App } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import SchoolFormModal from '../SchoolForm.vue';

describe('BaseFormModal dashboard theme', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.replaceChildren();
  });

  it('carries dashboard CSS variables through Teleport to the modal wrapper', async () => {
    const Wrapper = defineComponent({
      setup() {
        provideSchoolDashboardTheme(
          computed(() => ({
            '--school-secondary': '#0F766E',
            '--school-on-secondary': '#FFFFFF',
          })),
        );
        return () =>
          h(
            SchoolFormModal,
            {
              show: true,
              title: 'Uji Modal',
              submitLabel: 'Simpan',
            },
            () => h('p', 'Isi modal'),
          );
      },
    });

    host = document.createElement('div');
    document.body.append(host);
    app = createApp(Wrapper);
    app.mount(host);
    await nextTick();

    const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
    const teleportWrapper = dialog?.closest<HTMLElement>('[data-school-theme="dashboard"]');
    expect(dialog).not.toBeNull();
    expect(teleportWrapper).not.toBeNull();
    expect(teleportWrapper?.style.getPropertyValue('--school-secondary')).toBe('#0F766E');
    expect(teleportWrapper?.style.getPropertyValue('--school-on-secondary')).toBe('#FFFFFF');
  });
});
