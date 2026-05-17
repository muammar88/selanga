<script setup lang="ts">
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';
import { 
  IconUser, 
  IconMail, 
  IconPhone, 
  IconMapPin, 
  IconBuilding,
  IconShield,
  IconKey
} from '@tabler/icons-vue';

const props = defineProps<{
  pegawai: {
    id: number;
    name: string;
    nip?: string;
    gender?: string;
    status_pegawai?: string;
    status_aktif?: string;
    username: string;
  }
}>();

const sekolahStore = useSekolahStore();
const fullPegawaiDetails = ref<any>({});
const isDataLoading = ref(true);

onMounted(async () => {
  try {
    const res = await axios.get(`${API_URL}/sekolah/${sekolahStore.uuid}/pegawai/profil`, { withCredentials: true });
    fullPegawaiDetails.value = res.data?.data || props.pegawai;
  } catch (error) {
    console.error('Error fetching full profile details:', error);
    fullPegawaiDetails.value = props.pegawai;
  } finally {
    isDataLoading.value = false;
  }
});
</script>

<template>
  <div class="p-8 space-y-10">
    <!-- Header Section -->
    <div>
      <h1 class="text-3xl font-bold text-sma-teks">Profil Saya 👤</h1>
      <p class="text-sma-teks-abu text-sm mt-1">Kelola informasi pribadi dan pengaturan keamanan akun Anda</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <!-- Left: Profile Summary -->
      <div class="bg-white rounded-[32px] border border-gray-100 p-8 shadow-sm text-center flex flex-col items-center">
        <img 
          :src="'https://ui-avatars.com/api/?name=' + pegawai.name + '&background=1a7abf&color=fff&size=150'" 
          class="w-32 h-32 rounded-[32px] object-cover border-4 border-sma-biru/10 shadow-lg mb-4"
        />
        <h3 class="font-bold text-lg text-sma-teks leading-tight">{{ pegawai.name }}</h3>
        <p class="text-sma-teks-abu text-xs mt-1">{{ pegawai.nip || 'NIP belum diatur' }}</p>
        
        <div class="mt-6 pt-6 border-t border-gray-50 w-full grid grid-cols-2 gap-4">
          <div>
            <p class="text-[10px] text-sma-teks-abu uppercase tracking-widest">Status</p>
            <p class="text-xs font-bold text-sma-teks mt-0.5">
              {{ fullPegawaiDetails.status_pegawai ? fullPegawaiDetails.status_pegawai.toUpperCase() : 'PEGAWAI' }}
            </p>
          </div>
          <div>
            <p class="text-[10px] text-sma-teks-abu uppercase tracking-widest">Jabatan</p>
            <p class="text-xs font-bold text-sma-teks mt-0.5">
              {{ fullPegawaiDetails.jabatanSekolah?.name || 'Guru Mapel' }}
            </p>
          </div>
        </div>

        <button class="w-full mt-8 py-3 rounded-xl bg-gray-50 text-[11px] font-bold text-sma-teks-abu hover:bg-sma-biru/5 hover:text-sma-biru transition-all flex items-center justify-center gap-2">
          <IconKey class="w-4 h-4" />
          Ubah Kata Sandi
        </button>
      </div>

      <!-- Right: Detailed Info -->
      <div class="lg:col-span-2 space-y-8">
        <div class="bg-white rounded-[32px] border border-gray-100 p-8 shadow-sm">
          <h3 class="text-lg font-bold text-sma-teks mb-6 flex items-center gap-2 border-b border-gray-50 pb-4">
            <IconUser class="w-5 h-5 text-sma-biru" />
            Informasi Pribadi
          </h3>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="space-y-1">
              <p class="text-xs text-sma-teks-abu">Nama Lengkap</p>
              <div class="flex items-center gap-2 text-sm text-sma-teks font-bold">
                <IconUser class="w-4 h-4 opacity-40" />
                {{ pegawai.name }}
              </div>
            </div>

            <div class="space-y-1">
              <p class="text-xs text-sma-teks-abu">NIP / ID Pegawai</p>
              <div class="flex items-center gap-2 text-sm text-sma-teks font-bold">
                <IconShield class="w-4 h-4 opacity-40" />
                {{ pegawai.nip || '-' }}
              </div>
            </div>

            <div class="space-y-1">
              <p class="text-xs text-sma-teks-abu">Username</p>
              <div class="flex items-center gap-2 text-sm text-sma-teks font-bold">
                <IconUser class="w-4 h-4 opacity-40" />
                {{ pegawai.username }}
              </div>
            </div>

            <div class="space-y-1">
              <p class="text-xs text-sma-teks-abu">Jenis Kelamin</p>
              <div class="flex items-center gap-2 text-sm text-sma-teks font-bold">
                <IconUser class="w-4 h-4 opacity-40" />
                {{ fullPegawaiDetails.gender === 'laki_laki' ? 'Laki-laki' : 'Perempuan' }}
              </div>
            </div>

            <div class="space-y-1 md:col-span-2">
              <p class="text-xs text-sma-teks-abu">Unit Kerja</p>
              <div class="flex items-center gap-2 text-sm text-sma-teks font-bold">
                <IconBuilding class="w-4 h-4 opacity-40" />
                SMA Negeri 9 Aceh Barat Daya (SMA 9 ABDYA)
              </div>
            </div>

            <div class="space-y-1 md:col-span-2">
              <p class="text-xs text-sma-teks-abu">Alamat Instansi</p>
              <div class="flex items-center gap-2 text-sm text-sma-teks font-bold">
                <IconMapPin class="w-4 h-4 opacity-40" />
                Jl. Pendidikan No. 9, Aceh Barat Daya, Aceh
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
