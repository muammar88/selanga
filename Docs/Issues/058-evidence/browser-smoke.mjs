import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const evidenceDir = path.dirname(fileURLToPath(import.meta.url));
const chromePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const remotePort = 9229;
const frontendUrl = 'http://localhost:5173';
const screenshots = [];

class CdpClient {
  constructor(webSocketUrl) {
    this.socket = new WebSocket(webSocketUrl);
    this.nextId = 0;
    this.pending = new Map();
  }

  async connect() {
    if (this.socket.readyState === WebSocket.OPEN) return;
    await new Promise((resolve, reject) => {
      this.socket.addEventListener('open', resolve, { once: true });
      this.socket.addEventListener('error', reject, { once: true });
    });
    this.socket.addEventListener('message', (event) => {
      const message = JSON.parse(String(event.data));
      if (!message.id) return;
      const pending = this.pending.get(message.id);
      if (!pending) return;
      this.pending.delete(message.id);
      if (message.error) pending.reject(new Error(message.error.message));
      else pending.resolve(message.result);
    });
  }

  send(method, params = {}) {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.socket.close();
  }
}

function startProcess(command, args, options = {}) {
  const child = spawn(command, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
    ...options,
  });
  child.stdout?.on('data', (chunk) => process.stdout.write(chunk));
  child.stderr?.on('data', (chunk) => process.stderr.write(chunk));
  return child;
}

async function waitForHttp(url, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1_000) });
      if (response.ok) return response;
    } catch {
      // Retry until Chrome exposes the DevTools endpoint.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function waitForValue(readValue, predicate, label, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  let latest;
  while (Date.now() < deadline) {
    latest = await readValue();
    if (predicate(latest)) return latest;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`${label} timed out. Last value: ${JSON.stringify(latest)}`);
}

async function main() {
  const userDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'selanga-issue058-chrome-'));
  const stub = startProcess(process.execPath, [path.join(evidenceDir, 'stub-api.mjs')], {
    cwd: evidenceDir,
  });
  const chrome = startProcess(chromePath, [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-gpu-sandbox',
    '--disable-gpu-compositing',
    '--disable-software-rasterizer',
    '--use-gl=disabled',
    '--disable-accelerated-2d-canvas',
    '--disable-features=Vulkan,UseSkiaRenderer',
    '--disable-dev-shm-usage',
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    '--force-device-scale-factor=1',
    '--window-size=1440,1000',
    '--host-resolver-rules=MAP api.localhost 127.0.0.1',
    '--remote-allow-origins=*',
    `--remote-debugging-port=${remotePort}`,
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ]);

  let client;
  try {
    const targetsResponse = await waitForHttp(`http://127.0.0.1:${remotePort}/json/list`);
    const targets = await targetsResponse.json();
    const pageTarget = targets.find((target) => target.type === 'page');
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('Chrome page target was not available.');
    }

    client = new CdpClient(pageTarget.webSocketDebuggerUrl);
    await client.connect();
    await client.send('Page.enable');
    await client.send('Runtime.enable');
    await client.send('Network.enable');

    const evaluate = async (expression) => {
      const result = await client.send('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
      });
      if (result.exceptionDetails) {
        throw new Error(result.exceptionDetails.exception?.description || 'Evaluation failed.');
      }
      return result.result?.value;
    };

    const waitForExpression = (expression, label, timeoutMs) =>
      waitForValue(
        () => evaluate(expression),
        Boolean,
        label,
        timeoutMs,
      );

    const screenshot = async (fileName) => {
      const result = await client.send('Page.captureScreenshot', {
        format: 'png',
        fromSurface: true,
        captureBeyondViewport: false,
      });
      await fs.writeFile(path.join(evidenceDir, fileName), Buffer.from(result.data, 'base64'));
      screenshots.push(fileName);
    };

    const navigate = async (url, waitExpression) => {
      await client.send('Page.navigate', { url });
      await waitForExpression('document.readyState === "complete"', `load ${url}`);
      if (waitExpression) await waitForExpression(waitExpression, `render ${url}`, 30_000);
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

    const openStudentSettings = async () => {
      const submenuReady = await evaluate(`Boolean(Array.from(document.querySelectorAll('button.sidebar-sublink'))
        .find((button) => button.textContent?.includes('Data Siswa')))`);
      if (!submenuReady) await clickButton('Akademik', 'button.sidebar-link');
      await waitForExpression(
        `Boolean(Array.from(document.querySelectorAll('button.sidebar-sublink'))
          .find((button) => button.textContent?.includes('Data Siswa')))`,
        'sidebar submenu',
      );
      await clickButton('Data Siswa', 'button.sidebar-sublink');
      await waitForExpression(
        `Boolean(Array.from(document.querySelectorAll('[role="tab"]'))
          .find((button) => button.textContent?.includes('Pengaturan Kartu Siswa')))`,
        'Daftar Siswa tab bar',
        30_000,
      );
    };

    await navigate(frontendUrl, 'document.readyState === "complete"');
    await evaluate(`(() => {
      const pageMeta = {
        theme: 'default',
        title: 'SMA Uji Selanga',
        description: 'Sekolah uji Issue 058',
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
        uuid: 'smoke-school',
        pageMeta,
        domainChecked: true
      }));
      localStorage.setItem('uuid', 'smoke-school');
      localStorage.setItem('user-role', 'admin');
      return true;
    })()`);

    await navigate(`${frontendUrl}/dashboard`, `document.body?.innerText.includes('Akademik')`);
    await openStudentSettings();
    await waitForExpression(
      `document.body?.innerText.includes('Data Siswa') &&
       document.body?.innerText.includes('Pengaturan Kartu Siswa')`,
      'two internal tabs',
    );
    await screenshot('tab-pengaturan-1440.png');

    await clickButton('Pengaturan Kartu Siswa', '[role="tab"]');
    await waitForExpression('Boolean(document.querySelector("textarea"))', 'card editor');
    await evaluate(
      `document.querySelector('.kartu-siswa-preview')?.scrollIntoView({ block: 'center' })`,
    );
    await new Promise((resolve) => setTimeout(resolve, 250));
    await screenshot('kartu-depan-1440.png');

    await clickButton('Sisi belakang');
    await waitForExpression(
      `document.body?.innerText.includes('Banda Aceh, 25 November 2026')`,
      'back preview',
    );
    await evaluate(
      `document.querySelector('.kartu-siswa-preview')?.scrollIntoView({ block: 'center' })`,
    );
    await new Promise((resolve) => setTimeout(resolve, 250));
    await screenshot('kartu-belakang-1440.png');

    const editedContent =
      'Kartu ini merupakan identitas resmi siswa. Simpan kartu dengan baik dan laporkan jika ditemukan.';
    const editedPublication = 'Banda Aceh, 26 November 2026';
    await evaluate(`(() => {
      const textarea = document.querySelector('textarea');
      textarea.value = ${JSON.stringify(editedContent)};
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      const publication = Array.from(document.querySelectorAll('input'))
        .find((input) => input.placeholder?.includes('Banda Aceh'));
      publication.value = ${JSON.stringify(editedPublication)};
      publication.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`);
    await waitForExpression(
      `document.querySelector('textarea')?.value === ${JSON.stringify(editedContent)}`,
      'local card content',
    );

    await clickButton('Simpan Pengaturan');
    await waitForExpression(
      `document.body?.innerText.includes('berhasil disimpan')`,
      'save confirmation',
    );
    await screenshot('kartu-tersimpan-1440.png');

    await navigate(`${frontendUrl}/dashboard`, `document.body?.innerText.includes('Akademik')`);
    await openStudentSettings();
    await clickButton('Pengaturan Kartu Siswa', '[role="tab"]');
    await waitForExpression('Boolean(document.querySelector("textarea"))', 'reloaded editor');
    await clickButton('Sisi belakang');
    const persisted = await waitForValue(
      () =>
        evaluate(`(() => {
          const textarea = document.querySelector('textarea');
          const publication = Array.from(document.querySelectorAll('input'))
            .find((input) => input.placeholder?.includes('Banda Aceh'));
          return {
            content: textarea?.value || '',
            publication: publication?.value || '',
            preview: document.querySelector('.kartu-siswa-preview')?.textContent || ''
          };
        })()`),
      (value) =>
        value?.content === editedContent &&
        value?.publication === editedPublication &&
        value?.preview.includes(editedPublication),
      'persisted values after reload',
    );
    await evaluate(
      `document.querySelector('.kartu-siswa-preview')?.scrollIntoView({ block: 'center' })`,
    );
    await new Promise((resolve) => setTimeout(resolve, 250));
    await screenshot('kartu-setelah-reload-1440.png');

    await client.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await evaluate(`(() => {
      const toggle = document.querySelector('header button');
      if (toggle && document.querySelector('aside')?.getBoundingClientRect().right > 0) {
        toggle.click();
      }
      document.querySelector('#daftar-siswa-tab-kartu')?.scrollIntoView();
      return true;
    })()`);
    await new Promise((resolve) => setTimeout(resolve, 300));
    await evaluate(
      `document.querySelector('.kartu-siswa-preview')?.scrollIntoView({ block: 'center' })`,
    );
    await new Promise((resolve) => setTimeout(resolve, 250));
    const narrowLayout = await evaluate(`({
      viewportWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      tabVisible: Boolean(document.querySelector('#daftar-siswa-tab-kartu')?.getBoundingClientRect().width),
      previewWidth: document.querySelector('.kartu-siswa-preview')?.getBoundingClientRect().width || 0
    })`);
    await screenshot('kartu-belakang-390.png');

    const result = {
      generated_at: new Date().toISOString(),
      path: `${frontendUrl}/dashboard -> sidebar Akademik/Data Siswa -> Pengaturan Kartu Siswa`,
      tabs_visible: true,
      examples: true,
      front_preview: true,
      back_preview: true,
      saved_content: editedContent,
      saved_publication_text: editedPublication,
      persisted_after_reload: true,
      persisted_values: persisted,
      narrow_layout: narrowLayout,
      screenshots,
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
    stub.kill();
    await new Promise((resolve) => setTimeout(resolve, 500));
    await fs.rm(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
