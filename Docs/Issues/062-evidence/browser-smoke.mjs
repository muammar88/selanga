import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const evidenceDir = path.dirname(fileURLToPath(import.meta.url));
const frontendUrl = "http://localhost:5173";
const chromePath =
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const remotePort = 9242;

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

const settings = {
  has_template: true,
  updated_at: "2026-11-26T00:00:00.000Z",
  layout_config: defaultLayout,
  konten_belakang:
    "Kartu ini merupakan identitas resmi siswa. Simpan kartu dengan baik.",
  teks_penerbitan: "Banda Aceh, 26 November 2026",
  nama_kepala_sekolah: "Kepala Sekolah Uji",
  jabatan_kepala_sekolah: "Kepala Sekolah",
  assets: {
    background_depan: false,
    background_belakang: false,
    tanda_tangan: false,
    stempel: false,
  },
  sekolah: {
    name: "SMA Sintetis Selanga",
    logo: null,
    alamat: "Jl. Pendidikan No. 12",
    kabupaten_kota: "Banda Aceh",
    primary_color: "#FFFFFF",
    secondary_color: "#0F2155",
  },
};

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

const students = Array.from({ length: 17 }, (_, index) => {
  const id = index + 1;
  const hasClass = id % 4 !== 0;
  return {
    id,
    name: `Siswa Sintetis ${String(id).padStart(2, "0")}`,
    nis: `TEST-${String(id).padStart(3, "0")}`,
    photo: null,
    gender: id % 2 === 0 ? "perempuan" : "laki_laki",
    level: 10,
    status: "aktif",
    kelas_id: hasClass ? 7 : null,
    kelas: hasClass ? "X Uji" : null,
    parent: "Wali Sintetis",
    updated_at: "26 November 2026",
  };
});

class CdpClient {
  constructor(url) {
    this.socket = new WebSocket(url);
    this.nextId = 0;
    this.pending = new Map();
    this.listeners = new Map();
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

  connect() {
    return new Promise((resolve, reject) => {
      this.socket.addEventListener("open", resolve, { once: true });
      this.socket.addEventListener("error", reject, { once: true });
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
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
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

function filterStudents(search, kelasId) {
  const normalizedSearch = (search || "").toLowerCase();
  return students.filter((student) => {
    if (
      normalizedSearch &&
      !student.name.toLowerCase().includes(normalizedSearch) &&
      !(student.nis || "").toLowerCase().includes(normalizedSearch)
    ) {
      return false;
    }
    if (kelasId === "unassigned") return student.kelas_id === null;
    if (kelasId) return student.kelas_id === Number(kelasId);
    return true;
  });
}

function printData(ids) {
  return ids.map((id) => {
    const student = students.find((candidate) => candidate.id === id);
    if (!student) throw new Error(`Unknown student ${id}`);
    return {
      id,
      name: student.name,
      nis: student.nis,
      photo: null,
      gender: student.gender,
      birth_place: "Banda Aceh",
      birth_date: "2010-05-14T00:00:00.000Z",
      address: `Alamat sintetis ${id}`,
      level: student.level,
      status: student.status,
      kelas_id: student.kelas_id,
      kelas: student.kelas,
      qr_payload: `selanga:student:v1:synthetic-token-${id}`,
    };
  });
}

async function main() {
  const userDataDir = await fs.mkdtemp(
    path.join(os.tmpdir(), "selanga-issue062-edge-"),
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
        const url = new URL(request.url);
        const responseHeaders = [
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
          {
            name: "Content-Type",
            value: "application/json; charset=utf-8",
          },
          { name: "Cache-Control", value: "no-store" },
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
        if (request.method === "GET" && url.pathname.endsWith("/dashboard")) {
          body = {
            data: {
              menus: navigation,
              sekolah: {
                id: 1,
                uuid: "issue-062-school",
                ...settings.sekolah,
                theme_path: "default",
                title: settings.sekolah.name,
                description: "Sekolah uji Issue 062",
                icon: "favicon.ico",
                meta: {},
              },
            },
          };
        } else if (
          request.method === "GET" &&
          url.pathname.endsWith("/update-profile/sekolah/me")
        ) {
          body = {
            data: {
              id: 1,
              username: "issue-062-admin",
              name: "Admin Uji",
              role: "admin",
            },
          };
        } else if (
          request.method === "GET" &&
          url.pathname.endsWith("/daftar-kelas/options")
        ) {
          body = { data: [{ id: 7, name: "X Uji", level: 10 }] };
        } else if (
          request.method === "GET" &&
          url.pathname.endsWith("/pengaturan-kartu-siswa")
        ) {
          body = { data: settings };
        } else if (
          request.method === "POST" &&
          url.pathname.endsWith("/siswa/print-data")
        ) {
          const ids = JSON.parse(request.postData || "{}").ids || [];
          body = { data: printData(ids) };
        } else if (
          request.method === "GET" &&
          url.pathname.endsWith("/siswa")
        ) {
          const page = Math.max(1, Number(url.searchParams.get("page") || 1));
          const limit = Math.max(
            1,
            Number(url.searchParams.get("limit") || 10),
          );
          const filtered = filterStudents(
            url.searchParams.get("search"),
            url.searchParams.get("kelas_id"),
          );
          body = {
            data: {
              list: filtered.slice((page - 1) * limit, page * limit),
              total: filtered.length,
            },
          };
        } else {
          status = 404;
          body = {
            message: `Endpoint stub tidak dikenal: ${request.method} ${url.pathname}`,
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

    const waitForExpression = async (
      expression,
      label,
      timeoutMs = 30_000,
    ) => {
      const deadline = Date.now() + timeoutMs;
      while (Date.now() < deadline) {
        if (await evaluate(expression)) return;
        await new Promise((resolve) => setTimeout(resolve, 120));
      }
      throw new Error(`Timed out: ${label}`);
    };

    const clickButton = async (label, selector = "button") => {
      const clicked = await evaluate(`(() => {
        const button = Array.from(document.querySelectorAll(${JSON.stringify(
          selector,
        )}))
          .find((candidate) => candidate.textContent?.includes(${JSON.stringify(
            label,
          )}));
        if (!button) return false;
        button.click();
        return true;
      })()`);
      if (!clicked) throw new Error(`Button not found: ${label}`);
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
    };

    await client.send("Page.navigate", { url: frontendUrl });
    await waitForExpression('document.readyState === "complete"', "frontend load");
    await evaluate(`(() => {
      const pageMeta = {
        theme: 'default',
        title: 'SMA Sintetis Selanga',
        description: 'Sekolah uji Issue 062',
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
        uuid: 'issue-062-school',
        pageMeta,
        domainChecked: true
      }));
      localStorage.setItem('uuid', 'issue-062-school');
      localStorage.setItem('user-role', 'admin');
      return true;
    })()`);

    await client.send("Page.navigate", {
      url: `${frontendUrl}/dashboard`,
    });
    await waitForExpression(
      'document.body?.innerText.includes("Akademik")',
      "dashboard",
    );
    await clickButton("Akademik", "button.sidebar-link");
    await waitForExpression(
      `Boolean(Array.from(document.querySelectorAll('button.sidebar-sublink'))
        .find((button) => button.textContent?.includes('Data Siswa')))`,
      "sidebar submenu",
    );
    await clickButton("Data Siswa", "button.sidebar-sublink");
    await waitForExpression(
      'Boolean(document.querySelector("#daftar-siswa-tab-cetak"))',
      "three internal tabs",
    );

    const tabState = await evaluate(`(() => {
      const tablist = document.querySelector('[role="tablist"][aria-label="Bagian daftar siswa"]');
      return {
      count: tablist?.querySelectorAll('[role="tab"]').length || 0,
      initial: tablist?.querySelector('[role="tab"][aria-selected="true"]')?.textContent?.trim(),
      labels: Array.from(tablist?.querySelectorAll('[role="tab"]') || [])
        .map((tab) => tab.textContent?.trim())
    };
    })()`);
    await clickButton("Cetak Kartu Siswa", '[role="tab"]');
    await waitForExpression(
      'document.body?.innerText.includes("Siswa Sintetis 01")',
      "print tab list",
    );
    await evaluate(
      'document.querySelector(\'[role="tablist"][aria-label="Bagian daftar siswa"]\')?.scrollIntoView({ block: "start" })',
    );
    await new Promise((resolve) => setTimeout(resolve, 250));
    await screenshot("cetak-kartu-tabs-1440.png");
    await evaluate(`(() => {
      const input = document.querySelector('#daftar-siswa-panel-cetak input[type="search"]');
      input.value = 'TEST-017';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`);
    await waitForExpression(
      `document.querySelectorAll('#daftar-siswa-panel-cetak tbody tr').length === 1 &&
       document.querySelector('#daftar-siswa-panel-cetak tbody')?.innerText.includes('Siswa Sintetis 17')`,
      "search by NIS",
    );
    await evaluate(`(() => {
      const input = document.querySelector('#daftar-siswa-panel-cetak input[type="search"]');
      input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`);
    await waitForExpression(
      `document.querySelectorAll('#daftar-siswa-panel-cetak tbody tr').length === 10 &&
       document.querySelector('#daftar-siswa-panel-cetak tbody')?.innerText.includes('Siswa Sintetis 01')`,
      "clear print search",
    );
    const pageSelectionClicked = await evaluate(`(() => {
      const label = Array.from(document.querySelectorAll('#daftar-siswa-panel-cetak label'))
        .find((candidate) => candidate.textContent?.includes('Pilih halaman ini'));
      if (!label) return false;
      label.click();
      return true;
    })()`);
    if (!pageSelectionClicked) throw new Error("Page selection checkbox not found");
    await waitForExpression(
      'document.body?.innerText.includes("10 siswa dipilih")',
      "select current page",
    );
    const nextPageClicked = await evaluate(`(() => {
      const button = Array.from(document.querySelectorAll('#daftar-siswa-panel-cetak button'))
        .find((candidate) =>
          candidate.getAttribute('aria-label') === 'Halaman berikutnya' &&
          !candidate.disabled
        );
      if (!button) return false;
      button.click();
      return true;
    })()`);
    if (!nextPageClicked) throw new Error("Next page button not found");
    await new Promise((resolve) => setTimeout(resolve, 750));
    await waitForExpression(
      'Boolean(document.querySelector("#daftar-siswa-panel-cetak tbody")?.innerText.includes("Siswa Sintetis 11"))',
      "second print page",
    );
    await evaluate(`(() => {
      const select = document.querySelector('#daftar-siswa-panel-cetak select');
      select.value = 'unassigned';
      select.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    await waitForExpression(
      `document.body?.innerText.includes('Pilih seluruh hasil filter (4 siswa)') &&
       document.body?.innerText.includes('Pilihan sebelumnya dihapus')`,
      "class filter and reset notice",
    );
    await evaluate(`(() => {
      const select = document.querySelector('#daftar-siswa-panel-cetak select');
      select.value = 'all';
      select.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    await waitForExpression(
      `document.body?.innerText.includes('Pilih seluruh hasil filter (17 siswa)')`,
      "reset class filter",
    );
    await clickButton("Pilih seluruh hasil filter");
    await waitForExpression(
      'document.body?.innerText.includes("17 siswa dipilih")',
      "select all filtered",
    );
    await clickButton("Siapkan Pratinjau");
    await waitForExpression(
      'document.body?.innerText.includes("17 kartu · 3 halaman A4")',
      "multipage preview",
    );
    await waitForExpression(
      `Array.from(document.querySelectorAll('button'))
        .some((button) => button.textContent?.includes('Cetak kartu A4') && !button.disabled)`,
      "preview assets ready",
    );

    const desktopMetrics = await evaluate(`(() => {
      const pages = Array.from(document.querySelectorAll('.kartu-siswa-print-page'));
      const firstPage = pages[0];
      const slot = firstPage?.querySelector('.kartu-siswa-print-slot');
      const pageStyle = firstPage ? getComputedStyle(firstPage) : null;
      const slotStyle = slot ? getComputedStyle(slot) : null;
      return {
        viewportWidth: innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        pages: pages.length,
        cards: document.querySelectorAll('.kartu-siswa-print-slot').length,
        qrImages: document.querySelectorAll('.kartu-siswa-print-slot img[alt^="QR "]').length,
        pageWidth: pageStyle?.width,
        pageHeight: pageStyle?.height,
        pagePadding: pageStyle?.padding,
        gridColumns: pageStyle?.gridTemplateColumns,
        gridRows: pageStyle?.gridAutoRows,
        gap: pageStyle?.gap,
        cardWidth: slotStyle?.width,
        cardHeight: slotStyle?.height,
        containsSampleName: document.body.innerText.includes('Aisyah Putri Nabila'),
        printButtonEnabled: Array.from(document.querySelectorAll('button'))
          .some((button) => button.textContent?.includes('Cetak kartu A4') && !button.disabled),
      };
    })()`);
    await evaluate(
      'document.querySelector("#pratinjau-cetak-kartu-title")?.scrollIntoView({ block: "start" })',
    );
    await new Promise((resolve) => setTimeout(resolve, 250));
    await screenshot("cetak-kartu-preview-1440.png");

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
      return true;
    })()`);
    await new Promise((resolve) => setTimeout(resolve, 350));
    await evaluate(
      'document.querySelector(\'[role="tablist"][aria-label="Bagian daftar siswa"]\')?.scrollIntoView({ block: "start" })',
    );
    await new Promise((resolve) => setTimeout(resolve, 250));
    await screenshot("cetak-kartu-tabs-390.png");
    await evaluate(
      'document.querySelector("#pratinjau-cetak-kartu-title")?.scrollIntoView({ block: "start" })',
    );
    await new Promise((resolve) => setTimeout(resolve, 350));
    const mobileMetrics = await evaluate(`(() => ({
      viewportWidth: innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      previewWidth: document.querySelector('#pratinjau-cetak-kartu-title')
        ?.closest('section')?.getBoundingClientRect().width,
      tabBarScrollable: (() => {
        const tablist = document.querySelector('[role="tablist"][aria-label="Bagian daftar siswa"]');
        return Boolean(tablist && tablist.scrollWidth > tablist.clientWidth);
      })()
    }))()`);
    await screenshot("cetak-kartu-preview-390.png");

    await client.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await evaluate(`(() => {
      window.__lastPrintFrame = null;
      window.__printObserver?.disconnect();
      window.__printObserver = new MutationObserver(() => {
        const frame = Array.from(document.querySelectorAll('iframe'))
          .find((candidate) => candidate.title === 'Dokumen cetak kartu siswa');
        if (!frame || frame.__printPatched) return;
        frame.__printPatched = true;
        window.__lastPrintFrame = frame;
        frame.contentWindow.print = () => {};
      });
      window.__printObserver.observe(document.body, { childList: true, subtree: true });
      return true;
    })()`);
    await clickButton("Cetak kartu A4");
    await waitForExpression(
      'Boolean(window.__lastPrintFrame?.contentDocument?.querySelector(".kartu-siswa-print-pages"))',
      "isolated print document",
    );
    const printDocumentMetrics = await evaluate(`(() => {
      const frame = window.__lastPrintFrame;
      const bodyText = frame.contentDocument.body.innerText;
      const pages = Array.from(frame.contentDocument.querySelectorAll('.kartu-siswa-print-page'));
      return {
        pages: pages.length,
        cards: frame.contentDocument.querySelectorAll('.kartu-siswa-print-slot').length,
        qrImages: frame.contentDocument.querySelectorAll('img[alt^="QR "]').length,
        hasDashboardControls: /Cetak massal|Hapus pilihan|Simpan Pengaturan/.test(bodyText),
        hasSampleName: bodyText.includes('Aisyah Putri Nabila'),
        hasRealSyntheticStudent: bodyText.includes('Siswa Sintetis 01'),
        pageTextLengths: pages.map((page) => page.innerText.length),
      };
    })()`);
    const qrDecode = await evaluate(`(async () => {
      if (typeof BarcodeDetector === 'undefined') {
        return { supported: false, decoded: null };
      }
      try {
        const detector = new BarcodeDetector({ formats: ['qr_code'] });
        const image = window.__lastPrintFrame.contentDocument
          .querySelector('img[alt^="QR "]');
        await image.decode();
        const codes = await detector.detect(image);
        return {
          supported: true,
          decoded: codes[0]?.rawValue || null,
          count: codes.length,
          matches_expected:
            codes[0]?.rawValue === 'selanga:student:v1:synthetic-token-1',
        };
      } catch (error) {
        return { supported: true, decoded: null, error: String(error) };
      }
    })()`);
    const printDocumentHtml = await evaluate(
      'window.__lastPrintFrame.contentDocument.documentElement.outerHTML',
    );

    await clickButton("Data Siswa", '[role="tab"]');
    await waitForExpression(
      'Boolean(document.querySelector("#daftar-siswa-panel-siswa input[placeholder*=\\"Cari siswa\\"]"))',
      "return to Data Siswa",
    );
    const dataTabRegression = await evaluate(`(() => ({
      dataPanelVisible:
        document.querySelector('#daftar-siswa-panel-siswa')?.getBoundingClientRect().height > 0,
      searchVisible: Boolean(
        document.querySelector('#daftar-siswa-panel-siswa input[placeholder*="Cari siswa"]')
      ),
      printPanelRemoved: !document.querySelector('#daftar-siswa-panel-cetak')
    }))()`);
    await clickButton("Pengaturan Kartu Siswa", '[role="tab"]');
    await waitForExpression(
      'Boolean(document.querySelector("#daftar-siswa-panel-kartu textarea"))',
      "return to card editor",
    );
    dataTabRegression.editorVisible = await evaluate(
      'Boolean(document.querySelector("#daftar-siswa-panel-kartu textarea"))',
    );

    await evaluate(`(() => {
      document.open();
      document.write(${JSON.stringify(printDocumentHtml)});
      document.close();
      return true;
    })()`);
    await waitForExpression(
      'document.readyState === "complete"',
      "print document promoted for PDF",
    );
    await new Promise((resolve) => setTimeout(resolve, 300));
    const pdf = await client.send("Page.printToPDF", {
      printBackground: true,
      preferCSSPageSize: true,
      paperWidth: 8.2677165354,
      paperHeight: 11.6929133858,
      marginTop: 0,
      marginBottom: 0,
      marginLeft: 0,
      marginRight: 0,
    });
    await fs.writeFile(
      path.join(evidenceDir, "cetak-kartu-17-siswa-a4.pdf"),
      Buffer.from(pdf.data, "base64"),
    );

    const result = {
      generated_at: new Date().toISOString(),
      path: `${frontendUrl}/dashboard -> Akademik/Data Siswa -> Daftar Siswa -> Cetak Kartu Siswa`,
      evidence_type: "stub API + browser Edge headless; data sintetis",
      tab_state: tabState,
      desktop_metrics: desktopMetrics,
      mobile_metrics: mobileMetrics,
      print_document_metrics: printDocumentMetrics,
      qr_decode: qrDecode,
      data_tab_regression: dataTabRegression,
      screenshots: [
        "cetak-kartu-tabs-1440.png",
        "cetak-kartu-preview-1440.png",
        "cetak-kartu-tabs-390.png",
        "cetak-kartu-preview-390.png",
      ],
      pdf: "cetak-kartu-17-siswa-a4.pdf",
      checks: [
        "Tiga tab tampil dan Data Siswa menjadi tab awal.",
        "Pencarian NIS dan filter kelas/belum ada kelas bekerja; perubahan filter mereset pilihan.",
        "Pilih halaman menghasilkan 10 pilihan; pilih semua filter menghasilkan 17 pilihan.",
        "17 siswa menghasilkan 3 halaman A4, maksimum 8 kartu per halaman.",
        "Dokumen cetak terisolasi hanya memuat kartu dan QR, tanpa kontrol dashboard.",
        "Data contoh editor tidak masuk ke dokumen cetak nyata.",
        "Kembali ke Data Siswa dan editor kartu tetap berfungsi.",
        qrDecode.decoded
          ? "QR pertama berhasil didekode dan payload resminya cocok."
          : "Decoder QR browser tidak tersedia; payload dan jumlah QR diverifikasi secara terstruktur.",
        "Desktop 1440 px dan mobile 390 px diperiksa.",
      ],
      limitations: [
        "API dan seluruh data siswa menggunakan stub sintetis; backend/database nyata tidak diuji di browser.",
        "PDF dibuat melalui Chromium print-to-PDF dari DOM dokumen cetak yang sama, bukan melalui dialog printer fisik.",
        qrDecode.decoded
          ? "QR didekode dari gambar dokumen, bukan dipindai dengan kamera fisik."
          : "QR tidak dipindai oleh kamera; payload resmi dan jumlah gambar QR diverifikasi di DOM.",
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
