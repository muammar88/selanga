<template>
  <footer class="bg-[#050d1f] text-white/70">
    <div class="h-1" style="background:linear-gradient(90deg,#1a7abf,#3aaee0,#f07b1a,#f5a94a)" />

    <div class="max-w-[1200px] mx-auto px-5 md:px-8 pt-12 pb-10">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10">

        <!-- Brand -->
        <div class="sm:col-span-2 lg:col-span-1">
          <div class="flex items-center gap-3 mb-4">
            <div class="w-11 h-11 min-w-[44px] rounded-full flex items-center justify-center font-bold text-[17px] shrink-0"
                 style="background:linear-gradient(135deg,#3aaee0,#1a7abf);color:white">S</div>
            <div>
              <div class="font-bold text-white text-[14px] leading-tight">SMAN 1 Selanga</div>
              <div class="text-[10px] text-white/45">Unggul · Berkarakter · Berprestasi</div>
            </div>
          </div>
          <p class="text-[13px] leading-relaxed text-white/50 mb-5">
            Sekolah Menengah Atas Negeri 1 Selanga — lembaga pendidikan unggulan di Kabupaten Aceh Barat.
          </p>
          <ul class="space-y-2.5 text-[12.5px] text-white/50 list-none p-0 m-0">
            <li class="flex items-start gap-2"><span class="shrink-0 mt-0.5"><IconMapPin class="w-4 h-4" /></span><span>Jl. Pendidikan No. 1, Selanga, Aceh Barat 23611</span></li>
            <li class="flex items-center gap-2"><span class="shrink-0"><IconPhone class="w-4 h-4" /></span><span>(0651) 123-4567</span></li>
            <li class="flex items-center gap-2"><span class="shrink-0"><IconMail class="w-4 h-4" /></span><span>ppdb@selanga.sch.id</span></li>
            <li class="flex items-center gap-2"><span class="shrink-0"><IconClock class="w-4 h-4" /></span><span>Senin–Jumat, 08.00–15.00 WIB</span></li>
          </ul>
        </div>

        <!-- PPDB Links -->
        <div>
          <h5 class="text-white font-bold text-[13.5px] mb-4 pb-2.5 border-b border-white/10">PPDB 2025/2026</h5>
          <ul class="space-y-2.5 list-none p-0 m-0">
            <li v-for="link in ppdbLinks" :key="link.label">
              <a :href="link.href"
                 class="text-white/55 no-underline text-[13px] transition-colors flex items-center gap-1.5 hover:text-sma-aksen-muda">
                <span class="w-[5px] h-[5px] rounded-full shrink-0" style="background:rgba(58,174,224,0.4)" />
                {{ link.label }}
              </a>
            </li>
          </ul>
        </div>

        <!-- Info Sekolah -->
        <div>
          <h5 class="text-white font-bold text-[13.5px] mb-4 pb-2.5 border-b border-white/10">Informasi Sekolah</h5>
          <ul class="space-y-2.5 list-none p-0 m-0">
            <li v-for="link in sekolahLinks" :key="link.label">
              <a :href="link.href"
                 class="text-white/55 no-underline text-[13px] transition-colors flex items-center gap-1.5 hover:text-sma-aksen-muda">
                <span class="w-[5px] h-[5px] rounded-full shrink-0" style="background:rgba(58,174,224,0.4)" />
                {{ link.label }}
              </a>
            </li>
          </ul>

          <!-- Hotline PPDB -->
          <div class="mt-6 rounded-xl p-4"
               style="background:rgba(26,122,191,0.18);border:1px solid rgba(58,174,224,0.2)">
            <div class="text-[11px] text-white/50 mb-1">Hotline PPDB</div>
            <div class="flex items-center gap-2 text-white font-bold text-sm mb-3">
              <IconPhone class="w-5 h-5" /> (0651) 123-4567
            </div>
            <a href="https://wa.me/6281234567890"
               class="flex items-center justify-center gap-2 text-[12px] font-bold py-2 px-3 rounded-lg no-underline transition-all hover:opacity-90"
               style="background:#25d366;color:white">
              <IconBrandWhatsapp class="w-5 h-5" /> Chat WhatsApp
            </a>
          </div>
        </div>

      </div>
    </div>

    <!-- Bottom bar -->
    <div class="border-t border-white/[0.07] px-5 md:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11.5px] text-white/30 flex-wrap">
      <span>© 2025 SMAN 1 Selanga — Hak Cipta Dilindungi</span>
      <div class="flex items-center gap-3 flex-wrap justify-center">
        <a href="#" class="text-white/35 no-underline hover:text-white/65 transition-colors">Kebijakan Privasi</a>
        <span class="w-px h-3 bg-white/15 inline-block" />
        <a href="#" class="text-white/35 no-underline hover:text-white/65 transition-colors">Sitemap</a>
      </div>
    </div>
  </footer>
</template>

<script setup>
import { IconMapPin, IconPhone, IconMail, IconClock, IconBrandWhatsapp } from '@tabler/icons-vue'

const ppdbLinks = [
  { label: 'Jalur Pendaftaran', href: '#jalur'   },
  { label: 'Jadwal PPDB',       href: '#jadwal'  },
  { label: 'Persyaratan',       href: '#syarat'  },
  { label: 'Daftar Online',     href: '#daftar'  },
  { label: 'FAQ',               href: '#faq'     },
]
const sekolahLinks = [
  { label: 'Beranda',       href: '/'         },
  { label: 'Profil Sekolah',href: '#'         },
  { label: 'Berita',        href: '#'         },
  { label: 'Galeri',        href: '#'         },
  { label: 'Login Admin',   href: '/admin'    },
]
</script>
