import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const evidenceDir = path.dirname(fileURLToPath(import.meta.url));
const stateFile = path.join(evidenceDir, 'stub-state.json');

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

let settings = {
  has_template: false,
  updated_at: null,
  layout_config: structuredClone(defaultLayout),
  konten_belakang: '',
  teks_penerbitan: 'Banda Aceh, 25 November 2026',
  nama_kepala_sekolah: 'Drs. Ahmad',
  jabatan_kepala_sekolah: 'Kepala Sekolah',
  assets: {
    background_depan: false,
    background_belakang: false,
    tanda_tangan: false,
    stempel: false,
  },
  sekolah: {
    name: 'SMA Uji Selanga',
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
    name: 'Akademik',
    icon: 'school',
    path: 'akademik',
    tabs: [],
    submenus: [
      {
        id: 11,
        name: 'Data Siswa',
        icon: 'users',
        path: 'akademik',
        tabs: [{ id: 111, name: 'Daftar Siswa', path: 'daftar_siswa', icon: 'users' }],
      },
    ],
  },
];

function corsHeaders(request) {
  return {
    'Access-Control-Allow-Origin': request.headers.origin || 'http://localhost:5173',
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET,PUT,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Cache-Control': 'no-store',
  };
}

function sendJson(request, response, status, body) {
  response.writeHead(status, {
    ...corsHeaders(request),
    'Content-Type': 'application/json; charset=utf-8',
  });
  response.end(JSON.stringify(body));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    request.on('data', (chunk) => chunks.push(chunk));
    request.on('end', () => resolve(Buffer.concat(chunks)));
    request.on('error', reject);
  });
}

function parseMultipart(buffer, contentType) {
  const boundaryMatch = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || '');
  const boundary = boundaryMatch?.[1] || boundaryMatch?.[2];
  if (!boundary) return {};

  const fields = {};
  const parts = buffer.toString('latin1').split(`--${boundary}`);
  for (const part of parts) {
    const separator = part.indexOf('\r\n\r\n');
    if (separator < 0) continue;
    const headers = part.slice(0, separator);
    const name = /name="([^"]+)"/i.exec(headers)?.[1];
    if (!name) continue;
    let value = part.slice(separator + 4);
    if (value.endsWith('\r\n')) value = value.slice(0, -2);
    fields[name] = Buffer.from(value, 'latin1').toString('utf8');
  }
  return fields;
}

async function persistState() {
  await fs.writeFile(stateFile, JSON.stringify(settings, null, 2), 'utf8');
}

const server = http.createServer(async (request, response) => {
  if (request.method === 'OPTIONS') {
    response.writeHead(204, corsHeaders(request));
    response.end();
    return;
  }

  const url = new URL(request.url || '/', 'http://api.localhost:3000');
  const pathname = url.pathname;

  if (request.method === 'GET' && pathname.endsWith('/dashboard')) {
    sendJson(request, response, 200, {
      data: {
        menus: navigation,
        sekolah: {
          id: 1,
          uuid: 'smoke-school',
          name: settings.sekolah.name,
          logo: settings.sekolah.logo,
          alamat: settings.sekolah.alamat,
          kabupaten_kota: settings.sekolah.kabupaten_kota,
          primary_color: settings.sekolah.primary_color,
          secondary_color: settings.sekolah.secondary_color,
          theme_path: 'default',
          title: settings.sekolah.name,
          description: 'Sekolah uji Issue 058',
          icon: 'favicon.ico',
          meta: {},
        },
      },
    });
    return;
  }

  if (request.method === 'GET' && pathname.endsWith('/update-profile/sekolah/me')) {
    sendJson(request, response, 200, {
      data: {
        id: 1,
        username: 'smoke-admin',
        name: 'Admin Uji',
        role: 'admin',
      },
    });
    return;
  }

  if (request.method === 'GET' && pathname.endsWith('/siswa')) {
    sendJson(request, response, 200, { data: { list: [], total: 0 } });
    return;
  }

  if (request.method === 'GET' && pathname.endsWith('/pengaturan-kartu-siswa')) {
    sendJson(request, response, 200, { data: settings });
    return;
  }

  if (request.method === 'GET' && pathname.includes('/pengaturan-kartu-siswa/assets/')) {
    sendJson(request, response, 404, { message: 'Aset tidak tersedia pada smoke test.' });
    return;
  }

  if (request.method === 'PUT' && pathname.endsWith('/pengaturan-kartu-siswa')) {
    const fields = parseMultipart(
      await readBody(request),
      request.headers['content-type'] || '',
    );
    if (fields.layout_config) settings.layout_config = JSON.parse(fields.layout_config);
    if (fields.konten_belakang !== undefined) settings.konten_belakang = fields.konten_belakang;
    if (fields.teks_penerbitan !== undefined) settings.teks_penerbitan = fields.teks_penerbitan;
    if (fields.nama_kepala_sekolah !== undefined) {
      settings.nama_kepala_sekolah = fields.nama_kepala_sekolah;
    }
    if (fields.jabatan_kepala_sekolah !== undefined) {
      settings.jabatan_kepala_sekolah = fields.jabatan_kepala_sekolah;
    }
    settings.has_template = true;
    settings.updated_at = new Date().toISOString();
    await persistState();
    sendJson(request, response, 200, { data: settings });
    return;
  }

  if (request.method === 'POST' && pathname.endsWith('/pengaturan-kartu-siswa/reset')) {
    settings = {
      ...settings,
      has_template: false,
      updated_at: null,
      layout_config: structuredClone(defaultLayout),
      konten_belakang: '',
      teks_penerbitan: '',
      nama_kepala_sekolah: '',
      jabatan_kepala_sekolah: 'Kepala Sekolah',
    };
    await persistState();
    sendJson(request, response, 201, { data: settings });
    return;
  }

  sendJson(request, response, 404, {
    message: `Endpoint smoke test tidak dikenal: ${request.method} ${pathname}`,
  });
});

server.listen(3000, '127.0.0.1', () => {
  console.log('Issue 058 smoke API listening on http://127.0.0.1:3000');
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
