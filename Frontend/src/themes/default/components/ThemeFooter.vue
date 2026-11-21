<script setup lang="ts">
import { computed } from 'vue';
import type { DefaultThemeSekolah } from '../themeData';
import { contactHrefPhone, getContactData } from '../themeData';

const props = defineProps<{
  sekolah?: DefaultThemeSekolah | null;
  ppdbActive?: boolean;
}>();

const contact = computed(() => getContactData(props.sekolah));
const socialLinks = computed(() =>
  (props.sekolah?.sosmed ?? []).filter((item) => Boolean(item.url)),
);
const copyright = computed(
  () =>
    `© ${new Date().getFullYear()} ${props.sekolah?.name || 'Sekolah'}. Seluruh hak cipta dilindungi.`,
);
</script>

<template>
  <footer class="default-footer">
    <div class="default-shell default-footer__grid">
      <section class="default-footer__identity" aria-labelledby="default-footer-school">
        <p class="default-kicker">Majalah Sekolah</p>
        <h2 id="default-footer-school">{{ sekolah?.name || 'Sekolah' }}</h2>
        <p>
          {{
            sekolah?.tagline ||
            sekolah?.description ||
            'Catatan kegiatan, gagasan, dan karya warga sekolah.'
          }}
        </p>
        <div v-if="socialLinks.length" class="default-socials" aria-label="Media sosial sekolah">
          <a
            v-for="item in socialLinks"
            :key="item.name"
            :href="item.url || undefined"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ item.name }}
          </a>
        </div>
      </section>

      <nav class="default-footer__nav" aria-labelledby="default-footer-nav">
        <h3 id="default-footer-nav">Halaman</h3>
        <router-link to="/profil-sekolah">Profil sekolah</router-link>
        <router-link to="/visi-misi-tujuan">Visi & misi</router-link>
        <router-link to="/struktur-organisasi">Struktur organisasi</router-link>
        <router-link to="/berita">Berita</router-link>
        <router-link to="/pengumuman">Pengumuman</router-link>
        <router-link to="/agenda">Agenda</router-link>
        <router-link to="/gallery">Galeri</router-link>
        <router-link to="/prestasi">Prestasi</router-link>
      </nav>

      <nav class="default-footer__nav" aria-labelledby="default-footer-service">
        <h3 id="default-footer-service">Layanan</h3>
        <router-link to="/ekstrakurikuler">Ekstrakurikuler</router-link>
        <router-link to="/kontak">Kontak</router-link>
        <router-link v-if="ppdbActive" to="/ppdb">PPDB</router-link>
        <router-link to="/login">Portal sekolah</router-link>
        <router-link to="/login-pegawai">Portal pegawai</router-link>
      </nav>

      <section class="default-footer__contact" aria-labelledby="default-footer-contact">
        <h3 id="default-footer-contact">Kontak</h3>
        <address v-if="contact.address">{{ contact.address }}</address>
        <a v-if="contact.phone" :href="contactHrefPhone(contact.phone)">{{ contact.phone }}</a>
        <a v-if="contact.email" :href="`mailto:${contact.email}`">{{ contact.email }}</a>
        <p v-if="contact.hours">{{ contact.hours }}</p>
        <p v-if="!contact.address && !contact.phone && !contact.email && !contact.hours">
          Informasi kontak belum diisi oleh sekolah.
        </p>
      </section>
    </div>

    <div class="default-shell default-footer__bottom">
      <span>{{ copyright }}</span>
      <router-link to="/">Kembali ke beranda</router-link>
    </div>
  </footer>
</template>
