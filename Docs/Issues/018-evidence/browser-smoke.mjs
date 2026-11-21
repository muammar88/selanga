import { spawn } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const evidenceDir = resolve("Docs/Issues/018-evidence");
const debugPort = 9338;
const frontendHost = "localhost";
const frontendOrigin = `http://${frontendHost}:5173`;
const userDataDir = join(tmpdir(), `selanga-theme018-${Date.now()}`);
const schoolUuid = "6ba7b811-9dad-11d1-80b4-00c04fd430c8";
let activeTheme = "default";
let mockContentMode = "normal";
let mockLandingMode = "normal";
let mockPpdbWindow = "normal";
const sekolah = {
  uuid: schoolUuid,
  name: "SMAN 3 Banda Aceh",
  tagline: "Belajar, berkarya, dan bertumbuh bersama",
  description:
    "Sekolah yang membangun ruang belajar hangat melalui literasi, kolaborasi, dan pengembangan potensi peserta didik.",
  alamat: "Jl. Pendidikan No. 3, Banda Aceh",
  kabupaten_kota: "Banda Aceh",
  logo: null,
  icon: null,
  latitude: 5.5483,
  longitude: 95.3238,
  operational_hours: "Senin–Jumat, 07.30–15.30 WIB",
  sosmed: [
    {
      name: "Instagram",
      url: "https://www.instagram.com/",
      icon: "ti ti-brand-instagram",
    },
    {
      name: "YouTube",
      url: "https://www.youtube.com/",
      icon: "ti ti-brand-youtube",
    },
  ],
  meta: {
    hero: {
      badge: "Majalah Sekolah",
      headline_prefix: "Ruang tumbuh",
      headline_accent: "untuk gagasan, karya, dan cerita.",
      headline_suffix: "",
      hero_image: "/missing/hero-editorial.jpg",
    },
    about: {
      headline: "Sekolah sebagai ruang belajar bersama",
      paragraphs: [
        "Belajar bukan hanya tentang hasil, tetapi juga proses bertumbuh bersama.",
      ],
    },
    contact: {
      address: "Jl. Pendidikan No. 3, Banda Aceh",
      phone: "(0651) 123456",
      whatsapp: "6281234567890",
      email: "sekolah@example.test",
      hours: "Senin–Jumat, 07.30–15.30 WIB",
    },
    visi_misi: {
      visi: "Menjadi sekolah yang menumbuhkan pembelajar mandiri, berkarakter, dan memberi manfaat.",
      misi: [
        "Menyelenggarakan pembelajaran yang aktif dan bermakna.",
        "Menguatkan budaya literasi serta kolaborasi.",
        "Mengembangkan karakter melalui keteladanan.",
      ],
      tujuan: [
        "Peserta didik memiliki kemampuan berpikir kritis.",
        "Warga sekolah terlibat dalam kegiatan yang berdampak.",
      ],
    },
    facilities: [
      { name: "Perpustakaan", img: "/missing/perpus.jpg" },
      { name: "Laboratorium", img: "/missing/lab.jpg" },
      { name: "Aula sekolah", img: "/missing/aula.jpg" },
    ],
    gurus: [
      {
        name: "Aisyah Rahman",
        role: "Kepala Sekolah",
        img: "/missing/guru-1.jpg",
      },
      {
        name: "Bambang Saputra",
        role: "Guru Matematika",
        img: "/missing/guru-2.jpg",
      },
    ],
    prestasi: [
      {
        title: "Juara I Lomba Karya Tulis",
        desc: "Tingkat provinsi.",
        year: "2026",
      },
      {
        title: "Finalis Festival Film Pendek",
        desc: "Kategori dokumentasi sekolah.",
        year: "2025",
      },
    ],
    testimonials: {
      title: "Suara warga sekolah",
      desc: "Cerita dari komunitas sekolah.",
      data: [
        {
          name: "Nadia",
          role: "Alumni",
          content:
            "Sekolah membantu saya menemukan cara belajar yang bermakna.",
          img: "",
          dark: false,
        },
      ],
    },
  },
};

const berita = [
  {
    id: 101,
    title: "Festival Literasi Membuka Ruang Cerita Warga Sekolah",
    slug: "festival-literasi",
    excerpt:
      "Aktivitas membaca, menulis, dan berbagi cerita berlangsung sepanjang pekan.",
    content:
      "<p>Festival literasi menghadirkan pameran karya, diskusi, dan lokakarya menulis.</p><h2>Ruang untuk berbagi</h2><p>Warga sekolah berbagi pengalaman dan gagasan.</p>",
    thumbnail: "berita-1.jpg",
    thumbnail_url: "/missing/berita-1.jpg",
    published_at: "2026-11-18T08:00:00.000Z",
    author: "Redaksi Sekolah",
    views: 128,
    berita_tags: [{ tag: { name: "Literasi" } }],
  },
  {
    id: 102,
    title: "Belajar Sains melalui Pengamatan di Lingkungan Sekolah",
    slug: "belajar-sains",
    excerpt:
      "Peserta didik mengamati, mencatat, dan mendiskusikan temuan bersama.",
    content: "<p>Pembelajaran sains dilakukan melalui pengamatan langsung.</p>",
    thumbnail_url: null,
    published_at: "2026-11-14T08:00:00.000Z",
    author: "Tim Sains",
    views: 82,
    berita_tags: [{ tag: { name: "Pembelajaran" } }],
  },
  {
    id: 103,
    title: "Kelas Musik Menyiapkan Pentas Akhir Semester",
    slug: "kelas-musik",
    excerpt: "Latihan bersama menjadi ruang belajar disiplin dan mendengar.",
    content: "<p>Latihan pentas akhir semester berlangsung setiap pekan.</p>",
    thumbnail_url: null,
    published_at: "2026-11-10T08:00:00.000Z",
    author: "Tim Seni",
    views: 64,
    berita_tags: [{ tag: { name: "Seni" } }],
  },
  {
    id: 104,
    title: "Kegiatan Bakti Lingkungan Melibatkan Seluruh Kelas",
    slug: "bakti-lingkungan",
    excerpt: "Aksi bersama menjaga lingkungan sekolah dan kawasan sekitar.",
    content:
      "<p>Kegiatan bakti lingkungan melibatkan peserta didik dan guru.</p>",
    thumbnail_url: null,
    published_at: "2026-11-08T08:00:00.000Z",
    author: "OSIS",
    views: 51,
    berita_tags: [{ tag: { name: "Kegiatan" } }],
  },
];

const agenda = [
  {
    id: 201,
    title: "Pekan Literasi Sekolah",
    description: "Pameran karya, membaca bersama, dan lokakarya menulis.",
    start_date: "2026-11-22T01:00:00.000Z",
    end_date: "2026-11-24T08:00:00.000Z",
    is_all_day: false,
    is_active: true,
  },
  {
    id: 202,
    title: "Diskusi Kelas Terbuka",
    description: "Diskusi lintas kelas tentang belajar yang bermakna.",
    start_date: "2026-11-26T02:00:00.000Z",
    end_date: null,
    is_all_day: false,
    is_active: true,
  },
];

const pengumuman = [
  {
    id: 301,
    slug: "jadwal-pengambilan-rapor",
    title: "Jadwal Pengambilan Rapor Semester Ganjil",
    date_label: "20 November 2026",
    content:
      "<p>Pengambilan rapor dilakukan sesuai jadwal kelas. Orang tua diharapkan hadir tepat waktu.</p>",
    created_at: "2026-11-20T02:00:00.000Z",
    expiry_at: "2026-12-20T23:59:59.000Z",
  },
];

const gallery = [
  {
    id: 401,
    title: "Pekan Karya dan Literasi",
    description:
      "Dokumentasi kegiatan literasi dan pameran karya peserta didik.",
    created_at: "2026-11-18T02:00:00.000Z",
    imagePhoto: [
      {
        id: 4011,
        name: "Pameran karya",
        description: "Peserta didik menyiapkan pameran karya.",
        file_path: "/missing/gallery-1.jpg",
      },
      {
        id: 4012,
        name: "Membaca bersama",
        description: "Membaca bersama di perpustakaan.",
        file_path: "/missing/gallery-2.jpg",
      },
    ],
  },
  {
    id: 402,
    title: "Kelas di Luar Ruang",
    description: "Pembelajaran dengan pengamatan langsung.",
    created_at: "2026-11-10T02:00:00.000Z",
    imagePhoto: [],
  },
];

const ppdb = {
  id: 501,
  sekolah_id: 3,
  name: "PPDB Tahun Ajaran 2027/2028",
  description: "Penerimaan peserta didik baru untuk tahun ajaran berikutnya.",
  start_date: "2026-11-01",
  end_date: "2026-12-31",
  syarat_pdf: "/missing/syarat-ppdb.pdf",
  jadwal_note: "Jadwal dapat berubah sesuai pengumuman resmi sekolah.",
  whatsapp: "6281234567890",
  ppdbJalur: [
    {
      id: 601,
      name: "Zonasi",
      tag: "Domisili",
      description:
        "Bagi calon peserta didik yang berdomisili di sekitar sekolah.",
      kuota: 120,
      persen: "60%",
      syarat: [{ id: 1, description: "Kartu keluarga yang masih berlaku." }],
      jadwal: [],
    },
    {
      id: 602,
      name: "Prestasi",
      tag: "Prestasi",
      description:
        "Bagi calon peserta didik dengan prestasi akademik atau non akademik.",
      kuota: 40,
      persen: "20%",
      syarat: [
        { id: 2, description: "Sertifikat prestasi yang dapat diverifikasi." },
      ],
      jadwal: [],
    },
  ],
  ppdbSyaratUmum: [
    { id: 1, description: "Ijazah atau surat keterangan lulus." },
    { id: 2, description: "Akta kelahiran." },
  ],
  ppdbAlur: [
    {
      id: 1,
      num: 1,
      title: "Isi formulir",
      description: "Lengkapi data dan unggah berkas yang diminta.",
      status: "active",
    },
    {
      id: 2,
      num: 2,
      title: "Verifikasi",
      description: "Panitia memeriksa kelengkapan data pendaftar.",
      status: "process",
    },
  ],
  ppdbJadwal: [
    {
      id: 1,
      jalur_id: 601,
      kegiatan: "Pendaftaran",
      tgl: "1–15 Desember 2026",
    },
    {
      id: 2,
      jalur_id: 602,
      kegiatan: "Pendaftaran",
      tgl: "1–10 Desember 2026",
    },
  ],
};

const landingData = {
  sekolah,
  statistik: {
    total_siswa: 720,
    total_pegawai: 56,
    total_prestasi: 2,
    total_ekstrakurikuler: 3,
  },
  berita,
  agenda,
  gallery,
  pengumuman,
  ppdb: { active: true, name: ppdb.name },
  ekstrakurikuler: [
    {
      id: 701,
      name: "Jurnalistik",
      description: "Menulis, mewawancarai, dan menyusun cerita sekolah.",
      image: "/missing/ekskul-1.jpg",
      coach: "Tim Bahasa",
      schedule: "Kamis, 14.00",
    },
    {
      id: 702,
      name: "Musik",
      description: "Belajar bermain musik dan tampil bersama.",
      image: null,
      coach: "Tim Seni",
      schedule: "Jumat, 14.00",
    },
  ],
};

const structure = [
  {
    id: 1,
    sekolah_id: 3,
    title: "Kepala Sekolah",
    sort_order: 1,
    pegawai: {
      id: 10,
      name: "Aisyah Rahman",
      nip: "19800101 200501 2 001",
      photo: null,
    },
  },
  {
    id: 2,
    sekolah_id: 3,
    title: "Wakil Kepala Sekolah",
    sort_order: 2,
    pegawai: {
      id: 11,
      name: "Bambang Saputra",
      nip: "19850202 201001 1 002",
      photo: null,
    },
  },
];

class Cdp {
  constructor(webSocketUrl) {
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.socket = new WebSocket(webSocketUrl);
    this.ready = new Promise((resolveReady, rejectReady) => {
      this.socket.onopen = resolveReady;
      this.socket.onerror = rejectReady;
      this.socket.onclose = () =>
        rejectReady(new Error("Chrome DevTools socket closed."));
    });
    this.socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const pending = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) pending?.reject(new Error(message.error.message));
        else pending?.resolve(message.result);
        return;
      }
      const handlers = this.listeners.get(message.method) ?? [];
      handlers.forEach((handler) => handler(message.params));
    };
  }

  async send(method, params = {}) {
    await this.ready;
    const id = this.nextId++;
    return new Promise((resolveSend, rejectSend) => {
      this.pending.set(id, { resolve: resolveSend, reject: rejectSend });
      this.socket.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          rejectSend(new Error(`CDP timeout: ${method}`));
        }
      }, 10_000);
    });
  }

  on(method, handler) {
    const handlers = this.listeners.get(method) ?? [];
    handlers.push(handler);
    this.listeners.set(method, handlers);
  }

  close() {
    this.socket.close();
  }
}

const sleep = (milliseconds) =>
  new Promise((resolveSleep) => setTimeout(resolveSleep, milliseconds));

async function waitForJson(url, attempts = 60) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1000) });
      if (response.ok) return response.json();
    } catch {
      // Chrome is still starting.
    }
    await sleep(200);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function responseHeaders() {
  return [
    { name: "Content-Type", value: "application/json; charset=utf-8" },
    { name: "Access-Control-Allow-Origin", value: frontendOrigin },
    { name: "Access-Control-Allow-Credentials", value: "true" },
    { name: "Access-Control-Allow-Headers", value: "Content-Type" },
    { name: "Access-Control-Allow-Methods", value: "GET,POST,OPTIONS" },
  ];
}

async function fulfillJson(cdp, requestId, data, status = 200) {
  await cdp.send("Fetch.fulfillRequest", {
    requestId,
    responseCode: status,
    responseHeaders: responseHeaders(),
    body: Buffer.from(JSON.stringify(data)).toString("base64"),
  });
}

async function fulfill404(cdp, requestId) {
  await cdp.send("Fetch.fulfillRequest", {
    requestId,
    responseCode: 404,
    responseHeaders: responseHeaders(),
    body: Buffer.from("{}").toString("base64"),
  });
}

async function handleApiRequest(cdp, params) {
  const { requestId, request } = params;
  if (request.method === "OPTIONS") {
    await cdp.send("Fetch.fulfillRequest", {
      requestId,
      responseCode: 204,
      responseHeaders: responseHeaders(),
      body: "",
    });
    return;
  }

  const url = new URL(request.url);
  const path = url.pathname;
  if (path === "/site/check-domain") {
    await fulfillJson(cdp, requestId, {
      data: { type: "sekolah", uuid: schoolUuid },
    });
    return;
  }
  if (path.endsWith("/uuid_check")) {
    await fulfillJson(cdp, requestId, {
      data: {
        theme_path: activeTheme,
        title: sekolah.name,
        description: sekolah.description,
        icon: null,
        logo: null,
        tagline: sekolah.tagline,
        meta: sekolah.meta,
      },
    });
    return;
  }
  if (path === `/public/landing/${schoolUuid}`) {
    if (mockLandingMode === "error") {
      await fulfillJson(
        cdp,
        requestId,
        { message: "Layanan sekolah sedang tidak tersedia." },
        500,
      );
      return;
    }
    await fulfillJson(cdp, requestId, { data: landingData });
    return;
  }
  if (path === `/public/berita/${schoolUuid}`) {
    if (mockContentMode === "error") {
      await fulfillJson(
        cdp,
        requestId,
        { message: "Layanan berita sedang tidak tersedia." },
        500,
      );
      return;
    }
    await fulfillJson(cdp, requestId, {
      data:
        mockContentMode === "empty"
          ? { list: [], total: 0, unggulan: [], populer: [] }
          : {
              list: berita,
              total: berita.length,
              unggulan: [berita[0]],
              populer: berita,
            },
    });
    return;
  }
  if (path.startsWith(`/public/berita/${schoolUuid}/`)) {
    const slug = decodeURIComponent(path.split("/").pop() ?? "");
    const item = berita.find((article) => article.slug === slug);
    if (item) await fulfillJson(cdp, requestId, { data: item });
    else
      await fulfillJson(
        cdp,
        requestId,
        { message: "Berita tidak ditemukan" },
        404,
      );
    return;
  }
  if (path === `/public/agenda/${schoolUuid}`) {
    await fulfillJson(cdp, requestId, {
      data: {
        list: mockContentMode === "empty" ? [] : agenda,
        total: mockContentMode === "empty" ? 0 : agenda.length,
        countByStatus:
          mockContentMode === "empty"
            ? { semua: 0, mendatang: 0, berlangsung: 0, selesai: 0 }
            : { semua: 2, mendatang: 2, berlangsung: 0, selesai: 0 },
        currentPage: 1,
        limit: 10,
        totalPage: 1,
      },
    });
    return;
  }
  if (path === `/public/pengumuman/${schoolUuid}`) {
    await fulfillJson(cdp, requestId, {
      data: {
        list: pengumuman,
        totalData: pengumuman.length,
        currentPage: 1,
        totalPage: 1,
      },
    });
    return;
  }
  if (path.startsWith(`/public/pengumuman/${schoolUuid}/`)) {
    const identifier = decodeURIComponent(path.split("/").pop() ?? "");
    const item = pengumuman.find(
      (announcement) =>
        announcement.slug === identifier ||
        String(announcement.id) === identifier,
    );
    if (item) await fulfillJson(cdp, requestId, { data: item });
    else
      await fulfillJson(
        cdp,
        requestId,
        { message: "Pengumuman tidak ditemukan" },
        404,
      );
    return;
  }
  if (path === `/public/gallery/${schoolUuid}`) {
    await fulfillJson(cdp, requestId, {
      data: {
        list: gallery,
        totalData: gallery.length,
        currentPage: 1,
        totalPage: 1,
      },
    });
    return;
  }
  if (path.startsWith(`/public/gallery/${schoolUuid}/`)) {
    const identifier = decodeURIComponent(path.split("/").pop() ?? "");
    const item = gallery.find((album) => String(album.id) === identifier);
    if (item) await fulfillJson(cdp, requestId, { data: item });
    else
      await fulfillJson(
        cdp,
        requestId,
        { message: "Gallery tidak ditemukan" },
        404,
      );
    return;
  }
  if (path === `/public/struktur/${schoolUuid}`) {
    await fulfillJson(cdp, requestId, { status: "success", data: structure });
    return;
  }
  if (path === `/sekolah/${schoolUuid}/public/ppdb/landing`) {
    const fixturePpdb =
      mockPpdbWindow === "upcoming"
        ? { ...ppdb, start_date: "2026-11-22", end_date: "2026-11-30" }
        : mockPpdbWindow === "closed"
          ? { ...ppdb, start_date: "2026-11-01", end_date: "2026-11-19" }
          : ppdb;
    await fulfillJson(cdp, requestId, {
      success: true,
      data: {
        ppdb: fixturePpdb,
        faq: [
          {
            id: 1,
            question: "Apakah berkas wajib diunggah?",
            answer:
              "Unggah berkas persyaratan yang relevan pada formulir pendaftaran.",
            is_open: true,
          },
        ],
      },
    });
    return;
  }
  if (path === `/sekolah/${schoolUuid}/pegawai/profil`) {
    await fulfillJson(cdp, requestId, {
      message: "Success",
      data: {
        id: 12,
        name: "Aisyah Rahman",
        nip: "19800101 200501 2 001",
        status_aktif: "aktif",
        jabatanSekolah: { name: "Kepala Sekolah" },
      },
    });
    return;
  }
  if (path === `/sekolah/${schoolUuid}/pegawai/dashboard`) {
    await fulfillJson(cdp, requestId, {
      message: "Success",
      data: {
        stats: {
          sesiMengajar: 8,
          presensiBulanIni: 12,
          izinBulanIni: 0,
          kehadiranHariIni: "Belum Presensi",
          evaluasiKehadiranHariIni: null,
        },
        recentActivities: [],
      },
    });
    return;
  }
  if (path === `/sekolah/${schoolUuid}/pegawai/jadwal-mengajar`) {
    await fulfillJson(cdp, requestId, {
      message: "Success",
      data: {
        list: [
          {
            id: 1,
            day: "Senin",
            start_time: "07.30",
            end_time: "09.00",
            subject: { name: "Bahasa Indonesia" },
            kelas: { name: "X-1" },
          },
        ],
      },
    });
    return;
  }
  if (path === `/sekolah/${schoolUuid}/pegawai/pengumuman`) {
    await fulfillJson(cdp, requestId, {
      data: { list: pengumuman },
    });
    return;
  }

  await fulfill404(cdp, requestId);
}

async function evaluate(cdp, expression) {
  const result = await cdp.send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text);
  }
  return result.result.value;
}

async function waitForPage(cdp) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const ready = await evaluate(
      cdp,
      `document.body && document.body.innerText.length > 80 && !document.body.innerText.includes('Menyusun edisi sekolah')`,
    );
    if (ready) return;
    await sleep(150);
  }
}

async function createPage() {
  const response = await fetch(
    `http://127.0.0.1:${debugPort}/json/new?about:blank`,
    {
      method: "PUT",
    },
  );
  return response.json();
}

async function capture(cdp, width, height, name, fullPage = false) {
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 600,
  });
  await sleep(200);
  let clip;
  if (fullPage) {
    const metrics = await cdp.send("Page.getLayoutMetrics");
    clip = {
      x: 0,
      y: 0,
      width: metrics.cssContentSize.width,
      height: Math.min(metrics.cssContentSize.height, 12000),
      scale: 1,
    };
  }
  const screenshot = await cdp.send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: fullPage,
    ...(clip ? { clip } : {}),
  });
  await writeFile(
    join(evidenceDir, name),
    Buffer.from(screenshot.data, "base64"),
  );
}

await mkdir(evidenceDir, { recursive: true });
await rm(userDataDir, { recursive: true, force: true });

const chrome = spawn(
  chromePath,
  [
    "--headless=new",
    "--disable-gpu",
    "--disable-gpu-compositing",
    "--enable-unsafe-swiftshader",
    "--in-process-gpu",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--disable-features=CalculateNativeWinOcclusion",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userDataDir}`,
    "about:blank",
  ],
  { stdio: ["ignore", "pipe", "pipe"], windowsHide: true },
);

let chromeErrorLog = "";
chrome.stderr.on("data", (chunk) => {
  chromeErrorLog += chunk.toString();
});

let cdp;
try {
  console.log("Waiting for headless browser...");
  await waitForJson(`http://127.0.0.1:${debugPort}/json/version`);
  console.log("Creating browser page...");
  const pageInfo = await createPage();
  console.log("Connecting to browser page...");
  cdp = new Cdp(pageInfo.webSocketDebuggerUrl);
  await cdp.ready;
  console.log("Enabling CDP domains...");
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Network.enable");
  await cdp.send("Fetch.enable", {
    patterns: [
      { urlPattern: "*api.localhost:3000/*" },
      { urlPattern: "*api.localhost:3000*" },
    ],
  });

  const consoleErrors = [];
  cdp.on("Runtime.exceptionThrown", ({ exceptionDetails }) => {
    consoleErrors.push(
      exceptionDetails.exception?.description || exceptionDetails.text,
    );
  });
  cdp.on("Runtime.consoleAPICalled", ({ type, args }) => {
    if (type === "error") {
      consoleErrors.push(
        args.map((item) => item.value || item.description || "").join(" "),
      );
    }
  });
  cdp.on("Fetch.requestPaused", (params) => {
    void handleApiRequest(cdp, params);
  });

  const routes = [
    "/",
    "/berita",
    "/berita/festival-literasi",
    "/agenda",
    "/pengumuman",
    "/pengumuman/jadwal-pengambilan-rapor",
    "/gallery",
    "/gallery/401",
    "/profil-sekolah",
    "/visi-misi-tujuan",
    "/struktur-organisasi",
    "/kontak",
    "/ppdb",
    "/prestasi",
    "/ekstrakurikuler",
    "/login",
    "/login-pegawai",
  ];
  const widths = [360, 768, 1440];
  const results = [];

  for (const width of widths) {
    console.log(`Checking routes at ${width}px...`);
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width,
      height: width === 360 ? 800 : 1000,
      deviceScaleFactor: 1,
      mobile: width === 360,
    });
    for (const route of routes) {
      await cdp.send("Page.navigate", { url: `${frontendOrigin}${route}` });
      await sleep(550);
      await waitForPage(cdp);
      const metrics = await evaluate(
        cdp,
        `(() => ({
          path: location.pathname,
          width: innerWidth,
          scrollWidth: document.documentElement.scrollWidth,
          defaultTheme: Boolean(document.querySelector('.default-theme')),
          h1: document.querySelector('h1')?.innerText || '',
          text: document.body.innerText.slice(0, 500),
          loading: document.body.innerText.includes('Memuat') && document.querySelectorAll('.default-state__spinner').length > 0,
          developmentPlaceholder: /sedang dalam pengembangan|simulasi|terakreditasi a|rating 4\\.8/i.test(document.body.innerText)
        }))()`,
      );
      results.push({ route, ...metrics });
    }
  }

  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await cdp.send("Page.navigate", { url: frontendOrigin });
  await sleep(700);
  await waitForPage(cdp);
  await capture(cdp, 1440, 1000, "landing-desktop-1440.png", true);
  await capture(cdp, 360, 800, "landing-mobile-360.png", true);
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await cdp.send("Page.navigate", { url: `${frontendOrigin}/ppdb` });
  await sleep(700);
  await waitForPage(cdp);
  await capture(cdp, 1440, 1000, "ppdb-desktop-1440.png", true);

  const ppdbLayoutAudit = await evaluate(
    cdp,
    `(() => ({
      sections: [...document.querySelectorAll('.ppdb-information-grid section')].map((section) => ({
        text: section.querySelector('h2')?.innerText || '',
        sectionRect: section.getBoundingClientRect().toJSON(),
        headingRect: section.querySelector('h2')?.getBoundingClientRect().toJSON() || null,
        sectionBorderTop: getComputedStyle(section).borderTopWidth,
        listTop: section.querySelector('.stage-list, .numbered-list')?.getBoundingClientRect().top || null
      }))
    }))()`,
  );

  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 360,
    height: 800,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await cdp.send("Page.navigate", { url: frontendOrigin });
  await sleep(700);
  await waitForPage(cdp);
  const mobileMenuCheck = await evaluate(
    cdp,
    `(() => {
      const toggle = document.querySelector('.default-menu-toggle');
      toggle?.click();
      return {
        toggleExpanded: toggle?.getAttribute('aria-expanded') || '',
      };
    })()`,
  );
  await sleep(200);
  Object.assign(
    mobileMenuCheck,
    await evaluate(
      cdp,
      `(() => {
        const toggle = document.querySelector('.default-menu-toggle');
        const panel = document.querySelector('#default-mobile-navigation');
        const close = panel?.querySelector('.default-icon-button');
        const closeRect = close?.getBoundingClientRect();
        return {
          toggleExpanded: toggle?.getAttribute('aria-expanded') || '',
          panelVisible: Boolean(panel),
          scrollWidth: document.documentElement.scrollWidth,
          viewportWidth: innerWidth,
          closeWithinViewport: Boolean(closeRect && closeRect.left >= 0 && closeRect.right <= innerWidth)
        };
      })()`,
    ),
  );
  await capture(cdp, 360, 800, "mobile-menu-360.png");
  await cdp.send("Input.dispatchKeyEvent", {
    type: "keyDown",
    key: "Escape",
    code: "Escape",
    windowsVirtualKeyCode: 27,
  });
  await cdp.send("Input.dispatchKeyEvent", {
    type: "keyUp",
    key: "Escape",
    code: "Escape",
    windowsVirtualKeyCode: 27,
  });
  await sleep(150);
  const mobileMenuClosed = await evaluate(
    cdp,
    `!document.querySelector('#default-mobile-navigation')`,
  );

  await cdp.send("Page.navigate", { url: `${frontendOrigin}/ppdb` });
  await sleep(700);
  await waitForPage(cdp);
  await evaluate(
    cdp,
    `(() => {
      const button = [...document.querySelectorAll('.path-card button')][0];
      button?.click();
    })()`,
  );
  await sleep(300);
  const ppdbFormCheck = await evaluate(
    cdp,
    `(() => ({
      formVisible: Boolean(document.querySelector('#ppdb-registration')),
      focusedId: document.activeElement?.id || '',
      scrollWidth: document.documentElement.scrollWidth,
      viewportWidth: innerWidth
    }))()`,
  );

  await cdp.send("Page.navigate", { url: `${frontendOrigin}/gallery/401` });
  await sleep(700);
  await waitForPage(cdp);
  await evaluate(cdp, `document.querySelector('.photo-grid__item')?.click()`);
  await sleep(200);
  const lightboxOpen = await evaluate(
    cdp,
    `Boolean(document.querySelector('.photo-dialog')) && document.activeElement?.classList.contains('photo-dialog__close')`,
  );
  await cdp.send("Input.dispatchKeyEvent", {
    type: "keyDown",
    key: "Escape",
    code: "Escape",
    windowsVirtualKeyCode: 27,
  });
  await cdp.send("Input.dispatchKeyEvent", {
    type: "keyUp",
    key: "Escape",
    code: "Escape",
    windowsVirtualKeyCode: 27,
  });
  await sleep(150);
  const lightboxClosed = await evaluate(
    cdp,
    `!document.querySelector('.photo-dialog')`,
  );

  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await cdp.send("Page.navigate", { url: frontendOrigin });
  await sleep(700);
  await waitForPage(cdp);
  await evaluate(cdp, `document.body.focus()`);
  await cdp.send("Input.dispatchKeyEvent", {
    type: "keyDown",
    key: "Tab",
    code: "Tab",
    windowsVirtualKeyCode: 9,
  });
  await cdp.send("Input.dispatchKeyEvent", {
    type: "keyUp",
    key: "Tab",
    code: "Tab",
    windowsVirtualKeyCode: 9,
  });
  await sleep(100);
  const focusCheck = await evaluate(
    cdp,
    `(() => {
      const active = document.activeElement;
      const style = active ? getComputedStyle(active) : null;
      return {
        focusedTag: active?.tagName || '',
        focusedText: active?.textContent?.trim().slice(0, 80) || '',
        outlineStyle: style?.outlineStyle || '',
        outlineWidth: style?.outlineWidth || '',
        outlineColor: style?.outlineColor || ''
      };
    })()`,
  );

  activeTheme = "sma9abdya";
  await cdp.send("Page.navigate", { url: `${frontendOrigin}/?other-theme=1` });
  await sleep(1000);
  await waitForPage(cdp);
  const otherThemeCheck = await evaluate(
    cdp,
    `(() => ({
      hasSmaTheme: Boolean(document.querySelector('.sma-theme')),
      hasDefaultTheme: Boolean(document.querySelector('.default-theme')),
      title: document.querySelector('h1')?.innerText || '',
      bodyBackground: getComputedStyle(document.body).backgroundColor
    }))()`,
  );

  activeTheme = "theme-module-not-found";
  await cdp.send("Page.navigate", {
    url: `${frontendOrigin}/?fallback-check=1`,
  });
  await sleep(1000);
  await waitForPage(cdp);
  const fallbackCheck = await evaluate(
    cdp,
    `(() => ({
      hasDefaultTheme: Boolean(document.querySelector('.default-theme')),
      title: document.querySelector('h1')?.innerText || '',
      hasNotFound: document.body.innerText.includes('Halaman tidak ditemukan')
    }))()`,
  );

  const consoleErrorCountBeforeStates = consoleErrors.length;
  activeTheme = "default";
  mockContentMode = "empty";
  await cdp.send("Page.navigate", {
    url: `${frontendOrigin}/agenda?empty-check=1`,
  });
  await sleep(800);
  await waitForPage(cdp);
  const emptyStateCheck = await evaluate(
    cdp,
    `(() => ({
      hasEmptyTitle: document.body.innerText.includes('Agenda tidak ditemukan'),
      hasResetAction: [...document.querySelectorAll('button')].some((button) => button.textContent.includes('Reset filter'))
    }))()`,
  );

  mockContentMode = "error";
  await cdp.send("Page.navigate", {
    url: `${frontendOrigin}/berita?error-check=1`,
  });
  await sleep(800);
  await waitForPage(cdp);
  const errorStateCheck = await evaluate(
    cdp,
    `(() => ({
      hasErrorTitle: document.body.innerText.includes('Daftar berita belum dapat dimuat'),
      hasRetry: [...document.querySelectorAll('button')].some((button) => button.textContent.includes('Coba lagi'))
    }))()`,
  );

  mockContentMode = "normal";
  await cdp.send("Page.navigate", {
    url: `${frontendOrigin}/berita/alamat-tidak-valid`,
  });
  await sleep(800);
  await waitForPage(cdp);
  const invalidDetailCheck = await evaluate(
    cdp,
    `(() => ({
      hasNotFoundTitle: document.body.innerText.includes('Berita tidak ditemukan'),
      hasBackLink: Boolean(document.querySelector('a[href="/berita"]'))
    }))()`,
  );

  mockPpdbWindow = "upcoming";
  await cdp.send("Page.navigate", {
    url: `${frontendOrigin}/ppdb?upcoming-check=1`,
  });
  await sleep(800);
  await waitForPage(cdp);
  const ppdbUpcomingCheck = await evaluate(
    cdp,
    `(() => ({
      showsUpcoming: document.body.innerText.includes('Pendaftaran belum dibuka'),
      hasRegistrationButton: [...document.querySelectorAll('button')].some((button) => button.textContent.includes('Daftar'))
    }))()`,
  );

  mockPpdbWindow = "closed";
  await cdp.send("Page.navigate", {
    url: `${frontendOrigin}/ppdb?closed-check=1`,
  });
  await sleep(800);
  await waitForPage(cdp);
  const ppdbClosedCheck = await evaluate(
    cdp,
    `(() => ({
      showsClosed: document.body.innerText.includes('Pendaftaran ditutup'),
      hasRegistrationButton: [...document.querySelectorAll('button')].some((button) => button.textContent.includes('Daftar'))
    }))()`,
  );
  mockPpdbWindow = "normal";

  mockLandingMode = "error";
  await cdp.send("Page.navigate", {
    url: `${frontendOrigin}/kontak?retry-check=1`,
  });
  await sleep(800);
  await waitForPage(cdp);
  const contactRetryCheck = await evaluate(
    cdp,
    `(() => ({
      hasErrorTitle: document.body.innerText.includes('Kontak belum dapat dimuat'),
      hasRetry: [...document.querySelectorAll('button')].some((button) => button.textContent.includes('Coba lagi'))
    }))()`,
  );
  mockLandingMode = "normal";

  await evaluate(cdp, `localStorage.removeItem('pegawai_data')`);
  await cdp.send("Page.navigate", { url: `${frontendOrigin}/pegawai` });
  await sleep(700);
  await waitForPage(cdp);
  const employeeRedirectCheck = await evaluate(
    cdp,
    `({ path: location.pathname, hasLogin: document.body.innerText.includes('Login pegawai') })`,
  );
  await evaluate(
    cdp,
    `localStorage.setItem('pegawai_data', JSON.stringify({ id: 12, name: 'Aisyah Rahman', nip: '19800101 200501 2 001', status_aktif: 'aktif' }))`,
  );
  await cdp.send("Page.navigate", { url: `${frontendOrigin}/pegawai` });
  await sleep(900);
  await waitForPage(cdp);
  const employeePageCheck = await evaluate(
    cdp,
    `(() => ({
      pageVisible: Boolean(document.querySelector('.employee-page')),
      hasProfile: document.body.innerText.includes('Aisyah Rahman'),
      hasSchedule: document.body.innerText.includes('Bahasa Indonesia'),
      hasFakeAttendance: /22 \\/ 24|15 Mar 2026|Integrated Attendance System/.test(document.body.innerText),
      explainsServerSessionLimit: document.body.innerText.includes('endpoint logout pegawai belum tersedia'),
      usesHonestLeaveLabel: document.body.innerText.includes('Keluar dari tampilan pegawai')
    }))()`,
  );

  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 720,
    height: 500,
    screenWidth: 1440,
    screenHeight: 1000,
    deviceScaleFactor: 2,
    mobile: false,
  });
  const zoomRoutes = [
    "/",
    "/berita",
    "/agenda",
    "/kontak",
    "/ppdb",
    "/login-pegawai",
    "/pegawai",
  ];
  const zoom200Routes = [];
  for (const route of zoomRoutes) {
    await cdp.send("Page.navigate", {
      url: `${frontendOrigin}${route}?zoom-200-check=1`,
    });
    await sleep(700);
    await waitForPage(cdp);
    const metrics = await evaluate(
      cdp,
      `(() => {
        const visibleControls = [...document.querySelectorAll('button, a[href], input, select, textarea')]
          .filter((element) => {
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && getComputedStyle(element).visibility !== 'hidden';
          });
        const horizontalOverflowControls = visibleControls
          .filter((element) => {
            const rect = element.getBoundingClientRect();
            return rect.left < -1 || rect.right > innerWidth + 1;
          })
          .map((element) => element.textContent?.trim().slice(0, 60) || element.tagName);
        return {
          path: location.pathname,
          innerWidth,
          scrollWidth: document.documentElement.scrollWidth,
          devicePixelRatio,
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
          horizontalOverflowControls
        };
      })()`,
    );
    zoom200Routes.push({ route, ...metrics });
  }

  await cdp.send("Page.navigate", {
    url: `${frontendOrigin}/?zoom-200-menu=1`,
  });
  await sleep(700);
  await waitForPage(cdp);
  await evaluate(
    cdp,
    `document.querySelector('.default-menu-toggle')?.click()`,
  );
  await sleep(200);
  const zoom200Menu = await evaluate(
    cdp,
    `(() => {
      const close = document.querySelector('#default-mobile-navigation .default-icon-button');
      const rect = close?.getBoundingClientRect();
      return {
        panelVisible: Boolean(close),
        closeWithinViewport: Boolean(rect && rect.left >= 0 && rect.right <= innerWidth),
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth
      };
    })()`,
  );
  await cdp.send("Input.dispatchKeyEvent", {
    type: "keyDown",
    key: "Escape",
    code: "Escape",
    windowsVirtualKeyCode: 27,
  });
  await cdp.send("Input.dispatchKeyEvent", {
    type: "keyUp",
    key: "Escape",
    code: "Escape",
    windowsVirtualKeyCode: 27,
  });
  const zoom200Failures = zoom200Routes.filter(
    (item) =>
      item.overflow ||
      item.horizontalOverflowControls.length > 0 ||
      item.innerWidth !== 720 ||
      item.devicePixelRatio !== 2,
  );

  const expectedConsoleErrors = consoleErrors.slice(
    consoleErrorCountBeforeStates,
  );
  const unexpectedConsoleErrors = consoleErrors.slice(
    0,
    consoleErrorCountBeforeStates,
  );

  const overflowFailures = results.filter(
    (item) => item.scrollWidth > item.width + 1,
  );
  const routeFailures = results.filter(
    (item) =>
      item.path !== item.route ||
      !item.defaultTheme ||
      item.developmentPlaceholder,
  );
  const report = {
    generatedAt: new Date().toISOString(),
    frontendOrigin,
    fixture:
      "Browser Fetch interception; no production data was read or written.",
    routesChecked: results.length,
    viewports: widths,
    routeFailures,
    overflowFailures,
    ppdbLayoutAudit,
    interactions: {
      mobileMenu: {
        ...mobileMenuCheck,
        closedWithEscape: mobileMenuClosed,
      },
      ppdbFormOpen: ppdbFormCheck,
      galleryLightbox: {
        openedAndFocused: lightboxOpen,
        closedWithEscape: lightboxClosed,
      },
    },
    styleLeakCheck: {
      defaultStylesAbsentFromOtherTheme:
        otherThemeCheck.hasSmaTheme && !otherThemeCheck.hasDefaultTheme,
    },
    otherThemeCheck,
    fallbackCheck,
    states: {
      empty: emptyStateCheck,
      error: errorStateCheck,
      invalidDetail: invalidDetailCheck,
      ppdbWindow: {
        upcoming: ppdbUpcomingCheck,
        closed: ppdbClosedCheck,
      },
      contactRetry: contactRetryCheck,
      employee: {
        redirectWithoutSession: employeeRedirectCheck,
        authenticatedView: employeePageCheck,
      },
    },
    zoom200: {
      method:
        "1440px physical desktop emulated as 720 CSS px at devicePixelRatio 2, equivalent reflow for 200% browser zoom",
      routesChecked: zoom200Routes.length,
      failures: zoom200Failures,
      menu: zoom200Menu,
      routes: zoom200Routes,
    },
    focusCheck,
    consoleErrors: [...new Set(unexpectedConsoleErrors)],
    expectedConsoleErrorsFromIntentionalFailure: [
      ...new Set(expectedConsoleErrors),
    ],
    screenshots: [
      "landing-desktop-1440.png",
      "landing-mobile-360.png",
      "mobile-menu-360.png",
      "ppdb-desktop-1440.png",
    ],
  };
  await writeFile(
    join(evidenceDir, "verification.json"),
    JSON.stringify(report, null, 2),
  );
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  console.error(error);
  if (chromeErrorLog) console.error(chromeErrorLog);
  throw error;
} finally {
  cdp?.close();
  chrome.kill();
  await sleep(1200);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      await rm(userDataDir, { recursive: true, force: true });
      break;
    } catch {
      await sleep(500);
    }
  }
}
