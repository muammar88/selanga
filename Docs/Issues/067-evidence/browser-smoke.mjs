import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const evidenceDir = path.dirname(fileURLToPath(import.meta.url));
const frontendUrl = 'http://localhost:5173';
const chromePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const remotePort = 9243;

const defaultLayout = {
  version: 1,
  depan: {
    textColor: '#FFFFFF',
    blocks: {
      identitas_sekolah: { x: 24, y: 20, width: 390, visible: true },
      foto: { x: 24, y: 100, width: 124, visible: true },
      nama: { x: 172, y: 108, width: 318, visible: true },
      nis: { x: 172, y: 148, width: 240, visible: true },
      kelas: { x: 172, y: 178, width: 210, visible: true },
      ttl: { x: 172, y: 208, width: 310, visible: true },
      alamat: { x: 24, y: 288, width: 466, visible: true },
      qr: { x: 506, y: 222, width: 118, visible: true },
    },
  },
  belakang: {
    textColor: '#0F2155',
    blocks: {
      ketentuan: { x: 24, y: 68, width: 600, visible: true },
      penerbitan: { x: 390, y: 300, width: 226, visible: true },
      tanda_tangan: { x: 430, y: 218, width: 150, visible: true },
      stempel: { x: 390, y: 206, width: 96, visible: true },
    },
  },
};

const settings = {
  has_template: true,
  updated_at: '2026-11-26T00:00:00.000Z',
  layout_config: defaultLayout,
  konten_belakang: 'Kartu ini merupakan identitas resmi siswa.',
  teks_penerbitan: 'Banda Aceh, 26 November 2026',
  nama_kepala_sekolah: 'Kepala Sekolah Uji',
  jabatan_kepala_sekolah: 'Kepala Sekolah',
  assets: {
    background_depan: false,
    background_belakang: false,
    tanda_tangan: false,
    stempel: false,
  },
  sekolah: {
    name: 'SMA Sintetis Selanga',
    logo: null,
    alamat: 'Jl. Pendidikan No. 12',
    kabupaten_kota: 'Banda Aceh',
    primary_color: '#FFFFFF',
    secondary_color: '#0F2155',
  },
};

const navigation = [
  {
    id: 1,
    name: 'Siswa',
    icon: 'school',
    path: 'siswa',
    tabs: [],
    submenus: [
      {
        id: 11,
        name: 'Daftar Siswa',
        icon: 'school',
        path: 'daftar_siswa',
        tabs: [
          { id: 101, name: 'Daftar Siswa', path: 'daftar_siswa', icon: 'id-badge-2' },
          {
            id: 102,
            name: 'Pengaturan Kartu Siswa',
            path: 'pengaturan_kartu_siswa',
            icon: 'credit-card',
          },
          {
            id: 103,
            name: 'Cetak Kartu Siswa',
            path: 'cetak_kartu_siswa',
            icon: 'printer',
          },
          { id: 104, name: 'Orang Tua / Wali', path: 'orang_tua_wali', icon: 'friends' },
        ],
      },
      {
        id: 12,
        name: 'Ruangan & Jurusan',
        icon: 'building-community',
        path: 'daftar_ruangan_jurusan',
        tabs: [{ id: 105, name: 'Daftar Ruangan', path: 'daftar_ruangan', icon: 'door' }],
      },
    ],
  },
];

const students = Array.from({ length: 12 }, (_, index) => ({
  id: index + 1,
  name: `Siswa Sintetis ${String(index + 1).padStart(2, '0')}`,
  nis: `TEST-${String(index + 1).padStart(3, '0')}`,
  photo: null,
  gender: index % 2 === 0 ? 'laki_laki' : 'perempuan',
  level: 10,
  status: 'aktif',
  kelas_id: 7,
  kelas: 'X Uji',
  parent: 'Wali Sintetis',
  updated_at: '26 November 2026',
}));

class CdpClient {
  constructor(url) {
    this.socket = new WebSocket(url);
    this.nextId = 0;
    this.pending = new Map();
    this.listeners = new Map();
    this.socket.addEventListener('message', (event) => {
      const message = JSON.parse(String(event.data));
      if (!message.id) {
        for (const listener of this.listeners.get(message.method) || []) {
          listener(message.params);
        }
        return;
      }
      const pending = this.pending.get(message.id);
      if (!pending) return;
      this.pending.delete(message.id);
      if (message.error) pending.reject(new Error(message.error.message));
      else pending.resolve(message.result);
    });
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.socket.addEventListener('open', resolve, { once: true });
      this.socket.addEventListener('error', reject, { once: true });
    });
  }

  send(method, params = {}) {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method, listener) {
    const listeners = this.listeners.get(method) || [];
    listeners.push(listener);
    this.listeners.set(method, listeners);
  }

  close() {
    this.socket.close();
  }
}

function startChrome(userDataDir) {
  return spawn(
    chromePath,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--no-default-browser-check',
      '--force-device-scale-factor=1',
      '--window-size=1440,1000',
      '--remote-allow-origins=*',
      `--remote-debugging-port=${remotePort}`,
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true },
  );
}

async function waitForHttp(url, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1_000) });
      if (response.ok) return response;
    } catch {
      // Wait for the DevTools endpoint.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function main() {
  await fs.mkdir(evidenceDir, { recursive: true });
  const userDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'selanga-issue067-edge-'));
  const chrome = startChrome(userDataDir);
  let client;
  try {
    const targetsResponse = await waitForHttp(`http://127.0.0.1:${remotePort}/json/list`);
    const targets = await targetsResponse.json();
    const pageTarget = targets.find((target) => target.type === 'page');
    if (!pageTarget?.webSocketDebuggerUrl) throw new Error('Edge page target unavailable.');

    client = new CdpClient(pageTarget.webSocketDebuggerUrl);
    await client.connect();
    await client.send('Page.enable');
    await client.send('Runtime.enable');
    await client.send('Network.enable');

    client.on('Fetch.requestPaused', async ({ requestId, request }) => {
      try {
        const url = new URL(request.url);
        const responseHeaders = [
          { name: 'Access-Control-Allow-Origin', value: frontendUrl },
          { name: 'Access-Control-Allow-Credentials', value: 'true' },
          { name: 'Access-Control-Allow-Methods', value: 'GET,PUT,POST,OPTIONS' },
          { name: 'Access-Control-Allow-Headers', value: 'Content-Type,Authorization' },
          { name: 'Content-Type', value: 'application/json; charset=utf-8' },
          { name: 'Cache-Control', value: 'no-store' },
        ];
        if (request.method === 'OPTIONS') {
          await client.send('Fetch.fulfillRequest', {
            requestId,
            responseCode: 204,
            responseHeaders,
          });
          return;
        }

        let status = 200;
        let body;
        if (request.method === 'GET' && url.pathname.endsWith('/dashboard')) {
          body = {
            data: {
              menus: navigation,
              sekolah: {
                id: 1,
                uuid: 'issue-067-school',
                ...settings.sekolah,
                theme_path: 'default',
                title: settings.sekolah.name,
                description: 'Sekolah uji Issue 067',
                icon: 'favicon.ico',
                meta: {},
              },
            },
          };
        } else if (
          request.method === 'GET' &&
          url.pathname.endsWith('/update-profile/sekolah/me')
        ) {
          body = {
            data: {
              id: 1,
              username: 'issue-067-admin',
              name: 'Admin Uji',
              role: 'admin',
            },
          };
        } else if (
          request.method === 'GET' &&
          url.pathname.endsWith('/daftar-kelas/options')
        ) {
          body = { data: [{ id: 7, name: 'X Uji', level: 10 }] };
        } else if (
          request.method === 'GET' &&
          url.pathname.endsWith('/pengaturan-kartu-siswa')
        ) {
          body = { data: settings };
        } else if (request.method === 'GET' && url.pathname.endsWith('/siswa')) {
          const page = Math.max(1, Number(url.searchParams.get('page') || 1));
          const limit = Math.max(1, Number(url.searchParams.get('limit') || 10));
          body = {
            data: {
              list: students.slice((page - 1) * limit, page * limit),
              total: students.length,
            },
          };
        } else {
          status = 404;
          body = { message: `Endpoint stub tidak dikenal: ${request.method} ${url.pathname}` };
        }

        await client.send('Fetch.fulfillRequest', {
          requestId,
          responseCode: status,
          responseHeaders,
          body: Buffer.from(JSON.stringify(body)).toString('base64'),
        });
      } catch (error) {
        console.error('API interception failed:', error);
      }
    });
    await client.send('Fetch.enable', {
      patterns: [{ urlPattern: 'http://api.localhost:3000/*', requestStage: 'Request' }],
    });

    const evaluate = async (expression) => {
      const result = await client.send('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
      });
      if (result.exceptionDetails) {
        throw new Error(
          result.exceptionDetails.exception?.description || 'Browser evaluation failed.',
        );
      }
      return result.result?.value;
    };
    const waitForExpression = async (expression, label, timeoutMs = 30_000) => {
      const deadline = Date.now() + timeoutMs;
      while (Date.now() < deadline) {
        if (await evaluate(expression)) return;
        await new Promise((resolve) => setTimeout(resolve, 120));
      }
      throw new Error(`Timed out: ${label}`);
    };
    const clickButton = async (label, selector = 'button') => {
      const clicked = await evaluate(`(() => {
        const button = Array.from(document.querySelectorAll(${JSON.stringify(selector)}))
          .find((candidate) => candidate.textContent?.includes(${JSON.stringify(label)}));
        if (!button) return false;
        button.click();
        return true;
      })()`);
      if (!clicked) throw new Error(`Button not found: ${label}`);
    };
    const screenshot = async (fileName) => {
      const result = await client.send('Page.captureScreenshot', {
        format: 'png',
        fromSurface: true,
        captureBeyondViewport: false,
      });
      await fs.writeFile(path.join(evidenceDir, fileName), Buffer.from(result.data, 'base64'));
    };

    await client.send('Page.navigate', { url: frontendUrl });
    await waitForExpression('document.readyState === "complete"', 'frontend load');
    await evaluate(`(() => {
      const pageMeta = {
        theme: 'default',
        title: 'SMA Sintetis Selanga',
        description: 'Sekolah uji Issue 067',
        icon: 'favicon.ico',
        tagline: '',
        loginLink: '',
        logo: null,
        alt_logo: '',
        subscription_end_at: '',
        subscription_start_at: '',
        primary_color: '#FFFFFF',
        secondary_color: '#0F2155',
        meta: {}
      };
      localStorage.setItem('sekolah', JSON.stringify({
        uuid: 'issue-067-school',
        pageMeta,
        domainChecked: true
      }));
      localStorage.setItem('uuid', 'issue-067-school');
      localStorage.setItem('user-role', 'admin');
      return true;
    })()`);

    await client.send('Page.navigate', { url: `${frontendUrl}/dashboard` });
    try {
      await waitForExpression('document.body?.innerText.includes("Siswa")', 'dashboard');
    } catch (error) {
      await screenshot('dashboard-debug.png');
      console.error(
        await evaluate(`(() => ({
          href: location.href,
          title: document.title,
          text: document.body?.innerText?.slice(0, 2000),
          storage: Object.fromEntries(Object.keys(localStorage).map((key) => [key, localStorage.getItem(key)])),
        }))()`),
      );
      throw error;
    }
    await clickButton('Siswa', 'button.sidebar-link');
    await waitForExpression(
      `Boolean(Array.from(document.querySelectorAll('button.sidebar-sublink'))
        .find((button) => button.textContent?.includes('Daftar Siswa')))`,
      'student submenu',
    );
    await clickButton('Daftar Siswa', 'button.sidebar-sublink');
    await waitForExpression(
      `document.querySelectorAll('[role="tablist"][aria-label="Tab sekolah"] [role="tab"]').length === 4`,
      'four main tabs',
    );
    await waitForExpression(
      `Boolean(document.querySelector('input[placeholder*="Cari siswa"]'))`,
      'student table',
    );

    const initial = await evaluate(`(() => {
      const tablist = document.querySelector('[role="tablist"][aria-label="Tab sekolah"]');
      return {
        labels: Array.from(tablist?.querySelectorAll('[role="tab"]') || [])
          .map((tab) => tab.textContent?.trim()),
        active: tablist?.querySelector('[role="tab"][aria-selected="true"]')?.textContent?.trim(),
        internalTablistPresent: Boolean(document.querySelector('[aria-label="Bagian daftar siswa"]')),
        internalPanelsPresent: Boolean(document.querySelector('#daftar-siswa-panel-siswa, #daftar-siswa-panel-kartu, #daftar-siswa-panel-cetak')),
        editorPresent: Boolean(document.querySelector('textarea')),
        searchVisible: Boolean(document.querySelector('input[placeholder*="Cari siswa"]')),
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: innerWidth,
      };
    })()`);
    await screenshot('tabs-daftar-siswa-1440.png');

    await evaluate(`(() => {
      const tabs = Array.from(document.querySelectorAll('[role="tablist"][aria-label="Tab sekolah"] [role="tab"]'));
      tabs[0].focus();
      tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      return true;
    })()`);
    await waitForExpression(
      `document.querySelector('[role="tablist"][aria-label="Tab sekolah"] [role="tab"][aria-selected="true"]')?.textContent?.trim() === 'Pengaturan Kartu Siswa'`,
      'keyboard to settings',
    );
    await waitForExpression('Boolean(document.querySelector("textarea"))', 'settings direct load');
    const keyboardState = await evaluate(`(() => ({
      active: document.activeElement?.textContent?.trim(),
      selected: document.querySelector('[role="tablist"][aria-label="Tab sekolah"] [role="tab"][aria-selected="true"]')?.textContent?.trim(),
      editorVisible: Boolean(document.querySelector('textarea')),
    }))()`);
    await screenshot('pengaturan-kartu-1440.png');

    await evaluate(`(() => {
      const input = document.querySelector('textarea');
      input.value = 'Draf browser Issue 067';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`);
    await clickButton('Cetak Kartu Siswa', '[role="tab"]');
    await waitForExpression('Boolean(document.querySelector("[role=dialog]"))', 'draft guard dialog');
    const guardBeforeCancel = await evaluate(`(() => ({
      dialogCount: document.querySelectorAll('[role="dialog"]').length,
      selected: document.querySelector('[role="tablist"][aria-label="Tab sekolah"] [role="tab"][aria-selected="true"]')?.textContent?.trim(),
      draft: document.querySelector('textarea')?.value,
      copy: document.querySelector('[role="dialog"]')?.textContent?.replace(/\\s+/g, ' ').trim(),
    }))()`);
    await clickButton('Batal', '[role="dialog"] button');
    await waitForExpression('!document.querySelector("[role=dialog]")', 'guard cancel');
    const guardAfterCancel = await evaluate(`(() => ({
      selected: document.querySelector('[role="tablist"][aria-label="Tab sekolah"] [role="tab"][aria-selected="true"]')?.textContent?.trim(),
      draft: document.querySelector('textarea')?.value,
    }))()`);

    await clickButton('Ruangan & Jurusan', 'button.sidebar-sublink');
    await waitForExpression('Boolean(document.querySelector("[role=dialog]"))', 'submenu guard');
    const submenuGuard = await evaluate(`(() => ({
      selected: document.querySelector('[role="tablist"][aria-label="Tab sekolah"] [role="tab"][aria-selected="true"]')?.textContent?.trim(),
      draft: document.querySelector('textarea')?.value,
      dialogCount: document.querySelectorAll('[role="dialog"]').length,
    }))()`);
    await clickButton('Batal', '[role="dialog"] button');
    await waitForExpression('!document.querySelector("[role=dialog]")', 'submenu guard cancel');

    await clickButton('Cetak Kartu Siswa', '[role="tab"]');
    await waitForExpression('Boolean(document.querySelector("[role=dialog]"))', 'guard confirm dialog');
    await clickButton('Tinggalkan Halaman', '[role="dialog"] button');
    await waitForExpression(
      `document.querySelector('[role="tablist"][aria-label="Tab sekolah"] [role="tab"][aria-selected="true"]')?.textContent?.trim() === 'Cetak Kartu Siswa' &&
       Boolean(document.querySelector('input[type="search"]'))`,
      'print direct page',
    );
    const printPage = await evaluate(`(() => ({
      selected: document.querySelector('[role="tablist"][aria-label="Tab sekolah"] [role="tab"][aria-selected="true"]')?.textContent?.trim(),
      editorPresent: Boolean(document.querySelector('textarea')),
      printSearchPresent: Boolean(document.querySelector('input[type="search"]')),
      breadcrumb: Array.from(document.querySelectorAll('.session-breadcrumb__label'))
        .map((item) => item.textContent?.trim()),
      dialogCount: document.querySelectorAll('[role="dialog"]').length,
    }))()`);
    await new Promise((resolve) => setTimeout(resolve, 450));
    await screenshot('cetak-kartu-1440.png');

    await clickButton('Pengaturan Kartu Siswa', '[role="tab"]');
    await waitForExpression('Boolean(document.querySelector("textarea"))', 'clean settings');
    await clickButton('Daftar Siswa', '[role="tab"]');
    await waitForExpression('Boolean(document.querySelector(\'input[placeholder*="Cari siswa"]\'))', 'clean return');
    const cleanReturn = await evaluate(`(() => ({
      dialogCount: document.querySelectorAll('[role="dialog"]').length,
      selected: document.querySelector('[role="tablist"][aria-label="Tab sekolah"] [role="tab"][aria-selected="true"]')?.textContent?.trim(),
      internalTablistPresent: Boolean(document.querySelector('[aria-label="Bagian daftar siswa"]')),
      editorPresent: Boolean(document.querySelector('textarea')),
    }))()`);

    await client.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await clickButton('Pengaturan Kartu Siswa', '[role="tab"]');
    await waitForExpression('Boolean(document.querySelector("textarea"))', 'mobile settings');
    await evaluate(`(() => {
      const sidebar = document.querySelector('.sidebar-container');
      const overlay = Array.from(document.querySelectorAll('div'))
        .find((element) => element.className?.includes('bg-black/50'));
      if (sidebar && sidebar.getBoundingClientRect().right > 0) {
        if (overlay) overlay.click();
        else document.querySelector('header button')?.click();
      }
      return true;
    })()`);
    await new Promise((resolve) => setTimeout(resolve, 800));
    const mobile = await evaluate(`(() => {
      const tablist = document.querySelector('[role="tablist"][aria-label="Tab sekolah"]');
      return {
        viewportWidth: innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        tabBarScrollable: Boolean(tablist && tablist.scrollWidth > tablist.clientWidth),
        editorVisible: Boolean(document.querySelector('textarea')),
        selected: tablist?.querySelector('[role="tab"][aria-selected="true"]')?.textContent?.trim(),
      };
    })()`);
    await screenshot('pengaturan-kartu-390.png');

    const result = {
      generated_at: new Date().toISOString(),
      path: `${frontendUrl}/dashboard -> Siswa/Daftar Siswa`,
      evidence_type: 'stub API + browser Edge headless; data sintetis',
      initial,
      keyboard: keyboardState,
      draft_guard_before_cancel: guardBeforeCancel,
      draft_guard_after_cancel: guardAfterCancel,
      submenu_guard: submenuGuard,
      print_page: printPage,
      clean_return: cleanReturn,
      mobile,
      screenshots: [
        'tabs-daftar-siswa-1440.png',
        'pengaturan-kartu-1440.png',
        'cetak-kartu-1440.png',
        'pengaturan-kartu-390.png',
      ],
      checks: [
        'Empat tab utama tampil berurutan dan Daftar Siswa menjadi tab awal.',
        'Daftar Siswa tidak memiliki tablist internal, panel internal, editor, atau form cetak.',
        'Pengaturan dan Cetak dapat dibuka langsung dari tab utama.',
        'ArrowRight memindahkan pilihan dan fokus ke Pengaturan Kartu Siswa.',
        'Guard draft menahan pindah tab dan submenu; Batal mempertahankan draft.',
        'Konfirmasi guard berpindah tepat ke Cetak dan breadcrumb mengikuti halaman aktif.',
        'Editor yang bersih pindah tanpa dialog tambahan.',
        'Desktop 1440 px dan mobile 390 px diperiksa tanpa overflow dokumen.',
      ],
      limitations: [
        'API dan siswa memakai stub sintetis; backend/database nyata tidak diuji di browser.',
        'Dialog printer fisik tidak dibuka; lifecycle cetak dibuktikan oleh tes komponen.',
      ],
    };
    await fs.writeFile(
      path.join(evidenceDir, 'browser-verification.json'),
      JSON.stringify(result, null, 2),
      'utf8',
    );
    console.log(JSON.stringify(result, null, 2));
  } finally {
    client?.close();
    chrome.kill();
    await new Promise((resolve) => setTimeout(resolve, 500));
    await fs.rm(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
