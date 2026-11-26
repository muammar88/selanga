import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const evidenceDir = path.dirname(fileURLToPath(import.meta.url));
const frontendUrl = "http://localhost:5173";
const remotePort = 9234;
const schoolUuid = "11111111-1111-4111-8111-111111111111";
const center = { latitude: 4.695135, longitude: 96.759255 };
let mode = "inside";
let theme = "default";
let postRequests = [];
const responsiveMode = process.env.ISSUE064_RESPONSIVE === "1";
let serverTime = new Date("2026-11-26T01:00:00.000Z");

class CdpClient {
  constructor(webSocketUrl) {
    this.socket = new WebSocket(webSocketUrl);
    this.nextId = 0;
    this.pending = new Map();
    this.listeners = new Map();
  }

  async connect() {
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

async function waitForHttp(url, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1_000) });
      if (response.ok) return response;
    } catch {
      // Edge can take a moment to expose its page target.
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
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

function baseStatus(coordinates = center) {
  return {
    server_time: serverTime.toISOString(),
    server_time_display: "08:00",
    timezone: "Asia/Jakarta",
    date: "2026-11-26",
    weekday: "Kamis",
    holiday: null,
    permit: null,
    location: { configured: true, required: true, radius_meters: 100 },
    work_schedule: {
      work_time_id: 4,
      work_day_name: "Kamis",
      start_check_in: "07:00",
      end_check_in: "09:00",
      start_check_out: "15:00",
      end_check_out: "17:00",
      scheduled_start_time: "08:00",
      late_tolerance_minutes: 15,
    },
    check_in: null,
    check_out: null,
    capabilities: {
      check_in: {
        allowed: true,
        reason_code: "ready",
        reason: "Absensi dapat dicatat sekarang.",
      },
      check_out: {
        allowed: false,
        reason_code: "check_in_required",
        reason: "Absensi masuk belum tercatat.",
      },
    },
    coordinates,
  };
}

function historyPayload() {
  return {
    server_time: serverTime.toISOString(),
    timezone: "Asia/Jakarta",
    month: "2026-11",
    items: [
      {
        id: 22,
        date: "2026-11-25",
        check_in: {
          at: "2026-11-25T01:00:00.000Z",
          display_time: "08:00",
        },
        check_out: {
          at: "2026-11-25T09:00:00.000Z",
          display_time: "16:00",
        },
        attendance_evaluation: "ON_TIME",
        evaluation_label: "Tepat waktu",
        evaluation_reason: responsiveMode ? "CatatanEvaluasiPanjangTanpaSpasi".repeat(8) : null,
      },
    ],
    total: responsiveMode ? 10001 : 1,
    page: 1,
    limit: 10,
    summary: {
      total_records: 1,
      on_time: 1,
      late: 0,
      not_evaluated: 0,
      present: 1,
      late_included_in_present: true,
      check_out_recorded: 1,
      permit_days: { izin: 0, sakit: 0, cuti_hamil: 0, dinas_luar: 0 },
    },
  };
}

async function main() {
  const targets = await (await waitForHttp(`http://127.0.0.1:${remotePort}/json/list`)).json();
  const page = targets.find((target) => target.type === "page");
  if (!page?.webSocketDebuggerUrl) throw new Error("No Edge page target");
  const client = new CdpClient(page.webSocketDebuggerUrl);
  await client.connect();
  await client.send("Page.enable");
  await client.send("Runtime.enable");
  await client.send("Browser.grantPermissions", {
    origin: frontendUrl,
    permissions: ["geolocation"],
  });

  const envelope = (data) => ({ message: "Success", error: null, data });
  const responseHeaders = [
    { name: "Access-Control-Allow-Origin", value: frontendUrl },
    { name: "Access-Control-Allow-Credentials", value: "true" },
    {
      name: "Access-Control-Allow-Methods",
      value: "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    },
    {
      name: "Access-Control-Allow-Headers",
      value: "Content-Type,Authorization",
    },
    { name: "Content-Type", value: "application/json; charset=utf-8" },
    { name: "Cache-Control", value: "no-store" },
  ];

  const fulfill = async (requestId, code, body) => {
    await client.send("Fetch.fulfillRequest", {
      requestId,
      responseCode: code,
      responseHeaders,
      body: Buffer.from(JSON.stringify(body)).toString("base64"),
    });
  };

  client.on("Network.responseReceived", ({ response }) => {
    if (response.status >= 500) console.error("HTTP 5xx", response.url);
  });

  client.on("Fetch.requestPaused", async ({ requestId, request }) => {
    try {
      const url = new URL(request.url);
      if (request.method === "OPTIONS") {
        await fulfill(requestId, 204, {});
        return;
      }
      if (url.pathname === "/site/check-domain") {
        await fulfill(requestId, 200, {
          data: { type: "sekolah", uuid: schoolUuid },
        });
        return;
      }
      if (url.pathname === `/sekolah/${schoolUuid}/uuid_check`) {
        await fulfill(requestId, 200, {
          data: {
            theme_path: theme,
            title: "Sekolah Uji Absensi",
            description: "Smoke test Issue 064",
            icon: "favicon.ico",
            logo: null,
            tagline: "Uji lokasi browser",
            meta: {},
          },
        });
        return;
      }
      if (url.pathname === `/public/landing/${schoolUuid}`) {
        await fulfill(requestId, 200, {
          data: {
            sekolah: {
              name: "Sekolah Uji Absensi",
              tagline: "Uji lokasi browser",
              logo: null,
              icon: "favicon.ico",
              latitude: center.latitude,
              longitude: center.longitude,
            },
            ppdb: null,
          },
        });
        return;
      }
      if (url.pathname === `/sekolah/${schoolUuid}/pegawai/profil`) {
        await fulfill(requestId, 200, envelope({
          id: 7,
          name: responsiveMode ? "Pegawai Uji Dengan Nama Sangat Panjang " + "NamaTanpaSpasi".repeat(8) : "Pegawai Uji",
          nip: responsiveMode ? "198001012026112600000000000000000000" : "19800101",
          status_aktif: "aktif",
          jabatanSekolah: { name: "Guru" },
        }));
        return;
      }
      if (url.pathname === `/sekolah/${schoolUuid}/pegawai/absensi/hari-ini`) {
        await fulfill(requestId, 200, envelope(baseStatus()));
        return;
      }
      if (url.pathname === `/sekolah/${schoolUuid}/pegawai/absensi/riwayat`) {
        await fulfill(requestId, 200, envelope(historyPayload()));
        return;
      }
      if (
        url.pathname === `/sekolah/${schoolUuid}/pegawai/absensi/masuk` &&
        request.method === "POST"
      ) {
        const body = JSON.parse(request.postData || "{}");
        postRequests.push(body);
        if (mode === "outside") {
          await fulfill(requestId, 400, {
            message:
              "Posisi Anda berada di luar radius sekolah. Akurasi perangkat tidak memperbesar area yang diizinkan.",
            error: "Bad Request",
            reason_code: "outside_attendance_area",
          });
          return;
        }
        const status = baseStatus();
        status.check_in = {
          at: new Date(serverTime.getTime() + 1000).toISOString(),
          display_time: "08:00",
          attendance_evaluation: "ON_TIME",
          evaluation_label: "Tepat waktu",
          evaluation_reason: null,
        };
        status.capabilities.check_in = {
          allowed: false,
          reason_code: "already_recorded",
          reason: "Absensi masuk hari ini sudah tercatat.",
        };
        status.capabilities.check_out = {
          allowed: false,
          reason_code: "check_out_window_closed",
          reason: "Absensi pulang hanya dapat dilakukan pukul 15:00-17:00.",
        };
        await fulfill(requestId, 200, envelope({
          action: {
            type: "check_in",
            success: true,
            already_recorded: false,
            verification: {
              distance_meters: 2.4,
              accuracy_meters: body.accuracy,
              radius_meters: 100,
            },
          },
          status,
        }));
        return;
      }
      await fulfill(requestId, 404, {
        message: `Smoke endpoint tidak dikenal: ${url.pathname}`,
      });
    } catch (error) {
      console.error("Interception failed", error);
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
        result.exceptionDetails.exception?.description || "Evaluation failed",
      );
    }
    return result.result?.value;
  };
  const waitFor = (expression, label, timeoutMs) =>
    waitForValue(() => evaluate(expression), Boolean, label, timeoutMs);
  const waitContent = (text, timeoutMs = 20_000) =>
    waitFor(
      `document.body?.innerText.includes(${JSON.stringify(text)})`,
      `content ${text}`,
      timeoutMs,
    );

  const navigate = async (url, { denied = false } = {}) => {
    mode = "inside";
    await client.send("Emulation.setGeolocationOverride", {
      latitude: center.latitude,
      longitude: center.longitude,
      accuracy: 12,
    });
    if (denied) {
      await client.send("Browser.setPermission", {
        permission: { name: "geolocation" },
        setting: "denied",
        origin: frontendUrl,
      });
    } else {
      await client.send("Browser.setPermission", {
        permission: { name: "geolocation" },
        setting: "granted",
        origin: frontendUrl,
      });
    }
    await client.send("Page.navigate", { url });
    await waitFor(
      'document.readyState === "complete"',
      `load ${url}`,
      20_000,
    );
    await waitContent("Kehadiran hari ini");
    await waitContent("Pegawai Uji");
  };

  const setViewport = async (width, height) => {
    await client.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 600,
    });
  };

  const screenshot = async (name) => {
    const result = await client.send("Page.captureScreenshot", {
      format: "png",
      fromSurface: true,
      captureBeyondViewport: false,
    });
    await fs.writeFile(
      path.join(evidenceDir, name),
      Buffer.from(result.data, "base64"),
    );
  };

  const clickAttendance = async () => {
    await waitFor(
      `(() => {
        const button = document.querySelector('.attendance-primary');
        return Boolean(button && !button.disabled);
      })()`,
      "enabled attendance button",
      15_000,
    );
    const clicked = await evaluate(`(() => {
      const button = document.querySelector('.attendance-primary');
      if (!button || button.disabled) return false;
      button.click();
      return true;
    })()`);
    if (!clicked) {
      const detail = await evaluate(`(() => {
        const button = document.querySelector('.attendance-primary');
        return {
          text: button?.textContent,
          disabled: button?.disabled,
          body: document.body?.innerText.slice(0, 1500),
        };
      })()`);
      throw new Error(
        `Attendance button was not clickable: ${JSON.stringify(detail)}`,
      );
    }
  };

  if (responsiveMode) {
    const results = [];
    for (const activeTheme of ["default", "sma9abdya"]) {
      theme = activeTheme;
      await navigate(`${frontendUrl}/pegawai`);
      for (const [width, height] of [[320, 740], [360, 800], [390, 844], [430, 932], [844, 390], [768, 1024], [1440, 1000]]) {
        await setViewport(width, height);
        await evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
        const layout = await evaluate(`(() => {
          const wrap = document.querySelector('.attendance-table-wrap');
          const table = wrap.querySelector('table');
          const input = document.querySelector('input[type="month"]');
          const buttons = [...document.querySelectorAll('.attendance-workspace button')];
          const workspace = document.querySelector('.attendance-workspace');
          const identity = document.querySelector('.attendance-identity').getBoundingClientRect();
          const main = document.querySelector('.attendance-main').getBoundingClientRect();
          return {
            identityAboveAttendance: innerWidth <= 900 ? identity.bottom <= main.top + 1 : null,
            pageOverflow: document.documentElement.scrollWidth > innerWidth,
            workspaceOverflow: workspace.scrollWidth > workspace.clientWidth + 1,
            historyOverflow: wrap.scrollWidth > wrap.clientWidth + 1,
            historyLayout: getComputedStyle(table).display,
            inputFontSize: getComputedStyle(input).fontSize,
            smallTouchTargets: buttons.filter(button => button.getBoundingClientRect().height < 44).length,
            paginationVisible: Boolean(document.querySelector('.attendance-pagination')),
          };
        })()`);
        results.push({ theme, width, height, ...layout });
        if (layout.pageOverflow || layout.workspaceOverflow || layout.historyOverflow || layout.smallTouchTargets || !layout.paginationVisible || layout.identityAboveAttendance === false) {
          throw new Error(`Responsive layout failed: ${JSON.stringify(results.at(-1))}`);
        }
        if (width === 320 || width === 390 || width === 1440) {
          await screenshot(`responsive-${theme}-${width}.png`);
        }
        if (width === 390) {
          await evaluate("document.querySelector('.attendance-history').scrollIntoView({block: 'start'})");
          await screenshot(`responsive-${theme}-history-390.png`);
          await evaluate("window.scrollTo(0, 0)");
        }
      }
      await setViewport(390, 844);
      await evaluate("document.documentElement.style.fontSize = '32px'");
      await evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
      const zoomOverflow = await evaluate("document.querySelector('.attendance-workspace').scrollWidth > document.querySelector('.attendance-workspace').clientWidth + 1");
      results.push({ theme, width: 390, textScale: "200%", workspaceOverflow: zoomOverflow });
      if (zoomOverflow) throw new Error(`Large text overflow for ${theme}`);
      await evaluate("document.documentElement.style.fontSize = ''");
    }
    await fs.writeFile(path.join(evidenceDir, "responsive-verification.json"), JSON.stringify({
      generated_at: new Date().toISOString(),
      proof: "Edge headless, live Vite source, simulated employee/API data with long names, NIP, evaluation and pagination; no production build.",
      results,
    }, null, 2));
    console.log(JSON.stringify(results, null, 2));
    client.close();
    return;
  }

  await setViewport(1440, 1100);
  await navigate(`${frontendUrl}/pegawai`);
  await clickAttendance();
  await waitContent("Absensi masuk berhasil diverifikasi");
  const overflow1440 = await evaluate(
    "document.documentElement.scrollWidth > window.innerWidth",
  );
  await screenshot("area-absensi-inside-1440.png");

  await setViewport(768, 1000);
  const overflow768 = await evaluate(
    "document.documentElement.scrollWidth > window.innerWidth",
  );
  await screenshot("area-absensi-inside-768.png");

  await setViewport(360, 900);
  const overflow360 = await evaluate(
    "document.documentElement.scrollWidth > window.innerWidth",
  );
  await screenshot("area-absensi-inside-360.png");

  mode = "outside";
  await client.send("Emulation.setGeolocationOverride", {
    latitude: 4.697,
    longitude: 96.759255,
    accuracy: 12,
  });
  await client.send("Page.reload", { ignoreCache: true });
  await waitContent("Kehadiran hari ini");
  await clickAttendance();
  await waitContent("di luar radius sekolah");
  await screenshot("area-absensi-outside-360.png");

  await setViewport(390, 900);
  await navigate(`${frontendUrl}/pegawai`, { denied: true });
  await clickAttendance();
  await waitContent("Izin lokasi ditolak");
  await screenshot("area-absensi-permission-denied-390.png");

  theme = "sma9abdya";
  await setViewport(1440, 1000);
  await navigate(`${frontendUrl}/pegawai`);
  await clickAttendance();
  await waitContent("Absensi masuk berhasil diverifikasi");
  await screenshot("area-absensi-sma9abdya-1440.png");

  const focusAudit = await evaluate(`(() => ({
    unlabeledButtons: Array.from(document.querySelectorAll('button'))
      .filter((button) => !(button.textContent || '').trim() && !button.getAttribute('aria-label')).length,
    unlabeledInputs: Array.from(document.querySelectorAll('input'))
      .filter((input) => !input.closest('label') && !input.getAttribute('aria-label')).length,
    horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
  }))()`);

  const evidence = {
    generated_at: new Date().toISOString(),
    proof: "Browser smoke memakai Edge headless, geolocation simulasi, dan server API stub.",
    post_requests: postRequests,
    checks: {
      inside_success_visible: true,
      outside_rejection_visible: true,
      permission_denied_visible: true,
      sma9abdya_theme_rendered: true,
      horizontal_overflow: {
        width_360: overflow360,
        width_768: overflow768,
        width_1440: overflow1440,
      },
      focus_audit: focusAudit,
    },
    screenshots: [
      "area-absensi-inside-1440.png",
      "area-absensi-inside-768.png",
      "area-absensi-inside-360.png",
      "area-absensi-outside-360.png",
      "area-absensi-permission-denied-390.png",
      "area-absensi-sma9abdya-1440.png",
    ],
    limitations: [
      "Posisi dan respons server disimulasikan melalui CDP; bukan pengujian GPS fisik.",
    ],
  };
  await fs.writeFile(
    path.join(evidenceDir, "browser-verification.json"),
    JSON.stringify(evidence, null, 2),
  );
  console.log(JSON.stringify(evidence, null, 2));
  client.close();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
