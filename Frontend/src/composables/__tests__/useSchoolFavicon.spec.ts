import { createPinia, setActivePinia } from 'pinia';
import { createApp, effectScope, h, nextTick, type App } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import indexHtml from '../../../index.html?raw';
import { useSekolahStore } from '@/stores/sekolahStore';
import { useSchoolFavicon } from '../useSchoolFavicon';

describe('useSchoolFavicon', () => {
  let app: App | undefined;
  let store: ReturnType<typeof useSekolahStore>;
  let links: HTMLLinkElement[];

  function mount() {
    app = createApp({
      setup() {
        useSchoolFavicon();
        return () => h('div');
      },
    });
    app.use(createPinia());
    app.mount(document.body.appendChild(document.createElement('div')));
    store = useSekolahStore();
  }

  function expectCanonicalLinks() {
    expect([...document.head.querySelectorAll('link')]).toEqual(links);
    expect(document.head.querySelectorAll('link[rel~="icon"]')).toHaveLength(1);
    expect(document.head.querySelectorAll('link[rel="apple-touch-icon"]')).toHaveLength(1);
    for (const link of links) {
      expect(link.getAttribute('href')).toBe(store.faviconUrl);
    }
  }

  beforeEach(() => {
    const markup = new DOMParser().parseFromString(indexHtml, 'text/html');
    document.head.replaceChildren(
      ...markup.head.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]'),
    );
    links = [...document.head.querySelectorAll<HTMLLinkElement>('link')];
    document.body.replaceChildren();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    app?.unmount();
    app = undefined;
    document.head.replaceChildren();
    document.body.replaceChildren();
  });

  it('keeps one browser and one Apple fallback in the initial HTML before mounting', () => {
    expect(links).toHaveLength(2);
    expect(links.map((link) => link.id)).toEqual(['app-favicon', 'app-apple-touch-icon']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/favicon.ico',
      '/apple-touch-icon.png',
    ]);
    expect(links.every((link) => !link.hasAttribute('type'))).toBe(true);
    mount();
    expectCanonicalLinks();
  });

  it('reacts to async school metadata and a subsequent settings upload without adding links', async () => {
    mount();
    for (const icon of ['school.ico', 'school-new.png', 'school-new.webp', 'school-new.svg']) {
      store.setPageMeta({ icon });
      await nextTick();
      expectCanonicalLinks();
    }
    expect(links[0].getAttribute('sizes')).toBe('any');
    expect(links[0].id).toBe('app-favicon');
    expect(links[1].id).toBe('app-apple-touch-icon');
  });

  it.each(['clearPageMeta', 'adminPageMeta'] as const)('restores Selanga through %s', async (action) => {
    mount();
    store.setPageMeta({ icon: 'school.ico' });
    await nextTick();
    store[action]();
    await nextTick();
    expect(store.faviconUrl).toBe('/favicon.ico');
    expectCanonicalLinks();
  });

  it('falls back when the school has no icon', async () => {
    mount();
    store.setPageMeta({ icon: '' });
    await nextTick();
    expect(store.faviconUrl).toBe('/favicon.ico');
    expectCanonicalLinks();
  });

  it('does not rewrite unchanged hrefs', async () => {
    mount();
    store.setPageMeta({ icon: 'school.ico' });
    await nextTick();
    const writes = links.map((link) => vi.spyOn(link, 'setAttribute'));
    store.setPageMeta({ icon: ' school.ico ' });
    await nextTick();
    writes.forEach((write) => expect(write).not.toHaveBeenCalled());
    expectCanonicalLinks();
  });

  it('does not recreate missing canonical links or alter unrelated links', async () => {
    document.head.innerHTML = '<link rel="canonical" href="https://selanga.com">';
    const initial = document.head.innerHTML;
    mount();
    store.setPageMeta({ icon: 'school.ico' });
    await nextTick();
    expect(document.head.innerHTML).toBe(initial);
  });

  it('stops updating when the component is unmounted', async () => {
    mount();
    app?.unmount();
    app = undefined;
    store.setPageMeta({ icon: 'school.ico' });
    await nextTick();
    expect(links.every((link) => link.getAttribute('href') === '/favicon.ico')).toBe(true);
  });

  it('is safe without a document', () => {
    setActivePinia(createPinia());
    const originalDocument = document;
    vi.stubGlobal('document', undefined);
    const scope = effectScope();
    try {
      expect(() => scope.run(useSchoolFavicon)).not.toThrow();
    } finally {
      scope.stop();
      vi.stubGlobal('document', originalDocument);
    }
  });
});
