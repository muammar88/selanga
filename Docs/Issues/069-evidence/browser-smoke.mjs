import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const evidenceDir = path.dirname(fileURLToPath(import.meta.url));
const frontendUrl = 'http://localhost:5173';
const chromePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const remotePort = 9249;
const schoolUuid = '11111111-1111-4111-8111-111111111111';
let apiRequestCount = 0;

const navigation = [
  {
    id: 1,
    name: 'Dashboard',
    icon: 'layout-dashboard',
    path: 'dashboard',
    tabs: [
      {
        id: 101,
        name: 'Ringkasan',
        path: 'issue069-ringkasan',
        icon: 'chart-histogram',
      },
      {
        id: 102,
        name: 'Aktivitas',
        path: 'issue069-aktivitas',
        icon: 'activity',
      },
    ],
    submenus: [],
  },
];

const school = {
  id: 1,
  uuid: schoolUuid,
  name: 'SMA Sintetis Selanga',
  logo: null,
  icon: 'favicon.ico',
  alamat: 'Jl. Pendidikan No. 12',
  kabupaten_kota: 'Banda Aceh',
  theme_path: 'default',
  title: 'SMA Sintetis Selanga',
  description: 'Sekolah uji Issue 069',
  primary_color: '#FFFFFF',
  secondary_color: '#0F2155',
  subscription_end_at: '31 Desember 2026',
  subscription_start_at: '1 Januari 2026',
  meta: {},
};

const attendanceToday = {
  server_time: '2026-11-26T01:00:00.000Z',
  server_time_display: '08:00',
  timezone: 'Asia/Jakarta',
  date: '2026-11-26',
  weekday: 'Kamis',
  holiday: null,
  permit: null,
  work_schedule: {
    work_day_name: 'Kamis',
    start_check_in: '07:00',
    end_check_in: '09:00',
    start_check_out: '15:00',
    end_check_out: '17:00',
    scheduled_start_time: '08:00',
    late_tolerance_minutes: 15,
  },
  check_in: null,
  check_out: null,
  capabilities: {
    check_in: {
      allowed: true,
      reason_code: 'ready',
      reason: 'Absensi dapat dicatat sekarang.',
    },
    check_out: {
      allowed: false,
      reason_code: 'check_in_required',
      reason: 'Absensi masuk belum tercatat.',
    },
  },
  location: {
    configured: true,
    radius_meters: 100,
    required: true,
  },
};

const attendanceHistory = {
  server_time: '2026-11-26T01:00:00.000Z',
  timezone: 'Asia/Jakarta',
  month: '2026-11',
  items: [],
  total: 0,
  page: 1,
  limit: 10,
  summary: {
    present: 0,
    late: 0,
    not_evaluated: 0,
    check_out_recorded: 0,
    permit_days: {
      izin: 0,
      sakit: 0,
      cuti_hamil: 0,
      dinas_luar: 0,
    },
  },
};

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
      // Edge can take a moment to expose its page target.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function apiResponse(url) {
  if (url.pathname === `/sekolah/${schoolUuid}/dashboard`) {
    return {
      data: {
        menus: navigation,
        sekolah: school,
      },
    };
  }
  if (url.pathname === `/sekolah/${schoolUuid}/update-profile/sekolah/me`) {
    return {
      data: {
        id: 1,
        username: 'issue069-admin',
        name: 'Admin Uji',
        role: 'admin',
      },
    };
  }
  if (url.pathname === `/sekolah/${schoolUuid}/pegawai/profil`) {
    return {
      data: {
        id: 7,
        name: 'Pegawai Uji',
        nip: '19800101',
        jabatanSekolah: { name: 'Guru' },
        role: 'pegawai',
      },
    };
  }
  if (url.pathname === `/sekolah/${schoolUuid}/pegawai/absensi/hari-ini`) {
    return { data: attendanceToday };
  }
  if (url.pathname === `/sekolah/${schoolUuid}/pegawai/absensi/riwayat`) {
    return { data: attendanceHistory };
  }
  return { data: {} };
}

async function main() {
  await fs.mkdir(evidenceDir, { recursive: true });
  const userDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'selanga-issue069-edge-'));
  const chrome = startChrome(userDataDir);
  let client;

  try {
    const targets = await (
      await waitForHttp(`http://127.0.0.1:${remotePort}/json/list`)
    ).json();
    const pageTarget = targets.find((target) => target.type === 'page');
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('Edge page target unavailable.');
    }

    client = new CdpClient(pageTarget.webSocketDebuggerUrl);
    await client.connect();
    await client.send('Page.enable');
    await client.send('Runtime.enable');

    client.on('Fetch.requestPaused', async ({ requestId, request }) => {
      try {
        apiRequestCount += 1;
        const url = new URL(request.url);
        const headers = [
          { name: 'Access-Control-Allow-Origin', value: frontendUrl },
          { name: 'Access-Control-Allow-Credentials', value: 'true' },
          { name: 'Access-Control-Allow-Methods', value: 'GET,POST,OPTIONS' },
          { name: 'Access-Control-Allow-Headers', value: 'Content-Type,Authorization' },
          { name: 'Content-Type', value: 'application/json; charset=utf-8' },
          { name: 'Cache-Control', value: 'no-store' },
        ];
        if (request.method === 'OPTIONS') {
          await client.send('Fetch.fulfillRequest', {
            requestId,
            responseCode: 204,
            responseHeaders: headers,
          });
          return;
        }
        await client.send('Fetch.fulfillRequest', {
          requestId,
          responseCode: 200,
          responseHeaders: headers,
          body: Buffer.from(JSON.stringify(apiResponse(url))).toString('base64'),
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

    const waitFor = async (expression, label, timeoutMs = 30_000) => {
      const deadline = Date.now() + timeoutMs;
      while (Date.now() < deadline) {
        if (await evaluate(expression)) return;
        await new Promise((resolve) => setTimeout(resolve, 120));
      }
      throw new Error(`Timed out: ${label}`);
    };
    const settle = async () => {
      await evaluate(
        'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))',
      );
      await new Promise((resolve) => setTimeout(resolve, 80));
    };
    const setViewport = async (width, height, deviceScaleFactor = 1) => {
      await client.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor,
        mobile: width < 600,
      });
      await settle();
    };
    const screenshot = async (name) => {
      const result = await client.send('Page.captureScreenshot', {
        format: 'png',
        fromSurface: true,
        captureBeyondViewport: false,
      });
      await fs.writeFile(path.join(evidenceDir, name), Buffer.from(result.data, 'base64'));
    };

    await setViewport(1440, 1000);
    await client.send('Page.navigate', { url: frontendUrl });
    await waitFor('document.readyState === "complete"', 'frontend load');
    await evaluate(`(() => {
      const pageMeta = ${JSON.stringify({
        theme: 'default',
        title: school.title,
        description: school.description,
        icon: school.icon,
        tagline: '',
        loginLink: '',
        logo: null,
        alt_logo: '',
        subscription_end_at: school.subscription_end_at,
        subscription_start_at: school.subscription_start_at,
        primary_color: school.primary_color,
        secondary_color: school.secondary_color,
        meta: {},
      })};
      localStorage.clear();
      localStorage.setItem('sekolah', JSON.stringify({
        uuid: ${JSON.stringify(schoolUuid)},
        pageMeta,
        domainChecked: true,
      }));
      localStorage.setItem('uuid', ${JSON.stringify(schoolUuid)});
      localStorage.setItem('user-role', 'admin');
      localStorage.setItem('color-theme', 'light');
      return true;
    })()`);

    await client.send('Page.navigate', { url: `${frontendUrl}/dashboard` });
    await waitFor(
      'Boolean(document.querySelector(".session-info-bar time.session-datetime"))',
      'dashboard session clock',
    );
    await waitFor(
      'document.querySelector(".session-message")?.textContent.includes("Sesi administrator aktif.")',
      'administrator session message',
    );
    await settle();

    const measure = () =>
      evaluate(`(() => {
        const bar = document.querySelector('.session-info-bar');
        const time = bar?.querySelector('time.session-datetime');
        const message = bar?.querySelector('.session-message');
        const breadcrumb = bar?.querySelector('.session-breadcrumb');
        if (!bar || !time || !message) return null;
        const barRect = bar.getBoundingClientRect();
        const timeRect = time.getBoundingClientRect();
        const messageRect = message.getBoundingClientRect();
        const breadcrumbRect = breadcrumb?.getBoundingClientRect() ?? null;
        const intersects = (a, b) =>
          Boolean(a && b && a.left < b.right - 1 && a.right > b.left + 1 &&
            a.top < b.bottom - 1 && a.bottom > b.top + 1);
        return {
          viewportWidth: innerWidth,
          viewportHeight: innerHeight,
          bar: {
            left: barRect.left,
            right: barRect.right,
            top: barRect.top,
            width: barRect.width,
            height: barRect.height,
          },
          time: {
            left: timeRect.left,
            right: timeRect.right,
            top: timeRect.top,
            width: timeRect.width,
            height: timeRect.height,
          },
          centerDelta: Math.abs(
            (barRect.left + barRect.width / 2) - (timeRect.left + timeRect.width / 2),
          ),
          display: getComputedStyle(bar).display,
          columns: getComputedStyle(bar).gridTemplateColumns,
          pageOverflow: document.documentElement.scrollWidth > innerWidth + 1,
          barOverflow: bar.scrollWidth > bar.clientWidth + 1,
          messageTimeOverlap: intersects(messageRect, timeRect),
          timeBreadcrumbOverlap: intersects(timeRect, breadcrumbRect),
          order: {
            messageBeforeTime: messageRect.bottom <= timeRect.top + 1 ||
              messageRect.right <= timeRect.left + 1,
            timeBeforeBreadcrumb: !breadcrumbRect ||
              timeRect.bottom <= breadcrumbRect.top + 1 ||
              timeRect.right <= breadcrumbRect.left + 1,
          },
          timeText: time.textContent.replace(/\\s+/g, ' ').trim(),
          timeDateTime: time.getAttribute('datetime'),
          ariaLive: time.hasAttribute('aria-live'),
          breadcrumbLabels: Array.from(
            bar.querySelectorAll('.session-breadcrumb__label'),
          ).map((label) => label.textContent.trim()),
        };
      })()`);

    const assertGeometry = (result, label, expectedColumns) => {
      if (!result) throw new Error(`${label}: session bar not found`);
      if (result.centerDelta > 1) {
        throw new Error(`${label}: center delta ${result.centerDelta}px`);
      }
      if (result.pageOverflow || result.barOverflow) {
        throw new Error(`${label}: horizontal overflow`);
      }
      if (result.messageTimeOverlap || result.timeBreadcrumbOverlap) {
        throw new Error(`${label}: session content overlaps`);
      }
      if (!result.order.messageBeforeTime || !result.order.timeBeforeBreadcrumb) {
        throw new Error(`${label}: unexpected content order`);
      }
      if (result.ariaLive) throw new Error(`${label}: clock is an unnecessary live region`);
      if (!Number.isFinite(Date.parse(result.timeDateTime))) {
        throw new Error(`${label}: invalid datetime attribute`);
      }
      if (expectedColumns && result.columns.split(' ').length !== expectedColumns) {
        throw new Error(`${label}: expected ${expectedColumns} grid columns, got ${result.columns}`);
      }
      return result;
    };

    const openSidebar = assertGeometry(await measure(), 'dashboard 1440 sidebar open', 3);
    await screenshot('dashboard-light-sidebar-open-1440.png');

    await evaluate(`(() => {
      const toggle = document.querySelector('header button');
      toggle?.click();
      return Boolean(toggle);
    })()`);
    await waitFor(
      `Math.abs(document.querySelector('.session-info-bar').getBoundingClientRect().width -
        ${openSidebar.bar.width}) > 200`,
      'sidebar close resize',
    );
    await new Promise((resolve) => setTimeout(resolve, 400));
    const closedSidebar = assertGeometry(await measure(), 'dashboard 1440 sidebar closed', 3);
    if (closedSidebar.bar.width <= openSidebar.bar.width) {
      throw new Error('Sidebar close did not widen the session bar.');
    }

    await evaluate(`(() => {
      const toggle = document.querySelector('header button');
      toggle?.click();
      return Boolean(toggle);
    })()`);
    await waitFor(
      `Math.abs(document.querySelector('.session-info-bar').getBoundingClientRect().width -
        ${openSidebar.bar.width}) < 2`,
      'sidebar reopen resize',
    );
    await settle();

    const clock = await evaluate(`(() => {
      const time = document.querySelector('.session-info-bar time.session-datetime');
      const date = new Date(time.getAttribute('datetime'));
      const dateLabel = new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(date);
      const parts = Object.fromEntries(
        new Intl.DateTimeFormat('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hourCycle: 'h23',
        }).formatToParts(date).map((part) => [part.type, part.value]),
      );
      return {
        actual: time.textContent.replace(/\\s+/g, ' ').trim(),
        expected: dateLabel + ' · ' + parts.hour + ':' + parts.minute + ':' + parts.second,
        localTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      };
    })()`);
    if (clock.actual !== clock.expected) {
      throw new Error(`Clock does not use the datetime snapshot: ${JSON.stringify(clock)}`);
    }

    const initialClockNode = await evaluate(`(() => {
      window.__issue069Clock = document.querySelector('.session-info-bar time.session-datetime');
      window.__issue069Panel = document.querySelector('#sekolah-tabpanel');
      return {
        time: window.__issue069Clock.getAttribute('datetime'),
        apiCount: ${apiRequestCount},
      };
    })()`);
    await evaluate(`(() => {
      const tabs = Array.from(document.querySelectorAll(
        '[role="tablist"][aria-label="Tab sekolah"] [role="tab"]',
      ));
      tabs[1]?.click();
      return tabs.length;
    })()`);
    await settle();
    const afterTab = await evaluate(`(() => ({
      sameClockNode: window.__issue069Clock ===
        document.querySelector('.session-info-bar time.session-datetime'),
      samePanelNode: window.__issue069Panel === document.querySelector('#sekolah-tabpanel'),
      tabCount: document.querySelectorAll(
        '[role="tablist"][aria-label="Tab sekolah"] [role="tab"]',
      ).length,
      selectedTab: document.querySelector(
        '[role="tablist"][aria-label="Tab sekolah"] [role="tab"][aria-selected="true"]',
      )?.textContent?.trim(),
    }))()`);
    if (!afterTab.sameClockNode || !afterTab.samePanelNode) {
      throw new Error(`Tab switch remounted session or panel nodes: ${JSON.stringify(afterTab)}`);
    }

    await new Promise((resolve) => setTimeout(resolve, 1_200));
    const afterTick = await evaluate(`(() => ({
      sameClockNode: window.__issue069Clock ===
        document.querySelector('.session-info-bar time.session-datetime'),
      changed: window.__issue069Clock.getAttribute('datetime') !== ${JSON.stringify(initialClockNode.time)},
      apiCount: ${apiRequestCount},
    }))()`);
    if (!afterTick.sameClockNode || !afterTick.changed) {
      throw new Error(`Clock tick did not update in place: ${JSON.stringify(afterTick)}`);
    }
    if (afterTick.apiCount !== initialClockNode.apiCount) {
      throw new Error('Clock tick triggered an API request.');
    }

    const breadcrumbVariants = [];
    for (const variant of ['short', 'long', 'small-font', 'empty']) {
      const applied = await evaluate(`(() => {
        const nav = document.querySelector('.session-breadcrumb');
        if (!nav) return false;
        const labels = Array.from(nav.querySelectorAll('.session-breadcrumb__label'));
        const last = labels.at(-1);
        if (${JSON.stringify(variant)} === 'short') {
          last.textContent = 'A';
          nav.style.fontSize = '';
        }
        if (${JSON.stringify(variant)} === 'long') {
          last.textContent = 'Ringkasan '.repeat(18).trim();
          nav.style.fontSize = '';
        }
        if (${JSON.stringify(variant)} === 'small-font') {
          nav.style.fontSize = '6px';
        }
        if (${JSON.stringify(variant)} === 'empty') {
          nav.remove();
        }
        return true;
      })()`);
      if (!applied) throw new Error(`Could not apply breadcrumb variant ${variant}`);
      await settle();
      breadcrumbVariants.push({
        variant,
        ...assertGeometry(await measure(), `breadcrumb ${variant}`, 3),
      });
    }
    const variantCenters = breadcrumbVariants.map((result) => result.centerDelta);
    if (variantCenters.some((value) => value > 1)) {
      throw new Error(`Breadcrumb variants shifted the clock: ${JSON.stringify(variantCenters)}`);
    }

    await evaluate(`(() => {
      localStorage.setItem('color-theme', 'dark');
      document.documentElement.classList.add('dark');
      return true;
    })()`);
    await client.send('Page.reload', { ignoreCache: true });
    await waitFor(
      'Boolean(document.querySelector(".session-info-bar time.session-datetime"))',
      'dashboard reload for dark mode',
    );
    await evaluate(`(() => {
      document.documentElement.classList.add('dark');
      return true;
    })()`);
    await settle();
    const darkTheme = await evaluate(`(() => {
      const bar = document.querySelector('.session-info-bar');
      const time = bar.querySelector('time.session-datetime');
      const messageOpening = bar.querySelector('.session-message__opening');
      return {
        timeColor: getComputedStyle(time).color,
        messageColor: getComputedStyle(messageOpening).color,
        schoolSecondary: getComputedStyle(document.querySelector('[data-dashboard-theme]'))
          .getPropertyValue('--school-secondary').trim(),
      };
    })()`);
    if (darkTheme.timeColor !== 'rgb(156, 163, 175)') {
      throw new Error(`Dark clock color mismatch: ${JSON.stringify(darkTheme)}`);
    }
    await screenshot('dashboard-dark-1440.png');

    await evaluate("document.documentElement.classList.remove('dark')");
    const responsive = [];
    for (const [width, height] of [
      [1440, 1000],
      [1024, 900],
      [901, 900],
      [900, 900],
      [768, 1000],
      [390, 844],
      [320, 740],
    ]) {
      await setViewport(width, height);
      if (width < 1024) {
        await evaluate(`(() => {
          const toggle = document.querySelector('header button');
          const sidebar = document.querySelector('aside.sidebar-container');
          if (sidebar?.classList.contains('translate-x-0')) toggle?.click();
          return true;
        })()`);
        await settle();
      }
      const result = assertGeometry(
        await measure(),
        `dashboard ${width}`,
        width <= 900 ? 1 : 3,
      );
      responsive.push({ width, height, ...result });
      if ([768, 390, 320].includes(width)) {
        await evaluate(`(() => {
          const last = Array.from(
            document.querySelectorAll('.session-breadcrumb__label'),
          ).at(-1);
          last.textContent = 'BreadcrumbPanjangTanpaSpasi'.repeat(10);
          return true;
        })()`);
        await settle();
        const longBreadcrumb = assertGeometry(
          await measure(),
          `dashboard ${width} long breadcrumb`,
          1,
        );
        responsive.push({
          width,
          height,
          breadcrumbVariant: 'long',
          ...longBreadcrumb,
        });
        await evaluate(`(() => {
          const last = Array.from(
            document.querySelectorAll('.session-breadcrumb__label'),
          ).at(-1);
          last.textContent = 'Ringkasan';
          return true;
        })()`);
        await settle();
      }
      if (width === 390 || width === 320) {
        await screenshot(`dashboard-responsive-${width}.png`);
      }
    }

    await setViewport(720, 900, 2);
    const zoomEquivalent = assertGeometry(
      await measure(),
      'dashboard 200 percent zoom equivalent',
      1,
    );
    await screenshot('dashboard-zoom-200-equivalent.png');

    await setViewport(768, 1000);
    await client.send('Page.navigate', { url: `${frontendUrl}/pegawai` });
    await waitFor(
      'Boolean(document.querySelector(".session-info-bar time.session-datetime"))',
      'employee session clock',
    );
    await waitFor(
      'document.body.innerText.includes("Sesi pegawai aktif.")',
      'employee session message',
    );
    await settle();
    const employee = assertGeometry(await measure(), 'employee 768', 1);
    if (!employee.timeText || employee.breadcrumbLabels.length === 0) {
      throw new Error('Employee bar is incomplete.');
    }
    await screenshot('employee-session-bar-768.png');

    const evidence = {
      generated_at: new Date().toISOString(),
      proof:
        'Edge headless rendered the live Vite source with synthetic API responses. Geometry was measured from getBoundingClientRect after two animation frames.',
      clock,
      sidebarWidthChange: {
        open: openSidebar.bar.width,
        closed: closedSidebar.bar.width,
        openCenterDelta: openSidebar.centerDelta,
        closedCenterDelta: closedSidebar.centerDelta,
      },
      tabSwitch: afterTab,
      clockTick: {
        ...afterTick,
        initialApiCount: initialClockNode.apiCount,
      },
      breadcrumbVariants,
      darkTheme,
      responsive,
      zoom200Equivalent: zoomEquivalent,
      employee,
      screenshots: [
        'dashboard-light-sidebar-open-1440.png',
        'dashboard-dark-1440.png',
        'dashboard-responsive-390.png',
        'dashboard-responsive-320.png',
        'dashboard-zoom-200-equivalent.png',
        'employee-session-bar-768.png',
      ],
      limitations: [
        '200% browser zoom was represented by a 720 CSS-pixel viewport with deviceScaleFactor 2 from a 1440-pixel device viewport.',
        'Visual verification uses Edge headless and synthetic school/employee API data, not physical devices.',
      ],
    };
    await fs.writeFile(
      path.join(evidenceDir, 'browser-verification.json'),
      JSON.stringify(evidence, null, 2),
    );
    console.log(JSON.stringify(evidence, null, 2));
  } finally {
    client?.close();
    chrome.stdout?.destroy();
    chrome.stderr?.destroy();
    chrome.kill();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
