import { useSekolahStore } from '@/stores/sekolahStore';
import { watchEffect } from 'vue';

export function useSchoolFavicon() {
  const sekolahStore = useSekolahStore();

  watchEffect(() => {
    if (typeof document === 'undefined') return;

    const href = sekolahStore.faviconUrl;
    const favicon = document.head.querySelector<HTMLLinkElement>(
      'link[data-app-favicon="browser"]',
    );
    const appleIcon = document.head.querySelector<HTMLLinkElement>(
      'link[data-app-favicon="apple"]',
    );

    for (const link of [favicon, appleIcon]) {
      if (link && link.getAttribute('href') !== href) {
        link.setAttribute('href', href);
      }
    }
  });
}
