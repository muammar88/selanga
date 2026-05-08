# Panduan Implementasi: Fitur Setting Telegram

Dokumen ini berisi panduan langkah demi langkah (step-by-step) untuk mengimplementasikan fitur Pengaturan Telegram untuk sekolah. Instruksi ini dirancang sangat detail agar dapat diikuti tanpa hambatan, menghindari error, dan memastikan seluruh *best practice* dari proyek ini terpenuhi.

---

## Tahap 1: Persiapan Database (Prisma)

**Tujuan:** Menambahkan kolom baru ke tabel `Sekolah` untuk menyimpan konfigurasi Telegram dan memperbarui *seed*. Pastikan kolom bersifat opsional (tidak wajib diisi / bisa kosong).

1. Buka file **`D:\PROJECT\Selanga\Backend\prisma\schema.prisma`**.
2. Cari model `Sekolah` (sekitar baris 170). Tambahkan dua variabel opsional berikut (bisa diletakkan di bawah `description` atau `meta`):
   ```prisma
   telegram_bot_token String?
   telegram_chat_id   String?
   ```
3. Buka file **`D:\PROJECT\Selanga\Backend\prisma\seeds\sekolah.seed.ts`**.
4. Pada bagian `update:` dan `create:` di dalam fungsi `sekolahSeed` (sekitar baris 110 & 122), tambahkan nilai *default* untuk variabel telegram tersebut agar aman saat proses seeding. Contoh:
   ```typescript
   update: {
     // ... properti lainnya
     telegram_bot_token: null,
     telegram_chat_id: null,
   },
   create: {
     // ... properti lainnya
     telegram_bot_token: null,
     telegram_chat_id: null,
   }
   ```
5. Buka terminal pada folder `Backend` dan jalankan migrasi database agar skema baru tersinkronisasi:
   ```bash
   npx prisma migrate dev --name add_telegram_settings
   ```
   Atau jika menggunakan push:
   ```bash
   npx prisma db push
   ```

---

## Tahap 2: Implementasi Backend (Module & Controller)

**Tujuan:** Membuat endpoint API untuk mengambil (`GET`) dan memperbarui (`PUT`) pengaturan telegram.

1. **Buat Folder Baru:**
   Buat direktori baru di backend:
   `D:\PROJECT\Selanga\Backend\src\sekolah\setting_telegram`
2. **Buat File Service & Controller:**
   Di dalam folder tersebut, buat file-file berikut mengikuti pola dari `pengaturan-umum.controller.ts`:
   - **`setting-telegram.module.ts`**: Mendeklarasikan modul ini.
   - **`setting-telegram.controller.ts`**: Menangani rute HTTP.
   - **`setting-telegram.service.ts`**: Berisi logika *query* ke database (Prisma).
   - **`dto/update-setting-telegram.dto.ts`**: DTO (Data Transfer Object) untuk validasi data dari *frontend*.

3. **Detail Isi Controller (`setting-telegram.controller.ts`):**
   ```typescript
   import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
   import { SettingTelegramService } from './setting-telegram.service';
   import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'; // Sesuaikan lokasi guard
   import { CurrentSekolah } from '../../common/decorators/current-sekolah.decorator'; // Sesuaikan lokasi
   import { UpdateSettingTelegramDto } from './dto/update-setting-telegram.dto';

   @Controller('setting-telegram')
   @UseGuards(JwtAuthGuard) // Atau guard relevan untuk sekolah
   export class SettingTelegramController {
     constructor(private readonly settingTelegramService: SettingTelegramService) {}

     @Get()
     async get(@CurrentSekolah('sekolah_id') sekolah_id: number) {
       return await this.settingTelegramService.getSetting(sekolah_id);
     }

     @Put()
     async update(
       @CurrentSekolah('sekolah_id') sekolah_id: number,
       @Body() updateDto: UpdateSettingTelegramDto
     ) {
       return await this.settingTelegramService.updateSetting(sekolah_id, updateDto);
     }
   }
   ```

4. **Detail Isi Service (`setting-telegram.service.ts`):**
   Ambil dan simpan atribut `telegram_bot_token` dan `telegram_chat_id` dari model `sekolah`. Gunakan injeksi `PrismaService`.

5. **Detail Isi DTO (`dto/update-setting-telegram.dto.ts`):**
   ```typescript
   import { IsOptional, IsString } from 'class-validator';

   export class UpdateSettingTelegramDto {
     @IsOptional()
     @IsString()
     telegram_bot_token?: string;

     @IsOptional()
     @IsString()
     telegram_chat_id?: string;
   }
   ```

6. **Registrasi ke Modul Sekolah:**
   Buka file **`D:\PROJECT\Selanga\Backend\src\sekolah\sekolah.module.ts`**.
   - Tambahkan `SettingTelegramModule` pada array `imports: []`.
   - Pastikan Anda mengimpor module tersebut dari jalur yang benar.

---

## Tahap 3: Implementasi Frontend (Component Vue)

**Tujuan:** Membuat form antarmuka untuk menyimpan *Bot Token* dan *Chat ID* Telegram sesuai dengan standar komponen aplikasi yang sudah ada.

1. **Buat Folder dan File Baru:**
   Buat folder baru:
   `D:\PROJECT\Selanga\Frontend\src\modules\Sekolah\SettingTelegram`
   Buat file Vue di dalamnya:
   `D:\PROJECT\Selanga\Frontend\src\modules\Sekolah\SettingTelegram\SettingTelegram.vue`

2. **Desain Komponen (`SettingTelegram.vue`):**
   - Ikuti contoh desain dan struktur form dari **`D:\PROJECT\Selanga\Frontend\src\modules\Sekolah\PengaturanUmum\PengaturanUmum.vue`**.
   - Tambahkan dua form input (tipe teks/password): **Telegram Bot Token** dan **Telegram Chat ID**.
   - Buat *state* menggunakan `ref()` untuk menyimpan nilai inputan.
   - Buat metode (fungsi) untuk mengambil data awal saat komponen dimuat (*onMounted*) dengan me-*request* ke endpoint `GET /sekolah/{uuid}/setting-telegram` (atau path base yang sudah didefinisikan aplikasi).
   - Buat metode untuk menyimpan (*Save/Submit*) menggunakan `PUT /sekolah/{uuid}/setting-telegram`. Pastikan menggunakan service API yang sudah ada (misalnya `api_sekolah.ts` atau Axios default yang digunakan komponen lain) dan menampilkan notifikasi suskses.
   - Berikan keterangan pada form bahwa pengisian variabel ini tidak bersifat wajib.

---

## Tahap 4: Registrasi Komponen Frontend

**Tujuan:** Mendaftarkan komponen Vue baru agar dikenali oleh Router dan Tabs sistem.

1. Buka file **`D:\PROJECT\Selanga\Frontend\src\views\sekolah\components\registry\tabComponents.ts`**.
2. Daftarkan _SettingTelegram.vue_ pada blok deklarasi yang ada:
   ```typescript
   export const tabComponents: Record<string, any> = {
     // ... list komponen lainnya
     setting_telegram: defineAsyncComponent(
       () => import('@modules/Sekolah/SettingTelegram/SettingTelegram.vue')
     ),
   };
   ```
3. Simpan file tersebut.

---

## Pengujian / QA
1. **Prisma:** Pastikan `npx prisma db push` atau `migrate` telah dijalankan sehingga tabel `Sekolah` sudah memiliki kolom `telegram_bot_token` dan `telegram_chat_id`.
2. **Backend:** Periksa menggunakan Postman atau Swagger apakah endpoint API dapat melakukan `GET` dan mengembalikan respons dengan *status code 200*. Coba lakukan simulasi penyimpanan (`PUT`) dan pastikan tersimpan ke database.
3. **Frontend:** Buka dashboard web, coba tambahkan menu *tab* untuk "setting_telegram" lalu buka halamannya. Pastikan desain form muncul, token awal berhasil ditampilkan (jika sudah ada), dan perubahan yang disimpan pada form benar-benar diteruskan ke backend dan menghasilkan notifikasi sukses.
