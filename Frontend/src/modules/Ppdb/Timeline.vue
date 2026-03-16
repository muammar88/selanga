<script setup lang="ts">
// Dummy data
const timelineEvents = [
  { id: 1, title: 'Sosialisasi PPDB', date: '01 - 15 Mei 2025', desc: 'Penyebaran informasi mengenai alur dan syarat pendaftaran.', status: 'completed' },
  { id: 2, title: 'Pendaftaran Online', date: '16 - 31 Mei 2025', desc: 'Pengisian formulir dan upload dokumen persyaratan melalui website.', status: 'active' },
  { id: 3, title: 'Verifikasi Berkas', date: '01 - 10 Juni 2025', desc: 'Pengecekan keabsahan dokumen oleh panitia PPDB sekolah.', status: 'upcoming' },
  { id: 4, title: 'Pengumuman Hasil', date: '15 Juni 2025', desc: 'Pengumuman siswa yang diterima.', status: 'upcoming' },
];
</script>

<template>
  <div class="max-w-3xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
    <div class="bg-white p-8 rounded-lg shadow-sm border">
        <h2 class="text-2xl font-bold text-gray-900 mb-8 border-b pb-4">Timeline & Jadwal PPDB</h2>
        
        <div class="flow-root">
        <ul role="list" class="-mb-8">
            <li v-for="(event, eventIdx) in timelineEvents" :key="event.id">
            <div class="relative pb-8">
                <span v-if="eventIdx !== timelineEvents.length - 1" class="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200" aria-hidden="true" />
                <div class="relative flex space-x-3">
                    <div>
                        <span :class="[
                            event.status === 'completed' ? 'bg-green-500' : 
                            event.status === 'active' ? 'bg-blue-500 ring-4 ring-blue-100' : 'bg-gray-300',
                            'h-8 w-8 rounded-full flex items-center justify-center ring-white'
                        ]">
                        <!-- Check icon for completed -->
                        <svg v-if="event.status === 'completed'" class="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                            <path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clip-rule="evenodd" />
                        </svg>
                        <!-- Current icon -->
                        <div v-else-if="event.status === 'active'" class="h-3 w-3 rounded-full bg-white"></div>
                        <!-- Upcoming icon -->
                         <div v-else class="h-2 w-2 rounded-full bg-white"></div>
                        </span>
                    </div>
                <div class="flex min-w-0 flex-1 justify-between space-x-4 pt-1.5">
                    <div>
                        <p class="text-sm font-semibold text-gray-900">{{ event.title }}</p>
                        <p class="mt-1 text-sm text-gray-500">{{ event.desc }}</p>
                    </div>
                    <div class="whitespace-nowrap text-right text-sm font-medium text-gray-500">
                    <time :datetime="event.date">{{ event.date }}</time>
                    </div>
                </div>
                </div>
            </div>
            </li>
        </ul>
        </div>
    </div>
  </div>
</template>
