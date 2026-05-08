<template>
  <section id="daftar" class="py-16 md:py-[72px] bg-sma-abu-terang">
    <div class="max-w-[1200px] mx-auto px-4 md:px-6">

      <div class="text-center mb-10">
        <span class="block text-[11px] font-bold tracking-[2px] uppercase text-sma-biru-muda mb-2">✏️ Formulir Online</span>
        <h2 class="font-bold text-sma-teks" style="font-size:clamp(22px,3vw,32px)">
          Daftar <span class="text-sma-biru">Sekarang</span>
        </h2>
        <p class="text-sma-teks-abu text-sm leading-relaxed mt-2 max-w-lg mx-auto">
          Isi formulir di bawah ini dengan data yang benar dan lengkap.
        </p>
      </div>

      <!-- Form Card -->
      <div class="bg-white rounded-2xl shadow-card overflow-hidden">

        <!-- Header -->
        <div class="px-6 md:px-9 py-7 text-white"
             style="background:linear-gradient(135deg,#0d4f82,#1a7abf)">
          <h2 class="font-bold text-[18px] md:text-[20px] mb-1">Formulir Pendaftaran PPDB 2025/2026</h2>
          <p class="text-white/70 text-sm">Pastikan semua data yang Anda masukkan sudah benar sebelum mengirimkan formulir</p>
        </div>

        <!-- Steps bar -->
        <div class="flex overflow-x-auto border-b border-sma-abu bg-sma-abu-terang">
          <div v-for="(s, i) in steps" :key="i"
               class="flex-1 flex items-center justify-center gap-2 px-3 py-3.5 text-[12px] font-semibold border-b-[3px] transition-colors cursor-pointer whitespace-nowrap min-w-[100px]"
               :class="{
                 'text-sma-biru border-sma-biru': currentStep === i + 1,
                 'text-sma-biru-muda border-transparent': currentStep > i + 1,
                 'text-sma-teks-abu border-transparent': currentStep < i + 1,
               }"
               @click="goStep(i + 1)">
            <span class="w-[22px] h-[22px] rounded-full border-2 border-current flex items-center justify-center text-[11px] shrink-0"
                  :class="currentStep > i + 1 ? 'bg-sma-biru-muda border-sma-biru-muda text-white' : currentStep === i + 1 ? 'bg-sma-biru border-sma-biru text-white' : ''">
              <i v-if="currentStep > i + 1" class="ti ti-check text-xs" />
              <span v-else>{{ i + 1 }}</span>
            </span>
            <span class="hidden sm:inline">{{ s }}</span>
          </div>
        </div>

        <!-- Body -->
        <div class="px-5 md:px-9 py-8">

          <!-- Alert error -->
          <Transition name="fade">
            <div v-if="errorMsg"
                 class="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 mb-6 text-sm">
              <i class="ti ti-alert-triangle text-base shrink-0" /> {{ errorMsg }}
            </div>
          </Transition>

          <!-- ── Step 1: Data Diri ── -->
          <div v-show="currentStep === 1">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <Field label="Nama Lengkap" required>
                <input v-model="form.nama" type="text" placeholder="Sesuai akta kelahiran" />
              </Field>
              <Field label="NISN" required>
                <input v-model="form.nisn" type="text" placeholder="10 digit NISN" maxlength="10" />
              </Field>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              <Field label="Tempat Lahir" required>
                <input v-model="form.tempatLahir" type="text" placeholder="Kota kelahiran" />
              </Field>
              <Field label="Tanggal Lahir" required>
                <input v-model="form.tglLahir" type="date" />
              </Field>
              <Field label="Jenis Kelamin" required>
                <select v-model="form.jk">
                  <option value="">-- Pilih --</option>
                  <option>Laki-laki</option>
                  <option>Perempuan</option>
                </select>
              </Field>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <Field label="Asal Sekolah" required>
                <input v-model="form.sekolah" type="text" placeholder="Nama SMP/MTs asal" />
              </Field>
              <Field label="Nilai Rata-rata Rapor" required>
                <input v-model="form.nilai" type="number" placeholder="Contoh: 85.50" min="0" max="100" step="0.01" />
              </Field>
            </div>
            <div class="mb-4">
              <Field label="Alamat Lengkap" required>
                <textarea v-model="form.alamat" rows="3"
                          placeholder="Jalan, RT/RW, Kelurahan, Kecamatan, Kota/Kabupaten" />
              </Field>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Nomor HP / WhatsApp" required>
                <input v-model="form.hp" type="tel" placeholder="08xxxxxxxxxx" />
              </Field>
              <Field label="Email" required>
                <input v-model="form.email" type="email" placeholder="email@contoh.com" />
              </Field>
            </div>
          </div>

          <!-- ── Step 2: Data Orang Tua ── -->
          <div v-show="currentStep === 2">
            <div class="text-sm font-semibold text-sma-biru-tua mb-4 pb-2 border-b border-sma-abu flex items-center gap-2">
              👨 Data Ayah / Wali
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <Field label="Nama Ayah/Wali" required>
                <input v-model="form.namaAyah" type="text" placeholder="Nama lengkap" />
              </Field>
              <Field label="Pekerjaan">
                <input v-model="form.kerjaAyah" type="text" placeholder="Pekerjaan ayah/wali" />
              </Field>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <Field label="Nomor HP Ayah/Wali" required>
                <input v-model="form.hpAyah" type="tel" placeholder="08xxxxxxxxxx" />
              </Field>
              <Field label="Penghasilan Bulanan">
                <select v-model="form.penghasilan">
                  <option value="">-- Pilih --</option>
                  <option>Di bawah Rp 1.000.000</option>
                  <option>Rp 1.000.000 – Rp 3.000.000</option>
                  <option>Rp 3.000.000 – Rp 5.000.000</option>
                  <option>Di atas Rp 5.000.000</option>
                </select>
              </Field>
            </div>
            <div class="text-sm font-semibold text-sma-biru-tua mb-4 pb-2 border-b border-sma-abu flex items-center gap-2">
              👩 Data Ibu
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <Field label="Nama Ibu" required>
                <input v-model="form.namaIbu" type="text" placeholder="Nama lengkap ibu" />
              </Field>
              <Field label="Pekerjaan">
                <input v-model="form.kerjaIbu" type="text" placeholder="Pekerjaan ibu" />
              </Field>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Nomor HP Ibu">
                <input v-model="form.hpIbu" type="tel" placeholder="08xxxxxxxxxx" />
              </Field>
              <Field label="Email Orang Tua">
                <input v-model="form.emailOrtua" type="email" placeholder="email@contoh.com" />
              </Field>
            </div>
          </div>

          <!-- ── Step 3: Jalur & Berkas ── -->
          <div v-show="currentStep === 3">
            <div class="mb-6">
              <Field label="Jalur Pendaftaran" required>
                <select v-model="form.jalur">
                  <option value="">-- Pilih Jalur --</option>
                  <option value="zonasi">Jalur Zonasi (60% kuota)</option>
                  <option value="prestasi">Jalur Prestasi (30% kuota)</option>
                  <option value="afirmasi">Jalur Afirmasi (10% kuota)</option>
                </select>
              </Field>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              <UploadField label="Ijazah / SKL" required sub="PDF atau JPG, maks. 2 MB" icon="ti-file-upload"
                           v-model="files.ijazah" />
              <UploadField label="Kartu Keluarga" required sub="PDF atau JPG, maks. 2 MB" icon="ti-file-upload"
                           v-model="files.kk" />
              <UploadField label="Rapor Kelas 7–9" required sub="PDF, maks. 5 MB" icon="ti-file-upload"
                           v-model="files.rapor" accept=".pdf" />
              <UploadField label="Pas Foto 3×4" sub="JPG/PNG, maks. 1 MB" icon="ti-photo-up"
                           v-model="files.foto" accept=".jpg,.jpeg,.png" />
            </div>
          </div>

          <!-- ── Step 4: Konfirmasi ── -->
          <div v-show="currentStep === 4">
            <div v-if="!submitted">
              <!-- Summary -->
              <div class="bg-sma-abu-terang rounded-xl p-5 mb-6">
                <div class="font-bold text-[15px] text-sma-biru-tua mb-4 flex items-center gap-2">
                  <i class="ti ti-clipboard-check text-xl" /> Ringkasan Pendaftaran
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <SummaryItem label="Nama Lengkap"  :val="form.nama"    />
                  <SummaryItem label="NISN"           :val="form.nisn"    />
                  <SummaryItem label="Asal Sekolah"   :val="form.sekolah" />
                  <SummaryItem label="Jalur Daftar"   :val="jalurLabel"   />
                  <SummaryItem label="Nomor HP"       :val="form.hp"      />
                  <SummaryItem label="Email"          :val="form.email"   />
                </div>
              </div>

              <!-- Agreement -->
              <label class="flex items-start gap-3 cursor-pointer text-[13px] text-sma-teks-abu leading-relaxed">
                <div class="w-[18px] h-[18px] rounded-[5px] border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all cursor-pointer"
                     :style="agreed
                       ? 'background:#1a7abf;border-color:#1a7abf'
                       : 'background:white;border-color:#ddeaf5'"
                     @click="agreed = !agreed">
                  <svg v-if="agreed" width="10" height="10" fill="none" stroke="white" stroke-width="3" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
                  </svg>
                </div>
                Saya menyatakan bahwa semua data yang saya isi adalah benar dan dapat
                dipertanggungjawabkan. Saya memahami bahwa data palsu akan mengakibatkan
                pembatalan pendaftaran.
              </label>
            </div>

            <!-- Success state -->
            <div v-else class="text-center py-8">
              <div class="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5 text-4xl"
                   style="background:linear-gradient(135deg,#1a7abf,#3aaee0)">🎉</div>
              <h3 class="font-bold text-xl text-sma-teks mb-2">Pendaftaran Berhasil Dikirim!</h3>
              <p class="text-sma-teks-abu text-sm leading-relaxed max-w-sm mx-auto mb-4">
                Nomor pendaftaran Anda: <strong class="text-sma-biru">{{ regNumber }}</strong>.
                Silakan cek email <strong>{{ form.email }}</strong> untuk konfirmasi lebih lanjut.
              </p>
              <div class="inline-flex flex-col sm:flex-row gap-3 mt-2">
                <a href="#" class="inline-flex items-center gap-2 font-semibold text-sm px-5 py-2.5 rounded-xl no-underline text-white"
                   style="background:linear-gradient(90deg,#1a7abf,#3aaee0)">
                  <i class="ti ti-download" /> Unduh Bukti Pendaftaran
                </a>
                <button class="inline-flex items-center gap-2 font-semibold text-sm px-5 py-2.5 rounded-xl border border-sma-abu text-sma-teks-abu bg-white hover:border-sma-biru hover:text-sma-biru transition-all"
                        @click="resetForm">
                  <i class="ti ti-refresh" /> Daftar Akun Baru
                </button>
              </div>
            </div>
          </div>

          <!-- Navigation -->
          <div v-if="!submitted" class="flex items-center justify-between mt-8 pt-6 border-t border-sma-abu flex-wrap gap-3">
            <button v-if="currentStep > 1"
                    class="inline-flex items-center gap-2 text-[13px] font-semibold text-sma-teks-abu bg-sma-abu-terang border border-sma-abu px-5 py-2.5 rounded-xl cursor-pointer transition-all hover:border-sma-biru hover:text-sma-biru"
                    @click="prevStep">
              <i class="ti ti-arrow-left" /> Sebelumnya
            </button>
            <span class="text-[12px] text-sma-teks-abu ml-auto mr-auto">Langkah {{ currentStep }} dari {{ steps.length }}</span>
            <button v-if="currentStep < steps.length"
                    class="inline-flex items-center gap-2 text-[13px] font-bold text-white px-6 py-2.5 rounded-xl cursor-pointer border-none transition-all hover:-translate-y-px"
                    style="background:linear-gradient(90deg,#1a7abf,#3aaee0);box-shadow:0 3px 12px rgba(26,122,191,0.3)"
                    @click="nextStep">
              Selanjutnya <i class="ti ti-arrow-right" />
            </button>
            <button v-else
                    class="inline-flex items-center gap-2 text-[13px] font-bold text-white px-6 py-2.5 rounded-xl cursor-pointer border-none transition-all hover:-translate-y-px"
                    style="background:linear-gradient(90deg,#f07b1a,#f5a94a);box-shadow:0 3px 12px rgba(240,123,26,0.35)"
                    @click="submitForm">
              <i class="ti ti-send" /> Kirim Pendaftaran
            </button>
          </div>

        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'

// ── Sub-components ──────────────────────────────
const Field = {
  props: ['label', 'required'],
  template: `
    <div class="flex flex-col gap-1.5">
      <label class="text-[12px] font-semibold text-sma-teks">
        {{ label }} <span v-if="required" class="text-red-500">*</span>
      </label>
      <slot />
    </div>
  `,
}

const UploadField = {
  props: ['label', 'required', 'sub', 'icon', 'modelValue', 'accept'],
  emits: ['update:modelValue'],
  template: `
    <div class="flex flex-col gap-1.5">
      <label class="text-[12px] font-semibold text-sma-teks">
        {{ label }} <span v-if="required" class="text-red-500">*</span>
      </label>
      <div class="border-2 border-dashed border-sma-abu rounded-xl p-6 text-center cursor-pointer transition-all hover:border-sma-biru hover:bg-sma-biru/[0.02] bg-sma-abu-terang"
           @click="$refs.input.click()">
        <i :class="'ti ' + icon + ' text-2xl text-sma-biru-muda block mb-2'" />
        <div v-if="!modelValue" >
          <div class="text-[13px] font-semibold text-sma-teks">Klik untuk upload</div>
          <div class="text-[11px] text-sma-teks-abu mt-1">{{ sub }}</div>
        </div>
        <div v-else class="text-[13px] font-semibold text-sma-biru">✓ {{ modelValue.name }}</div>
      </div>
      <input ref="input" type="file" :accept="accept || '.pdf,.jpg,.jpeg,.png'" class="hidden"
             @change="$emit('update:modelValue', $event.target.files[0])" />
    </div>
  `,
}

const SummaryItem = {
  props: ['label', 'val'],
  template: `
    <div class="bg-white rounded-xl p-3.5">
      <div class="text-[11px] text-sma-teks-abu mb-0.5">{{ label }}</div>
      <div class="text-[13px] font-semibold text-sma-teks">{{ val || '—' }}</div>
    </div>
  `,
}

// ── State ──────────────────────────────────────
const steps = ['Data Diri', 'Orang Tua', 'Jalur & Berkas', 'Konfirmasi']
const currentStep = ref(1)
const errorMsg    = ref('')
const agreed      = ref(false)
const submitted   = ref(false)
const regNumber   = ref('')

const form = reactive({
  nama: '', nisn: '', tempatLahir: '', tglLahir: '', jk: '',
  sekolah: '', nilai: '', alamat: '', hp: '', email: '',
  namaAyah: '', kerjaAyah: '', hpAyah: '', penghasilan: '',
  namaIbu: '', kerjaIbu: '', hpIbu: '', emailOrtua: '',
  jalur: '',
})

const files = reactive({ ijazah: null, kk: null, rapor: null, foto: null })

const jalurLabel = computed(() => {
  const m = { zonasi: 'Jalur Zonasi', prestasi: 'Jalur Prestasi', afirmasi: 'Jalur Afirmasi' }
  return m[form.jalur] || form.jalur || '—'
})

// ── Validation ─────────────────────────────────
function validate (step) {
  if (step === 1) {
    if (!form.nama.trim()) return 'Nama lengkap wajib diisi.'
    if (!form.nisn.trim() || form.nisn.length !== 10) return 'NISN harus 10 digit.'
    if (!form.hp.trim())    return 'Nomor HP wajib diisi.'
    if (!form.email.trim()) return 'Email wajib diisi.'
    if (!form.sekolah.trim()) return 'Asal sekolah wajib diisi.'
  }
  if (step === 2) {
    if (!form.namaAyah.trim()) return 'Nama ayah/wali wajib diisi.'
    if (!form.hpAyah.trim())   return 'Nomor HP ayah/wali wajib diisi.'
    if (!form.namaIbu.trim())  return 'Nama ibu wajib diisi.'
  }
  if (step === 3) {
    if (!form.jalur) return 'Pilih jalur pendaftaran terlebih dahulu.'
    if (!files.ijazah) return 'Upload Ijazah/SKL wajib dilakukan.'
    if (!files.kk)     return 'Upload Kartu Keluarga wajib dilakukan.'
    if (!files.rapor)  return 'Upload rapor wajib dilakukan.'
  }
  return ''
}

function nextStep () {
  const err = validate(currentStep.value)
  if (err) { errorMsg.value = err; return }
  errorMsg.value = ''
  currentStep.value++
  scrollToForm()
}

function prevStep () {
  errorMsg.value = ''
  currentStep.value--
  scrollToForm()
}

function goStep (n) {
  if (n < currentStep.value) { currentStep.value = n; errorMsg.value = ''; scrollToForm() }
}

function scrollToForm () {
  document.getElementById('daftar')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function submitForm () {
  if (!agreed.value) { errorMsg.value = 'Harap centang pernyataan persetujuan sebelum mengirim.'; return }
  errorMsg.value = ''
  regNumber.value = 'PPDB-2025-' + Math.floor(10000 + Math.random() * 90000)
  submitted.value = true
}

function resetForm () {
  Object.keys(form).forEach(k => form[k] = '')
  Object.keys(files).forEach(k => files[k] = null)
  currentStep.value = 1
  agreed.value = false
  submitted.value = false
  errorMsg.value = ''
}
</script>

<style scoped>
input, select, textarea {
  @apply w-full px-3.5 py-2.5 rounded-xl border-[1.5px] border-sma-abu bg-sma-abu-terang text-[13px] font-sans text-sma-teks outline-none transition-all;
}
input:focus, select:focus, textarea:focus {
  @apply border-sma-biru bg-white;
  box-shadow: 0 0 0 3px rgba(26,122,191,0.1);
}
textarea { resize: vertical; }
.fade-enter-active, .fade-leave-active { transition: opacity .2s, transform .2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: translateY(-6px); }

.shadow-card {
  box-shadow: 0 4px 24px rgba(26,122,191,0.12);
}
</style>
