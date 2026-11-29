import {
  afterEach,
  describe,
  expect,
  it,
} from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';
import SchoolSiteCell from '../SchoolSiteCell.vue';

describe('SchoolSiteCell', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  const mount = async (
    site: {
      id: number;
      name: string | null;
      url: string | null;
      ssl: string | null;
    } | null,
    schoolName = 'Sekolah Uji',
  ) => {
    host = document.createElement('div');
    document.body.appendChild(host);
    app = createApp({
      render: () => h(SchoolSiteCell, { site, schoolName }),
    });
    app.mount(host);
    await nextTick();
    return host;
  };

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
  });

  it('renders a safe new-tab link with accessible context', async () => {
    const container = await mount({
      id: 1,
      name: 'Site Sekolah',
      url: 'http://site.local:8080',
      ssl: 'https://site.local:8080/path',
    });
    const link = container.querySelector('a');

    expect(container.textContent).toContain('Site Sekolah');
    expect(container.textContent).toContain('site.local:8080');
    expect(link?.getAttribute('href')).toBe(
      'https://site.local:8080/path',
    );
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link?.getAttribute('aria-label')).toContain(
      'untuk Sekolah Uji di tab baru',
    );
    expect(link?.tabIndex).toBe(0);
    expect(link?.querySelector('.break-all')).not.toBeNull();
  });

  it('renders fallback text without an anchor for empty addresses', async () => {
    const container = await mount({
      id: 1,
      name: 'Site Kosong',
      url: ' ',
      ssl: null,
    });

    expect(container.querySelector('a')).toBeNull();
    expect(container.textContent).toContain('URL belum tersedia');
  });

  it('renders an invalid-address fallback without an anchor', async () => {
    const container = await mount({
      id: 1,
      name: 'Site Invalid',
      url: 'javascript:alert(1)',
      ssl: 'example.test',
    });

    expect(container.querySelector('a')).toBeNull();
    expect(container.textContent).toContain('URL tidak valid');
  });

  it('handles missing Site and blank names without XSS', async () => {
    const missing = await mount(null);
    expect(missing.querySelector('a')).toBeNull();
    expect(missing.textContent).toContain('Site belum tersedia');

    app?.unmount();
    host?.remove();
    const unsafe = await mount({
      id: 2,
      name: '<img src=x onerror=alert(1)>',
      url: 'https://example.test',
      ssl: null,
    });
    expect(unsafe.querySelector('img')).toBeNull();
    expect(unsafe.textContent).toContain('<img src=x onerror=alert(1)>');
  });

  it('shows the Site-name fallback while keeping a valid link', async () => {
    const container = await mount({
      id: 1,
      name: ' ',
      url: 'https://example.test',
      ssl: null,
    });

    expect(container.textContent).toContain('Nama site belum tersedia');
    expect(container.querySelector('a')?.getAttribute('href')).toBe(
      'https://example.test/',
    );
  });
});
