<script setup lang="ts">
defineProps<{
  eyebrow?: string;
  title: string;
  description?: string;
  section: string;
}>();
</script>

<template>
  <section class="default-page-hero">
    <div class="default-shell">
      <nav class="default-breadcrumb" aria-label="Breadcrumb">
        <router-link to="/">Beranda</router-link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{{ section }}</span>
      </nav>
      <p v-if="eyebrow" class="default-kicker">{{ eyebrow }}</p>
      <h1>{{ title }}</h1>
      <p v-if="description" class="default-page-hero__description">{{ description }}</p>
      <div v-if="$slots.actions" class="default-page-hero__actions">
        <slot name="actions" />
      </div>
    </div>
  </section>
</template>
