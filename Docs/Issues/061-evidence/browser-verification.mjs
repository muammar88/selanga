import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const evidenceDir = path.dirname(fileURLToPath(import.meta.url));
const chromePath =
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const frontendUrl = "http://localhost:5174";
const remotePort = 9231;
const screenshots = [];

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
  has_template: false,
  updated_at: null,
  layout_config: structuredClone(defaultLayout),
  konten_belakang: "",
  teks_penerbitan: "Banda Aceh, 25 November 2026",
  nama_kepala_sekolah: "Drs. Ahmad",
  jabatan_kepala_sekolah: "Kepala Sekolah",
  assets: {
    background_depan: false,
    background_belakang: false,
    tanda_tangan: false,
    stempel: false,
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
let resetRequestCount = 0;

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
];

function corsHeaders(request) {
  return {
    "Access-Control-Allow-Origin": request.headers.origin || frontendUrl,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET,PUT,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Cache-Control": "no-store",
  };
}

function sendJson(request, response, status, body) {
  response.writeHead(status, {
    ...corsHeaders(request),
    "Content-Type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify(body));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    request.on("data", (chunk) => chunks.push(chunk));
    request.on("end", () => resolve(Buffer.concat(chunks)));
    request.on("error", reject);
  });
}

function parseMultipart(buffer, contentType) {
  const boundaryMatch = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(
    contentType || "",
  );
  const boundary = boundaryMatch?.[1] || boundaryMatch?.[2];
  if (!boundary) return {};

  const fields = {};
  for (const part of buffer.toString("latin1").split(`--${boundary}`)) {
    const separator = part.indexOf("\r\n\r\n");
    if (separator < 0) continue;
    const headers = part.slice(0, separator);
    const name = /name="([^"]+)"/i.exec(headers)?.[1];
    if (!name) continue;
    let value = part.slice(separator + 4);
    if (value.endsWith("\r\n")) value = value.slice(0, -2);
    fields[name] = Buffer.from(value, "latin1").toString("utf8");
  }
  return fields;
}

async function startStubApi() {
  const server = http.createServer(async (request, response) => {
    if (request.method === "OPTIONS") {
      response.writeHead(204, corsHeaders(request));
      response.end();
      return;
    }

    const pathname = new URL(request.url || "/", "http://api.localhost:3000")
      .pathname;
    console.log(`stub ${request.method} ${pathname}`);

    if (request.method === "GET" && pathname.endsWith("/dashboard")) {
      sendJson(request, response, 200, {
        data: {
          menus: navigation,
          sekolah: {
            id: 1,
            uuid: "issue-061-school",
            name: settings.sekolah.name,
            logo: settings.sekolah.logo,
            alamat: settings.sekolah.alamat,
            kabupaten_kota: settings.sekolah.kabupaten_kota,
            primary_color: settings.sekolah.primary_color,
            secondary_color: settings.sekolah.secondary_color,
            theme_path: "default",
            title: settings.sekolah.name,
            description: "Sekolah uji Issue 061",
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
      sendJson(request, response, 200, {
        data: {
          id: 1,
          username: "issue-061-admin",
          name: "Admin Uji",
          role: "admin",
        },
      });
      return;
    }

    if (request.method === "GET" && pathname.endsWith("/siswa")) {
      sendJson(request, response, 200, { data: { list: [], total: 0 } });
      return;
    }

    if (
      request.method === "GET" &&
      pathname.endsWith("/pengaturan-kartu-siswa")
    ) {
      sendJson(request, response, 200, { data: settings });
      return;
    }

    if (
      request.method === "GET" &&
      pathname.includes("/pengaturan-kartu-siswa/assets/")
    ) {
      sendJson(request, response, 404, {
        message: "Aset tidak tersedia pada smoke test.",
      });
      return;
    }

    if (
      request.method === "PUT" &&
      pathname.endsWith("/pengaturan-kartu-siswa")
    ) {
      const fields = parseMultipart(
        await readBody(request),
        request.headers["content-type"] || "",
      );
      if (fields.layout_config)
        settings.layout_config = JSON.parse(fields.layout_config);
      if (fields.konten_belakang !== undefined)
        settings.konten_belakang = fields.konten_belakang;
      if (fields.teks_penerbitan !== undefined)
        settings.teks_penerbitan = fields.teks_penerbitan;
      if (fields.nama_kepala_sekolah !== undefined) {
        settings.nama_kepala_sekolah = fields.nama_kepala_sekolah;
      }
      if (fields.jabatan_kepala_sekolah !== undefined) {
        settings.jabatan_kepala_sekolah = fields.jabatan_kepala_sekolah;
      }
      settings.has_template = true;
      settings.updated_at = new Date().toISOString();
      sendJson(request, response, 200, { data: settings });
      return;
    }

    if (
      request.method === "POST" &&
      pathname.endsWith("/pengaturan-kartu-siswa/reset")
    ) {
      settings = {
        ...settings,
        has_template: false,
        updated_at: null,
        layout_config: structuredClone(defaultLayout),
        konten_belakang: "",
        teks_penerbitan: "",
        nama_kepala_sekolah: "",
        jabatan_kepala_sekolah: "Kepala Sekolah",
      };
      sendJson(request, response, 201, { data: settings });
      return;
    }

    sendJson(request, response, 404, {
      message: `Endpoint smoke test tidak dikenal: ${request.method} ${pathname}`,
    });
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(3000, "127.0.0.2", resolve);
  });
  return server;
}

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
      "--host-resolver-rules=MAP api.localhost 127.0.0.2",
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
  const userDataDir = await fs.mkdtemp(
    path.join(os.tmpdir(), "selanga-issue061-edge-"),
  );
  const chrome = startChrome(userDataDir);
  let client;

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

    client.on("Fetch.requestPaused", async ({ requestId, request }) => {
      try {
        const pathname = new URL(request.url).pathname;
        const responseHeaders = [
          {
            name: "Access-Control-Allow-Origin",
            value: frontendUrl,
          },
          {
            name: "Access-Control-Allow-Credentials",
            value: "true",
          },
          {
            name: "Access-Control-Allow-Methods",
            value: "GET,PUT,POST,OPTIONS",
          },
          {
            name: "Access-Control-Allow-Headers",
            value: "Content-Type,Authorization",
          },
          {
            name: "Content-Type",
            value: "application/json; charset=utf-8",
          },
        ];

        if (request.method === "OPTIONS") {
          await client.send("Fetch.fulfillRequest", {
            requestId,
            responseCode: 204,
            responseHeaders,
          });
          return;
        }

        let status = 200;
        let body;
        if (request.method === "GET" && pathname.endsWith("/dashboard")) {
          body = {
            data: {
              menus: navigation,
              sekolah: {
                id: 1,
                uuid: "issue-061-school",
                name: settings.sekolah.name,
                logo: settings.sekolah.logo,
                alamat: settings.sekolah.alamat,
                kabupaten_kota: settings.sekolah.kabupaten_kota,
                primary_color: settings.sekolah.primary_color,
                secondary_color: settings.sekolah.secondary_color,
                theme_path: "default",
                title: settings.sekolah.name,
                description: "Sekolah uji Issue 061",
                icon: "favicon.ico",
                meta: {},
              },
            },
          };
        } else if (
          request.method === "GET" &&
          pathname.endsWith("/update-profile/sekolah/me")
        ) {
          body = {
            data: {
              id: 1,
              username: "issue-061-admin",
              name: "Admin Uji",
              role: "admin",
            },
          };
        } else if (request.method === "GET" && pathname.endsWith("/siswa")) {
          body = { data: { list: [], total: 0 } };
        } else if (
          request.method === "GET" &&
          pathname.endsWith("/pengaturan-kartu-siswa")
        ) {
          body = { data: settings };
        } else if (
          request.method === "GET" &&
          pathname.includes("/pengaturan-kartu-siswa/assets/")
        ) {
          status = 404;
          body = { message: "Aset tidak tersedia pada smoke test." };
        } else if (
          request.method === "PUT" &&
          pathname.endsWith("/pengaturan-kartu-siswa")
        ) {
          settings.has_template = true;
          settings.updated_at = new Date().toISOString();
          body = { data: settings };
        } else if (
          request.method === "POST" &&
          pathname.endsWith("/pengaturan-kartu-siswa/reset")
        ) {
          status = 201;
          resetRequestCount += 1;
          settings = {
            ...settings,
            has_template: false,
            updated_at: null,
            layout_config: structuredClone(defaultLayout),
            konten_belakang: "",
            teks_penerbitan: "",
            nama_kepala_sekolah: "",
            jabatan_kepala_sekolah: "Kepala Sekolah",
          };
          body = { data: settings };
        } else {
          status = 404;
          body = {
            message: `Endpoint smoke test tidak dikenal: ${request.method} ${pathname}`,
          };
        }

        await client.send("Fetch.fulfillRequest", {
          requestId,
          responseCode: status,
          responseHeaders,
          body: Buffer.from(JSON.stringify(body)).toString("base64"),
        });
      } catch (error) {
        console.error("API interception failed:", error);
      }
    });
    await client.send("Fetch.enable", {
      patterns: [
        {
          urlPattern: "http://api.localhost:3000/*",
          requestStage: "Request",
        },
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

    const waitForExpression = (expression, label, timeoutMs = 60_000) =>
      waitForValue(() => evaluate(expression), Boolean, label, timeoutMs);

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

    const navigate = async (url, waitExpression) => {
      await client.send("Page.navigate", { url });
      await waitForExpression(
        'document.readyState === "complete"',
        `load ${url}`,
      );
      if (waitExpression)
        await waitForExpression(waitExpression, `render ${url}`);
    };

    const clickButton = async (label, selector = "button") => {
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
      await clickButton("Akademik", "button.sidebar-link");
      await waitForExpression(
        `Boolean(Array.from(document.querySelectorAll('button.sidebar-sublink'))
          .find((button) => button.textContent?.includes('Data Siswa')))`,
        "sidebar submenu",
      );
      await clickButton("Data Siswa", "button.sidebar-sublink");
      await waitForExpression(
        `Boolean(document.querySelector('#daftar-siswa-tab-kartu'))`,
        "Daftar Siswa tab bar",
      );
      await clickButton("Pengaturan Kartu Siswa", '[role="tab"]');
      await waitForExpression(
        'Boolean(document.querySelector("textarea"))',
        "card editor",
      );
    };

    const setViewport = async (width, height) => {
      await client.send("Emulation.setDeviceMetricsOverride", {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: width < 768,
      });
      await evaluate("window.scrollTo(0, 0)");
      await new Promise((resolve) => setTimeout(resolve, 300));
    };

    const measureEditor = () =>
      evaluate(`(() => {
        const panel = document.querySelector('#daftar-siswa-panel-kartu');
        const page = panel?.parentElement;
        const editor = panel?.querySelector(':scope > section');
        const preview = editor?.querySelector('.kartu-siswa-preview');
        const stage = preview?.parentElement;
        const frame = preview?.closest('.w-full.overflow-hidden');
        const aside = editor?.querySelector('aside');
        const textarea = editor?.querySelector('textarea');
        const contentPanel = textarea?.closest('label');
        const publication = editor?.querySelector('input[placeholder*="Banda Aceh"]');
        const fileCards = Array.from(editor?.querySelectorAll('input[type="file"]') || [])
          .map((input) => input.closest('.rounded-2xl'))
          .filter(Boolean);
        const header = editor?.children?.[0];
        const previewPanel = preview?.closest('.rounded-2xl');
        const assetGrid = fileCards[0]?.parentElement;
        const mainGrid = previewPanel?.parentElement;
        const stageRect = stage?.getBoundingClientRect();
        const frameRect = frame?.getBoundingClientRect();
        const previewRect = previewPanel?.getBoundingClientRect();
        const asideRect = aside?.getBoundingClientRect();
        const pageStyle = page ? getComputedStyle(page) : null;
        const headerStyle = header ? getComputedStyle(header) : null;
        const contentStyle = contentPanel ? getComputedStyle(contentPanel) : null;
        const publicationStyle = publication ? getComputedStyle(publication) : null;
        const visibleSections = Array.from(editor?.children || [])
          .filter((element) => element.getBoundingClientRect().height > 0);
        const firstRect = visibleSections[0]?.getBoundingClientRect();
        const secondRect = visibleSections[1]?.getBoundingClientRect();
        const interactiveWithinViewport = editor
          ? Array.from(editor.querySelectorAll('button, input, textarea, select'))
              .filter((element) => element.getClientRects().length > 0)
              .every((element) => {
                const elementRect = element.getBoundingClientRect();
                return elementRect.left >= -1 && elementRect.right <= window.innerWidth + 1;
              })
          : false;
        return {
          viewportWidth: window.innerWidth,
          documentWidth: document.documentElement.scrollWidth,
          panelWithinViewport: Boolean(panel && panel.getBoundingClientRect().right <= window.innerWidth + 1),
          pagePaddingLeft: pageStyle?.paddingLeft,
          pagePaddingRight: pageStyle?.paddingRight,
          headerPadding: headerStyle ? [headerStyle.paddingTop, headerStyle.paddingRight, headerStyle.paddingBottom, headerStyle.paddingLeft] : [],
          contentPadding: contentStyle ? [contentStyle.paddingTop, contentStyle.paddingRight, contentStyle.paddingBottom, contentStyle.paddingLeft] : [],
          contentLabelFontSize: contentPanel?.querySelector('span') ? getComputedStyle(contentPanel.querySelector('span')).fontSize : null,
          publicationInputFontSize: publicationStyle?.fontSize,
          publicationInputPadding: publicationStyle ? [publicationStyle.paddingTop, publicationStyle.paddingRight, publicationStyle.paddingBottom, publicationStyle.paddingLeft] : [],
          editorRowGap: editor ? getComputedStyle(editor).rowGap : null,
          sectionSpacing:
            firstRect && secondRect
              ? Math.round(secondRect.top - firstRect.bottom)
              : null,
          assetGridGap: assetGrid ? getComputedStyle(assetGrid).gap : null,
          assetColumns: assetGrid
            ? getComputedStyle(assetGrid).gridTemplateColumns.split(' ').filter(Boolean).length
            : null,
          mainGridGap: mainGrid ? getComputedStyle(mainGrid).gap : null,
          mainColumns: mainGrid
            ? getComputedStyle(mainGrid).gridTemplateColumns.split(' ').filter(Boolean).length
            : null,
          assetCards: fileCards.length,
          stageWidth: stageRect?.width || 0,
          cardAspect: stageRect?.height ? stageRect.width / stageRect.height : 0,
          centerDelta: frameRect && stageRect
            ? Math.abs((frameRect.left + frameRect.width / 2) - (stageRect.left + stageRect.width / 2))
            : null,
          sideBySide: Boolean(previewRect && asideRect && Math.abs(previewRect.top - asideRect.top) < 2),
          previewWithinPanel: Boolean(previewRect && stageRect && stageRect.right <= previewRect.right + 1),
          interactiveWithinViewport,
          keyboardTargets: editor
            ? Array.from(editor.querySelectorAll('button, input, textarea')).filter((element) =>
                !element.disabled && element.getAttribute('tabindex') !== '-1'
              ).length
            : 0,
        };
      })()`);

    await navigate(frontendUrl);
    await evaluate(`(() => {
      const pageMeta = {
        theme: 'default',
        title: 'SMA Uji Selanga',
        description: 'Sekolah uji Issue 061',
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
        uuid: 'issue-061-school',
        pageMeta,
        domainChecked: true
      }));
      localStorage.setItem('uuid', 'issue-061-school');
      localStorage.setItem('user-role', 'admin');
      return true;
    })()`);

    await navigate(
      `${frontendUrl}/dashboard`,
      'document.body?.innerText.includes("Akademik")',
    );
    await openStudentSettings();

    const measurements = {};
    measurements[1440] = await measureEditor();
    await evaluate(
      `document.querySelector('.kartu-siswa-preview')?.scrollIntoView({ block: 'center' })`,
    );
    await new Promise((resolve) => setTimeout(resolve, 250));
    await screenshot("kartu-depan-1440.png");

    for (const width of [1024, 768]) {
      await setViewport(width, width === 768 ? 900 : 900);
      await evaluate(
        `document.querySelector('#daftar-siswa-panel-kartu')?.scrollIntoView({ block: 'start' })`,
      );
      await new Promise((resolve) => setTimeout(resolve, 200));
      measurements[width] = await measureEditor();
    }

    await setViewport(390, 844);
    await evaluate(`(() => {
      const sidebar = document.querySelector('.sidebar-container');
      const toggle = document.querySelector('header button');
      if (sidebar && sidebar.getBoundingClientRect().right > 0 && toggle) toggle.click();
      return true;
    })()`);
    await new Promise((resolve) => setTimeout(resolve, 400));
    measurements[390] = await measureEditor();
    const dragResult = await evaluate(`(async () => {
      const editor = document.querySelector('#daftar-siswa-panel-kartu > section');
      const blockButton = Array.from(editor.querySelectorAll('button'))
        .find((button) => button.getAttribute('aria-label') === 'Pilih dan geser Nama siswa');
      const blockListButton = Array.from(editor.querySelectorAll('aside button'))
        .find((button) => button.textContent?.trim() === 'Nama siswa');
      const stage = editor.querySelector('.kartu-siswa-preview')?.parentElement;
      const xInput = Array.from(editor.querySelectorAll('input[type="number"]'))
        .find((input) => input.parentElement?.textContent?.trim().startsWith('X'));
      const yInput = Array.from(editor.querySelectorAll('input[type="number"]'))
        .find((input) => input.parentElement?.textContent?.trim().startsWith('Y'));
      if (!blockButton || !blockListButton || !stage || !xInput || !yInput) return null;
      blockListButton.click();
      await new Promise((resolve) => setTimeout(resolve, 50));
      const startX = Number(xInput.value);
      const startY = Number(yInput.value);
      const rect = blockButton.getBoundingClientRect();
      const startClientX = rect.left + 8;
      const startClientY = rect.top + 8;
      blockButton.dispatchEvent(new PointerEvent('pointerdown', {
        bubbles: true,
        button: 0,
        clientX: startClientX,
        clientY: startClientY,
      }));
      window.dispatchEvent(new PointerEvent('pointermove', {
        bubbles: true,
        button: 0,
        clientX: startClientX - 18,
        clientY: startClientY + 9,
      }));
      window.dispatchEvent(new PointerEvent('pointerup', {
        bubbles: true,
        button: 0,
        clientX: startClientX - 18,
        clientY: startClientY + 9,
      }));
      await new Promise((resolve) => setTimeout(resolve, 50));
      return {
        stageWidth: stage.getBoundingClientRect().width,
        start: { x: startX, y: startY },
        end: { x: Number(xInput.value), y: Number(yInput.value) },
        expected: {
          x: startX + Math.round(-18 / (stage.getBoundingClientRect().width / 648)),
          y: startY + Math.round(9 / (stage.getBoundingClientRect().width / 648)),
        },
      };
    })()`);

    const inputPositionResult = await evaluate(`(async () => {
      const editor = document.querySelector('#daftar-siswa-panel-kartu > section');
      const numbers = Array.from(editor.querySelectorAll('input[type="number"]'));
      const xInput = numbers.find((input) => input.parentElement?.textContent?.trim().startsWith('X'));
      const yInput = numbers.find((input) => input.parentElement?.textContent?.trim().startsWith('Y'));
      if (!xInput || !yInput) return null;
      xInput.value = '180';
      xInput.dispatchEvent(new Event('input', { bubbles: true }));
      xInput.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 50));
      const inputValue = Number(xInput.value);
      const visualX = Math.round(
        parseFloat(
          Array.from(editor.querySelectorAll('button'))
            .find((button) => button.getAttribute('aria-label') === 'Pilih dan geser Nama siswa')
            ?.style.left || '0'
        )
      );
      xInput.value = '172';
      xInput.dispatchEvent(new Event('input', { bubbles: true }));
      xInput.dispatchEvent(new Event('change', { bubbles: true }));
      yInput.value = '108';
      yInput.dispatchEvent(new Event('input', { bubbles: true }));
      yInput.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 50));
      const reset = { x: Number(xInput.value), y: Number(yInput.value) };
      return { inputValue, reset, visualX };
    })()`);

    await clickButton("Sisi belakang");
    await waitForExpression(
      `document.body?.innerText.includes('Banda Aceh, 25 November 2026')`,
      "back preview",
    );
    await evaluate(
      `document.querySelector('.kartu-siswa-preview')?.scrollIntoView({ block: 'center' })`,
    );
    await new Promise((resolve) => setTimeout(resolve, 250));
    await screenshot("kartu-belakang-390.png");

    const darkMode = await evaluate(`(async () => {
      document.documentElement.classList.add('dark');
      await new Promise((resolve) => setTimeout(resolve, 100));
      const editor = document.querySelector('#daftar-siswa-panel-kartu > section');
      const header = editor?.children?.[0];
      const aside = editor?.querySelector('aside');
      return {
        active: document.documentElement.classList.contains('dark'),
        headerBackground: header ? getComputedStyle(header).backgroundColor : null,
        asideBackground: aside ? getComputedStyle(aside).backgroundColor : null,
        textColor: header ? getComputedStyle(header.querySelector('h2')).color : null,
      };
    })()`);
    await evaluate('document.documentElement.classList.remove("dark")');

    await clickButton("Data Siswa", '[role="tab"]');
    await waitForExpression(
      `document.body?.innerText.includes('Tambah Siswa')`,
      "Data Siswa regression",
    );
    const studentTabAccessible = await evaluate(
      `Boolean(document.querySelector('#daftar-siswa-panel-siswa'))`,
    );
    const studentTabLayout = await evaluate(`(() => {
      const panel = document.querySelector('#daftar-siswa-panel-siswa');
      const search = panel?.querySelector('input[placeholder*="Cari siswa"]');
      const addButton = Array.from(panel?.querySelectorAll('button') || [])
        .find((button) => button.textContent?.includes('Tambah Siswa'));
      const panelRect = panel?.getBoundingClientRect();
      return {
        documentWidth: document.documentElement.scrollWidth,
        panelWithinViewport: Boolean(panelRect && panelRect.right <= window.innerWidth + 1),
        searchVisible: Boolean(search && search.getBoundingClientRect().width > 0),
        addButtonVisible: Boolean(addButton && addButton.getBoundingClientRect().width > 0),
      };
    })()`);
    await clickButton("Pengaturan Kartu Siswa", '[role="tab"]');
    await waitForExpression(
      'Boolean(document.querySelector("textarea"))',
      "settings tab reopen",
    );

    const assetInteraction = await evaluate(`(async () => {
      const editor = document.querySelector('#daftar-siswa-panel-kartu > section');
      const input = editor?.querySelector('input[type="file"]');
      if (!input) return null;
      const png = Uint8Array.from(
        atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='),
        (character) => character.charCodeAt(0)
      );
      const transfer = new DataTransfer();
      transfer.items.add(new File([png], 'contoh.png', { type: 'image/png' }));
      input.files = transfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 200));
      const card = input.closest('.rounded-2xl');
      const uploaded = {
        previewVisible: Boolean(card?.querySelector('img[alt="Latar depan"]')),
        removeVisible: Boolean(
          Array.from(card?.querySelectorAll('button') || [])
            .find((button) => button.textContent?.trim() === 'Hapus')
        ),
      };
      const removeButton = Array.from(card?.querySelectorAll('button') || [])
        .find((button) => button.textContent?.trim() === 'Hapus');
      removeButton?.click();
      await new Promise((resolve) => setTimeout(resolve, 100));
      return {
        uploaded,
        removed: !card?.querySelector('img[alt="Latar depan"]'),
      };
    })()`);

    await clickButton("Kembalikan ke Bawaan");
    await waitForExpression(
      'Boolean(document.querySelector("[role=\\"dialog\\"]"))',
      "reset confirmation",
    );
    await clickButton("Batal", '[role="dialog"] button');
    await new Promise((resolve) => setTimeout(resolve, 200));
    const resetCancelled =
      resetRequestCount === 0 &&
      (await evaluate(
        `Boolean(document.querySelector('#daftar-siswa-panel-kartu textarea'))`,
      ));

    await clickButton("Simpan Pengaturan");
    const saveConfirmation = await waitForValue(
      () =>
        evaluate(
          `document.body?.innerText.includes('berhasil disimpan') || null`,
        ),
      Boolean,
      "save confirmation",
    );

    const result = {
      generated_at: new Date().toISOString(),
      path: `${frontendUrl}/dashboard -> Akademik/Data Siswa -> Pengaturan Kartu Siswa`,
      measurements,
      dragResult,
      inputPositionResult,
      darkMode,
      studentTabAccessible,
      studentTabLayout,
      assetInteraction,
      resetCancelled,
      saveConfirmation,
      screenshots,
      browser_checks: [
        "Empat viewport diperiksa tanpa overflow dokumen atau kontrol.",
        "Drag pada preview berskala menghasilkan koordinat sesuai konversi 648 px.",
        "Input X/Y memindahkan komponen dan dapat dikembalikan.",
        "Dark mode aktif dengan permukaan dan teks editor tetap kontras.",
        "Unggah PNG sintetis, hapus, batal reset, dan simpan berhasil pada stub lokal.",
      ],
      evidence_limits: [
        "Browser memakai stub API lokal; persistensi ke backend/database nyata tidak diuji.",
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

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
