<template>
  <tr class="border-t border-gray-200 bg-gray-50">
    <td :colspan="totalColumns" class="px-6 py-4">
      <div class="flex flex-col sm:flex-row items-center justify-between gap-4">
        <span class="text-sm text-gray-700">
          Total Entries: <span class="font-semibold text-gray-900">{{ totalRow }}</span>
        </span>
        <nav class="flex mt-0">
          <ul class="inline-flex items-center -space-x-px text-sm">
            <!-- Tombol Previous -->
            <li>
              <button
                @click="$emit('prev-page')"
                :disabled="currentPage <= 1"
                class="px-3 py-2 ml-0 leading-tight text-gray-500 bg-white border border-gray-300 rounded-l-lg hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Previous
              </button>
            </li>

            <!-- Nomor Halaman -->
            <li v-for="page in pages" :key="page">
              <button
                @click="$emit('page-now', page)"
                class="px-3 py-2 leading-tight border transition-colors"
                :class="currentPage === page
                ? 'text-white bg-seulanga-navy border-seulanga-navy hover:bg-[#0c1a44]'
                  : 'text-gray-500 bg-white border-gray-300 hover:bg-gray-100 hover:text-gray-700'"
              >
                {{ page }}
              </button>
            </li>

            <!-- Tombol Next -->
            <li>
              <button
                @click="$emit('next-page')"
                :disabled="currentPage >= totalPages"
                class="px-3 py-2 leading-tight text-gray-500 bg-white border border-gray-300 rounded-r-lg hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Next
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </td>
  </tr>
</template>

<script setup>
defineProps({
  currentPage: Number,
  totalPages: Number,
  pages: Array,
  totalColumns: Number,
  totalRow: { type: Number, default: 0 },
})

defineEmits(['prev-page', 'next-page', 'page-now'])
</script>
