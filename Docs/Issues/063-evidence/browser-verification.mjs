import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const evidenceDir = path.dirname(fileURLToPath(import.meta.url));
const chromePath =
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const frontendUrl = "http://localhost:5173";
const remotePort = 9233;
const pngBase64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

const defaultLayout = {
  version: 1,
  depan: {
    textColor: "#FFFFFF",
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
    textColor: "#0F2155",
    blocks: {
      ketentuan: { x: 24, y: 68, width: 600, visible: true },
      penerbitan: { x: 390, y: 300, width: 226, visible: true },
      tanda_tangan: { x: 430, y: 218, width: 150, visible: true },
      stempel: { x: 390, y: 206, width: 96, visible: true },
    },
  },
};

let settings = {
  has_template: true,
  updated_at: "2026-11-26T02:00:00.000Z",
  layout_config: structuredClone(defaultLayout),
  konten_belakang: "Ketentuan awal kartu siswa.",
  teks_penerbitan: "Banda Aceh, 26 November 2026",
  nama_kepala_sekolah: "Drs. Ahmad",
  jabatan_kepala_sekolah: "Kepala Sekolah",
  assets: {
    background_depan: true,
    background_belakang: false,
    tanda_tangan: false,
    stempel: true,
  },
  sekolah: {
    name: "SMA Uji Selanga",
    logo: null,
    alamat: "Jl. Pendidikan No. 12",
    kabupaten_kota: "Banda Aceh",
    primary_color: "#FFFFFF",
    secondary_color: "#0F2155",
  },
};

const assetFailures = {
  background_depan: 1,
  background_belakang: 0,
  tanda_tangan: 0,
  stempel: 0,
};
const invalidAssets = new Set();
const assetRequestLog = [];
let putRequestCount = 0;

const navigation = [
  {
    id: 1,
    name: "Akademik",
    icon: "school",
    path: "akademik",
    tabs: [],
    submenus: [
      {
        id: 11,
        name: "Data Siswa",
        icon: "users",
        path: "akademik",
        tabs: [
          {
            id: 111,
            name: "Daftar Siswa",
            path: "daftar_siswa",
            icon: "users",
          },
        ],
      },
    ],
  },
  {
    id: 2,
    name: "Pengaturan",
    icon: "settings",
    path: "pengaturan",
    tabs: [
      {
        id: 211,
        name: "Kartu Siswa",
        path: "pengaturan_kartu_siswa",
        icon: "credit-card",
      },
    ],
  },
];

class CdpClient {
  constructor(webSocketUrl) {
    this.socket = new WebSocket(webSocketUrl);
    this.nextId = 0;
    this.pending = new Map();
    this.listeners = new Map();
  }

  async connect() {
    if (this.socket.readyState === WebSocket.OPEN) return;
    await new Promise((resolve, reject) => {
      this.socket.addEventListener("open", resolve, { once: true });
      this.socket.addEventListener("error", reject, { once: true });
    });
    this.socket.addEventListener("message", (event) => {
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
  const child = spawn(
    chromePath,
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-gpu-compositing",
      "--disable-software-rasterizer",
      "--use-gl=disabled",
      "--disable-features=Vulkan,UseSkiaRenderer",
      "--disable-dev-shm-usage",
      "--hide-scrollbars",
      "--no-first-run",
      "--no-default-browser-check",
      "--force-device-scale-factor=1",
      "--window-size=1440,1000",
      "--remote-allow-origins=*",
      `--remote-debugging-port=${remotePort}`,
      `--user-data-dir=${userDataDir}`,
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"], windowsHide: true },
  );
  child.stdout?.on("data", (chunk) => process.stdout.write(chunk));
  child.stderr?.on("data", (chunk) => process.stderr.write(chunk));
  return child;
}

async function waitForHttp(url, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1_000) });
      if (response.ok) return response;
    } catch {
      // Retry until Edge exposes the DevTools endpoint.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function waitForValue(readValue, predicate, label, timeoutMs = 30_000) {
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
  const userDataDir = await fs.mkdtemp(
    path.join(os.tmpdir(), "selanga-issue063-edge-"),
  );
  const chrome = startChrome(userDataDir);
  let client;
  const screenshots = [];

  try {
    const targetsResponse = await waitForHttp(
      `http://127.0.0.1:${remotePort}/json/list`,
    );
    const targets = await targetsResponse.json();
    const pageTarget = targets.find((target) => target.type === "page");
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error("Edge page target was not available.");
    }

    client = new CdpClient(pageTarget.webSocketDebuggerUrl);
    await client.connect();
    await client.send("Page.enable");
    await client.send("Runtime.enable");
    await client.send("Network.enable");

    const respond = (
      requestId,
      status,
      body,
      contentType = "application/json; charset=utf-8",
    ) => {
      const encodedBody = Buffer.isBuffer(body)
        ? body.toString("base64")
        : typeof body === "string"
          ? Buffer.from(body).toString("base64")
          : Buffer.from(JSON.stringify(body)).toString("base64");
      return client.send("Fetch.fulfillRequest", {
        requestId,
        responseCode: status,
        responseHeaders: [
          { name: "Access-Control-Allow-Origin", value: frontendUrl },
          { name: "Access-Control-Allow-Credentials", value: "true" },
          {
            name: "Access-Control-Allow-Methods",
            value: "GET,PUT,POST,OPTIONS",
          },
          {
            name: "Access-Control-Allow-Headers",
            value: "Content-Type,Authorization",
          },
          { name: "Cache-Control", value: "no-store" },
          { name: "Content-Type", value: contentType },
        ],
        body: encodedBody,
      });
    };

    client.on("Fetch.requestPaused", async ({ requestId, request }) => {
      try {
        const pathname = new URL(request.url).pathname;
        if (request.method === "OPTIONS") {
          await client.send("Fetch.fulfillRequest", {
            requestId,
            responseCode: 204,
            responseHeaders: [
              { name: "Access-Control-Allow-Origin", value: frontendUrl },
              { name: "Access-Control-Allow-Credentials", value: "true" },
              {
                name: "Access-Control-Allow-Methods",
                value: "GET,PUT,POST,OPTIONS",
              },
              {
                name: "Access-Control-Allow-Headers",
                value: "Content-Type,Authorization",
              },
            ],
          });
          return;
        }

        const assetKey = pathname.split("/assets/")[1];
        if (request.method === "GET" && assetKey) {
          assetRequestLog.push(assetKey);
          if (assetFailures[assetKey] > 0) {
            assetFailures[assetKey] -= 1;
            await respond(requestId, 503, {
              message: "Aset sementara tidak tersedia.",
            });
            return;
          }
          if (invalidAssets.has(assetKey)) {
            await respond(requestId, 200, "not-an-image", "image/png");
            return;
          }
          await respond(
            requestId,
            200,
            Buffer.from(pngBase64, "base64"),
            "image/png",
          );
          return;
        }

        if (request.method === "GET" && pathname.endsWith("/dashboard")) {
          await respond(requestId, 200, {
            data: {
              menus: navigation,
              sekolah: {
                id: 1,
                uuid: "issue-063-school",
                name: settings.sekolah.name,
                logo: settings.sekolah.logo,
                alamat: settings.sekolah.alamat,
                kabupaten_kota: settings.sekolah.kabupaten_kota,
                primary_color: settings.sekolah.primary_color,
                secondary_color: settings.sekolah.secondary_color,
                theme_path: "default",
                title: settings.sekolah.name,
                description: "Sekolah uji Issue 063",
                icon: "favicon.ico",
                meta: {},
              },
            },
          });
          return;
        }

        if (
          request.method === "GET" &&
          pathname.endsWith("/update-profile/sekolah/me")
        ) {
          await respond(requestId, 200, {
            data: {
              id: 1,
              username: "issue-063-admin",
              name: "Admin Uji",
              role: "admin",
            },
          });
          return;
        }

        if (request.method === "GET" && pathname.endsWith("/siswa")) {
          await respond(requestId, 200, { data: { list: [], total: 0 } });
          return;
        }

        if (
          request.method === "GET" &&
          pathname.endsWith("/pengaturan-kartu-siswa")
        ) {
          await respond(requestId, 200, { data: settings });
          return;
        }

        if (
          request.method === "PUT" &&
          pathname.endsWith("/pengaturan-kartu-siswa")
        ) {
          putRequestCount += 1;
          settings.updated_at = new Date().toISOString();
          await respond(requestId, 200, { data: settings });
          return;
        }

        await respond(requestId, 404, {
          message: `Endpoint uji tidak dikenal: ${pathname}`,
        });
      } catch (error) {
        console.error("API interception failed:", error);
      }
    });

    await client.send("Fetch.enable", {
      patterns: [
        { urlPattern: "http://api.localhost:3000/*", requestStage: "Request" },
      ],
    });

    const evaluate = async (expression) => {
      const result = await client.send("Runtime.evaluate", {
        expression,
        awaitPromise: true,
        returnByValue: true,
      });
      if (result.exceptionDetails) {
        throw new Error(
          result.exceptionDetails.exception?.description ||
            "Evaluation failed.",
        );
      }
      return result.result?.value;
    };

    const waitForExpression = (expression, label, timeoutMs = 40_000) =>
      waitForValue(() => evaluate(expression), Boolean, label, timeoutMs);

    const navigate = async (url) => {
      await client.send("Page.navigate", { url });
      await waitForExpression(
        'document.readyState === "complete"',
        `load ${url}`,
      );
    };

    const clickButton = async (label, selector = "button") => {
      const clicked = await evaluate(`(() => {
        const button = Array.from(document.querySelectorAll(${JSON.stringify(selector)}))
          .find((candidate) =>
            candidate.textContent?.includes(${JSON.stringify(label)}) ||
            candidate.getAttribute('aria-label')?.includes(${JSON.stringify(label)})
          );
        if (!button) return false;
        button.click();
        return true;
      })()`);
      if (!clicked) throw new Error(`Button not found: ${label}`);
    };

    const clickAssetRetry = async (assetLabel) => {
      const clicked = await evaluate(`(() => {
        const button = Array.from(document.querySelectorAll('button'))
          .find((candidate) =>
            candidate.textContent?.includes('Coba lagi') &&
            candidate.closest('.rounded-2xl')
              ?.textContent?.includes(${JSON.stringify(assetLabel)})
          );
        if (!button) return false;
        button.click();
        return true;
      })()`);
      if (!clicked) throw new Error(`Retry not found for ${assetLabel}`);
    };

    const screenshot = async (fileName) => {
      const result = await client.send("Page.captureScreenshot", {
        format: "png",
        fromSurface: true,
        captureBeyondViewport: false,
      });
      await fs.writeFile(
        path.join(evidenceDir, fileName),
        Buffer.from(result.data, "base64"),
      );
      screenshots.push(fileName);
    };

    const initializeSession = async () => {
      await navigate(frontendUrl);
      await evaluate(`(() => {
        const pageMeta = {
          theme: 'default',
          title: 'SMA Uji Selanga',
          description: 'Sekolah uji Issue 063',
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
          uuid: 'issue-063-school',
          pageMeta,
          domainChecked: true
        }));
        localStorage.setItem('uuid', 'issue-063-school');
        localStorage.setItem('user-role', 'admin');
        return true;
      })()`);
    };

    const openDashboard = async () => {
      await navigate(`${frontendUrl}/dashboard`);
      await waitForExpression(
        `Boolean(document.querySelector('button.sidebar-link'))`,
        "dashboard navigation",
      );
    };

    const openDirectEditor = async () => {
      await clickButton("Pengaturan", "button.sidebar-link");
      await waitForExpression(
        `Boolean(Array.from(document.querySelectorAll('[role="tab"]'))
          .find((tab) => tab.getAttribute('aria-label') === 'Kartu Siswa'))`,
        "direct card tab",
      );
      await clickButton("Kartu Siswa", '[role="tab"]');
      await waitForExpression(
        'Boolean(document.querySelector("textarea"))',
        "direct editor",
      );
    };

    const openInternalEditor = async () => {
      await clickButton("Akademik", "button.sidebar-link");
      await waitForExpression(
        `Boolean(Array.from(document.querySelectorAll('button.sidebar-sublink'))
          .find((button) => button.textContent?.includes('Data Siswa')))`,
        "student submenu",
      );
      await clickButton("Data Siswa", "button.sidebar-sublink");
      await waitForExpression(
        `Boolean(document.querySelector('#daftar-siswa-tab-kartu'))`,
        "Daftar Siswa tabs",
      );
      await clickButton("Pengaturan Kartu Siswa", '[role="tab"]');
      await waitForExpression(
        'Boolean(document.querySelector("textarea"))',
        "internal editor",
      );
    };

    await initializeSession();
    await openDashboard();
    await openDirectEditor();
    await waitForExpression(
      `document.body?.innerText.includes('Beberapa gambar kartu siswa belum dapat dimuat')`,
      "initial partial asset failure",
    );

    const initialFailure = await evaluate(`(() => {
      const bodyText = document.body?.innerText || '';
      const findCard = (label) =>
        Array.from(document.querySelectorAll('.rounded-2xl'))
          .find((card) => card.querySelector('label')?.textContent?.includes(label));
      return {
        warning: bodyText.includes('Beberapa gambar kartu siswa belum dapat dimuat'),
        failedAssetNamed: bodyText.includes('Aset terdampak: Latar depan'),
        failedCardHasRetry: Boolean(
          Array.from(document.querySelectorAll('button')).find(
            (button) =>
              button.textContent?.includes('Coba lagi') &&
              button.closest('.rounded-2xl')?.textContent?.includes('Latar depan')
          )
        ),
        successfulStampVisible: Boolean(findCard('Stempel sekolah')?.querySelector('img')),
        editorAvailable: Boolean(document.querySelector('textarea')),
        documentWidth: document.documentElement.scrollWidth,
      };
    })()`);
    await evaluate(
      `document.querySelector('[role="alert"]')?.scrollIntoView({ block: 'center' })`,
    );
    await new Promise((resolve) => setTimeout(resolve, 250));
    await screenshot("gagal-muat-1440.png");

    await clickAssetRetry("Latar depan");
    await waitForExpression(
      `!document.body?.innerText.includes('Aset terdampak')`,
      "successful retry",
    );
    const retrySuccess = await evaluate(`(() => {
      const card = Array.from(document.querySelectorAll('.rounded-2xl'))
        .find((candidate) => candidate.textContent?.includes('Latar depan'));
      return {
        warningCleared: !document.body?.innerText.includes('Aset terdampak'),
        previewVisible: Boolean(card?.querySelector('img')),
        textareaValue: document.querySelector('textarea')?.value || '',
      };
    })()`);
    await screenshot("setelah-retry-1440.png");

    assetFailures.background_depan = 1;
    settings.konten_belakang = "Konten tersimpan saat preview gagal dimuat.";
    await evaluate(`(() => {
      const textarea = document.querySelector('textarea');
      textarea.value = ${JSON.stringify(settings.konten_belakang)};
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`);
    await clickButton("Simpan Pengaturan");
    await waitForExpression(
      `document.body?.innerText.includes('Pengaturan tersimpan, tetapi beberapa gambar belum dapat dimuat')`,
      "save success with preview warning",
    );
    const saveFailure = await evaluate(`({
      notification: document.body?.innerText.includes(
        'Pengaturan tersimpan, tetapi beberapa gambar belum dapat dimuat'
      ),
      persistentWarning: document.body?.innerText.includes('Aset terdampak: Latar depan'),
      editorAvailable: Boolean(document.querySelector('textarea')),
    })`);

    const putCountBeforeRetry = putRequestCount;
    await clickAssetRetry("Latar depan");
    await waitForExpression(
      `!document.body?.innerText.includes('Aset terdampak')`,
      "post-save asset retry",
    );
    const saveRetry = {
      putCountBeforeRetry,
      putCountAfterRetry: putRequestCount,
      assetRequests: [...assetRequestLog],
    };

    invalidAssets.add("tanda_tangan");
    settings.assets.tanda_tangan = true;
    await openDashboard();
    await openDirectEditor();
    await waitForExpression(
      `document.body?.innerText.includes('Gambar tidak dapat dibaca')`,
      "invalid image decode",
    );
    const invalidDecode = await evaluate(`({
      errorVisible: document.body?.innerText.includes('Gambar tidak dapat dibaca'),
      retryVisible: Boolean(
        Array.from(document.querySelectorAll('button'))
          .find((button) => button.textContent?.includes('Coba lagi'))
      ),
    })`);

    await client.send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await evaluate(`(() => {
      const sidebar = document.querySelector('.sidebar-container');
      const toggle = document.querySelector('header button');
      if (sidebar && sidebar.getBoundingClientRect().right > 0 && toggle) toggle.click();
      document.documentElement.classList.add('dark');
      return true;
    })()`);
    await new Promise((resolve) => setTimeout(resolve, 400));
    await evaluate(
      `document.querySelector('[role="alert"]')?.scrollIntoView({ block: 'center' })`,
    );
    await new Promise((resolve) => setTimeout(resolve, 250));
    const mobile = await evaluate(`({
      viewportWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      warningVisible: Boolean(document.querySelector('[role="alert"]')?.getBoundingClientRect().width),
      darkModeActive: document.documentElement.classList.contains('dark'),
    })`);
    await screenshot("gagal-mobile-390-dark.png");

    await client.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await evaluate('document.documentElement.classList.remove("dark")');
    await new Promise((resolve) => setTimeout(resolve, 300));
    await evaluate(`(() => {
      const sidebar = document.querySelector('.sidebar-container');
      const toggle = document.querySelector('header button');
      if (sidebar && sidebar.getBoundingClientRect().right <= 0 && toggle) toggle.click();
      return true;
    })()`);
    await new Promise((resolve) => setTimeout(resolve, 300));
    await openInternalEditor();
    const internalPath = await evaluate(`({
      editorAvailable: Boolean(document.querySelector('#daftar-siswa-panel-kartu textarea')),
      warningVisible: Boolean(document.querySelector('[role="alert"]')),
      tabsVisible: Boolean(document.querySelector('#daftar-siswa-tab-kartu')),
    })`);

    const result = {
      generated_at: new Date().toISOString(),
      frontend: frontendUrl,
      api_mode: "CDP Fetch interception with deterministic local responses",
      initialFailure,
      retrySuccess,
      saveFailure,
      saveRetry,
      invalidDecode,
      mobile,
      internalPath,
      asset_requests: assetRequestLog,
      put_requests: putRequestCount,
      screenshots,
      limitations: [
        "Persistensi backend/database nyata tidak diuji; seluruh respons API berasal dari intersepsi lokal.",
        "Unggahan aset lintas reload terhadap database nyata belum terbukti.",
      ],
    };

    await fs.writeFile(
      path.join(evidenceDir, "browser-verification.json"),
      JSON.stringify(result, null, 2),
      "utf8",
    );
    console.log(JSON.stringify(result, null, 2));
  } finally {
    client?.close();
    chrome.kill();
    await new Promise((resolve) => setTimeout(resolve, 500));
    await fs.rm(userDataDir, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 200,
    });
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
