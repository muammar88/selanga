<script setup lang="ts">
import { ref, computed } from 'vue';
import InputText from '@/components/Form/InputText.vue';
import InputDate from '@/components/Form/InputDate.vue';
import InputFile from '@/components/Form/InputFile.vue';
import TextArea from '@/components/Form/TextArea.vue';
import SelectFieldCustom from '@/components/Form/SelectFieldCustom.vue';
import Button from '@/components/Button/BaseButton.vue';

const form = ref({
  noPendaftaran: 'PMB20250004',
  namaLengkap: '',
  nisn: '',
  nik: '',
  tempatLahir: '',
  tanggalLahir: '',
  jenisKelamin: '',
  alamat: '',
  sekolahAsal: '',
  noHp: '',
  namaAyah: '',
  namaIbu: '',
  pekerjaanAyah: '',
  pekerjaanIbu: '',
  statusAyah: '',
  statusIbu: '',
  pernyataanBenar: false
});

const errors = ref<Record<string, string>>({});

const usia = computed(() => {
  if (!form.value.tanggalLahir) return '';
  const birthDate = new Date(form.value.tanggalLahir);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age > 0 ? `${age} Tahun` : '';
});

const jkOptions = [
  { value: 'L', label: 'Laki-laki' },
  { value: 'P', label: 'Perempuan' }
];

const pekerjaanOptions = [
  { value: 'PNS/TNI/POLRI', label: 'PNS/TNI/POLRI' },
  { value: 'Karyawan Swasta', label: 'Karyawan Swasta' },
  { value: 'Wiraswasta', label: 'Wiraswasta' },
  { value: 'Petani/Buruh', label: 'Petani/Buruh' },
  { value: 'Tidak Bekerja', label: 'Tidak Bekerja' },
  { value: 'Lainnya', label: 'Lainnya' }
];

const statusOptions = [
  { value: 'Masih Hidup', label: 'Masih Hidup' },
  { value: 'Meninggal Dunia', label: 'Meninggal Dunia' }
];

const submitForm = () => {
    // Handling form submit
    console.log(form.value);
}
</script>

<template>
  <div class="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
    <div class="bg-white shadow rounded-lg p-6 sm:p-8">
      <h2 class="text-2xl font-bold text-gray-900 mb-6">Formulir Pendaftaran Siswa Baru</h2>
      
      <form @submit.prevent="submitForm" class="space-y-8">
        <!-- Data Siswa -->
        <section>
          <h3 class="text-lg font-medium text-gray-900 border-b pb-2 mb-4">Data Pribadi Siswa</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <InputText id="noPendaftaran" label="Nomor Pendaftaran" v-model="form.noPendaftaran" disabled />
            <InputText id="namaLengkap" label="Nama Lengkap" v-model="form.namaLengkap" placeholder="Masukkan nama lengkap" required />
            <InputText id="nisn" label="NISN" v-model="form.nisn" placeholder="Masukkan NISN" required />
            <InputText id="nik" label="NIK" v-model="form.nik" placeholder="Masukkan NIK (16 digit)" required />
            <InputText id="tempatLahir" label="Tempat Lahir" v-model="form.tempatLahir" placeholder="Tempat lahir" required />
            <InputDate id="tanggalLahir" label="Tanggal Lahir" v-model="form.tanggalLahir" required />
            <InputText id="usia" label="Usia" :modelValue="usia" disabled placeholder="Terisi otomatis" />
            <SelectFieldCustom id="jenisKelamin" label="Jenis Kelamin" v-model="form.jenisKelamin" :options="jkOptions" required />
            <div class="md:col-span-2">
               <TextArea id="alamat" label="Alamat Lengkap" v-model="form.alamat" rows="3" placeholder="Masukkan alamat domisili" required />
            </div>
            <InputText id="sekolahAsal" label="Asal Sekolah" v-model="form.sekolahAsal" placeholder="Nama sekolah asal" required />
            <InputText id="noHp" label="Nomor HP/WhatsApp" v-model="form.noHp" placeholder="08xxxxxxxxxx" required />
          </div>
        </section>

        <!-- Data Orang Tua -->
        <section>
          <h3 class="text-lg font-medium text-gray-900 border-b pb-2 mb-4">Data Orang Tua / Wali</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <InputText id="namaAyah" label="Nama Ayah" v-model="form.namaAyah" placeholder="Nama lengkap ayah" required />
            <InputText id="namaIbu" label="Nama Ibu" v-model="form.namaIbu" placeholder="Nama lengkap ibu" required />
            <SelectFieldCustom id="statusAyah" label="Status Ayah" v-model="form.statusAyah" :options="statusOptions" required />
            <SelectFieldCustom id="statusIbu" label="Status Ibu" v-model="form.statusIbu" :options="statusOptions" required />
            <SelectFieldCustom id="pekerjaanAyah" label="Pekerjaan Ayah" v-model="form.pekerjaanAyah" :options="pekerjaanOptions" required />
            <SelectFieldCustom id="pekerjaanIbu" label="Pekerjaan Ibu" v-model="form.pekerjaanIbu" :options="pekerjaanOptions" required />
          </div>
        </section>

        <!-- Upload Dokumen -->
        <section>
          <h3 class="text-lg font-medium text-gray-900 border-b pb-2 mb-4">Upload Dokumen</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div class="bg-gray-50 p-4 rounded-lg border border-gray-100">
                <InputFile id="kk" label="Upload Kartu Keluarga (KK)" accept=".jpg,.jpeg,.png,.pdf" buttonText="Pilih File" required />
            </div>
            <div class="bg-gray-50 p-4 rounded-lg border border-gray-100">
                <InputFile id="akta" label="Upload Akta Kelahiran" accept=".jpg,.jpeg,.png,.pdf" buttonText="Pilih File" required />
            </div>
            <div class="bg-gray-50 p-4 rounded-lg border border-gray-100">
                <InputFile id="ktpOrtu" label="Upload KTP Orang Tua" accept=".jpg,.jpeg,.png,.pdf" buttonText="Pilih File" required />
            </div>
            <div class="bg-gray-50 p-4 rounded-lg border border-gray-100">
                <InputFile id="sertifikat" label="Upload Sertifikat (Opsional)" accept=".jpg,.jpeg,.png,.pdf" buttonText="Pilih File" />
            </div>
          </div>
        </section>

        <!-- Persetujuan -->
        <div class="flex items-start">
          <div class="flex items-center h-5">
            <input id="pernyataan" v-model="form.pernyataanBenar" type="checkbox" class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500" required>
          </div>
          <label for="pernyataan" class="ms-2 text-sm font-medium text-gray-900">Saya menyatakan bahwa data yang saya isikan adalah benar dan dapat dipertanggungjawabkan.</label>
        </div>

        <div class="flex justify-end pt-5 border-t border-gray-200">
             <Button type="button" variant="secondary" class="mr-3">Batal</Button>
             <Button type="submit" variant="primary" :disabled="!form.pernyataanBenar">Simpan & Lanjutkan</Button>
        </div>
      </form>
    </div>
  </div>
</template>
