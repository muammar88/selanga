<script setup lang="ts">
import InputCurrency from '@/components/Form/InputCurrency.vue';
import InputText from '@/components/Form/InputText.vue';
import SelectField from '@/components/Form/SelectField.vue';
import SelectFieldCustom from '@/components/Form/SelectFieldCustom.vue';
import Modal from '@/components/Modal/Form.vue';
import { useNotification } from '@/composables/useNotification';
import { belumBayarSppService } from '@/service/sekolah/belum_bayar_spp';
import { siswaService } from '@/service/sekolah/siswa';
import { computed, ref, watch } from 'vue';

const { displayNotification } = useNotification();

const props = defineProps<{
  show: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'success'): void;
}>();

const isProcessingPayment = ref(false);
const isLoadingTagihan = ref(false);

const selectedSiswaId = ref<number | ''>('');
const siswaOptions = ref<any[]>([]);
const tagihanList = ref<any[]>([]);
const selectedTagihanIds = ref<number[]>([]);
const errors = ref<Record<string, string>>({});

const paymentForm = ref({
  amount_paid: 0,
  payer_name: '',
  payment_method: 'cash',
  note: '',
});

const paymentMethods = [
  { id: 'cash', name: 'Tunai (Cash)' },
  { id: 'transfer', name: 'Transfer Bank' },
];

const fetchSiswaOptions = async () => {
  try {
    const res = await siswaService.getOptions();
    siswaOptions.value = res.data;
  } catch (error) {
    console.error('Failed to fetch siswa options', error);
  }
};

watch(
  () => props.show,
  (newVal) => {
    if (newVal) {
      selectedSiswaId.value = '';
      tagihanList.value = [];
      selectedTagihanIds.value = [];
      paymentForm.value.amount_paid = 0;
      paymentForm.value.payer_name = '';
      paymentForm.value.payment_method = 'cash';
      paymentForm.value.note = '';
      errors.value = {};
      if (siswaOptions.value.length === 0) {
        fetchSiswaOptions();
      }
    }
  },
);

watch(selectedSiswaId, async (newVal) => {
  if (!newVal) {
    tagihanList.value = [];
    selectedTagihanIds.value = [];
    return;
  }

  const siswa = siswaOptions.value.find((s) => s.id === newVal);
  if (siswa) {
    paymentForm.value.payer_name = siswa.name;
  }

  isLoadingTagihan.value = true;
  try {
    const response = await belumBayarSppService.getAll('', null, 100, Number(newVal));
    tagihanList.value = response.data.list;
    selectedTagihanIds.value = [];
  } catch (error) {
    displayNotification('Gagal memuat tagihan siswa', 'error');
  } finally {
    isLoadingTagihan.value = false;
  }
});

const toggleSelection = (id: number) => {
  const index = selectedTagihanIds.value.indexOf(id);
  if (index === -1) {
    selectedTagihanIds.value.push(id);
  } else {
    selectedTagihanIds.value.splice(index, 1);
  }
};

const selectAll = (checked: boolean) => {
  if (checked) {
    selectedTagihanIds.value = tagihanList.value.map((t) => t.id);
  } else {
    selectedTagihanIds.value = [];
  }
};

const isAllSelected = computed(() => {
  return (
    tagihanList.value.length > 0 && selectedTagihanIds.value.length === tagihanList.value.length
  );
});

const totalBilled = computed(() => {
  return tagihanList.value
    .filter((t) => selectedTagihanIds.value.includes(t.id))
    .reduce((sum, t) => sum + (t.amount_billed || 0), 0);
});

const changeAmount = computed(() => {
  return paymentForm.value.amount_paid - totalBilled.value;
});

const formatRupiah = (angka: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(angka || 0);
};

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (!selectedSiswaId.value) {
    errors.value.siswa = 'Siswa harus dipilih.';
    isValid = false;
  }

  if (selectedTagihanIds.value.length === 0) {
    errors.value.tagihan = 'Pilih minimal satu tagihan untuk dibayar.';
    isValid = false;
  }

  if (!paymentForm.value.payer_name || paymentForm.value.payer_name.trim() === '') {
    errors.value.payer_name = 'Nama pembayar wajib diisi.';
    isValid = false;
  }

  if (paymentForm.value.amount_paid < totalBilled.value) {
    errors.value.amount_paid = `Nominal tidak boleh kurang dari Rp ${totalBilled.value.toLocaleString('id-ID')} (Full Payment).`;
    isValid = false;
  }

  if (!paymentForm.value.payment_method) {
    errors.value.payment_method = 'Metode bayar wajib dipilih.';
    isValid = false;
  }

  // Tampilkan notif khusus untuk error tagihan jika tidak terpilih
  if (!isValid && errors.value.tagihan) {
    displayNotification(errors.value.tagihan, 'error');
  } else if (!isValid) {
    displayNotification('Mohon lengkapi form dengan benar.', 'warning');
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  isProcessingPayment.value = true;
  try {
    await belumBayarSppService.processPayment({
      siswa_id: Number(selectedSiswaId.value),
      spp_siswa_ids: selectedTagihanIds.value,
      amount_paid: paymentForm.value.amount_paid,
      payer_name: paymentForm.value.payer_name,
      payment_method: paymentForm.value.payment_method,
      note: paymentForm.value.note,
    });

    displayNotification('Pembayaran berhasil diproses!', 'success');
    emit('success');
    emit('close');
  } catch (error: any) {
    const msg = error.response?.data?.message;
    const errorText = Array.isArray(msg) ? msg[0] : msg || 'Gagal memproses pembayaran';
    displayNotification(errorText, 'error');
  } finally {
    isProcessingPayment.value = false;
  }
};
</script>

<template>
  <Modal
    :show="show"
    title="Buat Transaksi Pembayaran SPP"
    size="max-w-2xl"
    submit-label="Proses Transaksi"
    cancel-label="Batal"
    :loading="isProcessingPayment"
    @close="emit('close')"
    @cancel="emit('close')"
    @submit="handleSubmit"
  >
    <div class="space-y-6">
      <!-- Section 1: Cari Siswa -->
      <div>
        <SelectFieldCustom
          id="siswa"
          label="Pilih Siswa"
          v-model="selectedSiswaId"
          :options="siswaOptions"
          placeholder="Ketik atau cari nama siswa..."
          :error="errors.siswa"
          :required="true"
        />
      </div>

      <!-- Section 2: Daftar Tagihan -->
      <div v-if="selectedSiswaId" class="border border-gray-200 rounded-xl overflow-hidden">
        <div
          class="bg-gray-50 px-4 py-3 border-b border-gray-200 flex justify-between items-center"
        >
          <span class="font-bold text-gray-700 text-sm">Daftar Tagihan Belum Lunas</span>
          <div class="flex items-center gap-2" v-if="tagihanList.length > 0">
            <input
              type="checkbox"
              id="select-all"
              :checked="isAllSelected"
              @change="selectAll(($event.target as HTMLInputElement).checked)"
              class="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500 cursor-pointer"
            />
            <label for="select-all" class="text-xs font-medium text-gray-600 cursor-pointer"
              >Pilih Semua</label
            >
          </div>
        </div>

        <div class="max-h-48 overflow-y-auto">
          <div v-if="isLoadingTagihan" class="p-8 flex justify-center items-center">
            <div
              class="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"
            ></div>
          </div>

          <div v-else-if="tagihanList.length === 0" class="p-8 text-center text-sm text-gray-500">
            Siswa ini tidak memiliki tunggakan SPP.
          </div>

          <div v-else class="divide-y divide-gray-100">
            <label
              v-for="tagihan in tagihanList"
              :key="tagihan.id"
              class="flex items-center gap-4 px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors"
            >
              <input
                type="checkbox"
                :checked="selectedTagihanIds.includes(tagihan.id)"
                @change="toggleSelection(tagihan.id)"
                class="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500 cursor-pointer"
              />
              <div class="flex-1 flex flex-col">
                <span class="text-sm font-bold text-gray-800">
                  Tagihan Bulan {{ tagihan.billing_month }} {{ tagihan.billing_year }}
                </span>
              </div>
              <span class="text-sm font-bold text-rose-600">{{
                formatRupiah(tagihan.amount_billed)
              }}</span>
            </label>
          </div>
        </div>
      </div>

      <!-- Section 3: Summary & Form Uang -->
      <div v-if="selectedTagihanIds.length > 0" class="space-y-4">
        <div
          class="bg-indigo-50 border border-indigo-100 rounded-lg p-4 flex justify-between items-center"
        >
          <div class="flex flex-col">
            <span class="text-xs text-indigo-500 font-bold uppercase tracking-wider">
              Total Tagihan ({{ selectedTagihanIds.length }} Bulan)
            </span>
            <span class="text-2xl font-black text-indigo-900">{{ formatRupiah(totalBilled) }}</span>
          </div>
          <div class="text-xs text-rose-500 font-medium text-right max-w-[200px]">
            * Pembayaran harus lunas (Full Payment).
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <InputText
              id="payer_name"
              label="Nama Pembayar / Penyetor"
              v-model="paymentForm.payer_name"
              placeholder="Contoh: Bapak Budi"
              :error="errors.payer_name"
              :required="true"
            />
          </div>

          <div>
            <InputCurrency
              id="amount_paid"
              label="Nominal Uang Fisik (Rp)"
              v-model="paymentForm.amount_paid"
              :error="errors.amount_paid"
              :required="true"
            />
            <div v-if="changeAmount > 0" class="mt-2 text-sm text-green-600 font-bold">
              Kembalian: {{ formatRupiah(changeAmount) }}
            </div>
          </div>

          <div>
            <SelectField
              id="payment_method"
              label="Metode Bayar"
              v-model="paymentForm.payment_method"
              :options="paymentMethods"
              :error="errors.payment_method"
              :required="true"
            />
          </div>

          <div>
            <InputText
              id="note"
              label="Catatan Tambahan"
              v-model="paymentForm.note"
              placeholder="Opsional"
              :error="errors.note"
            />
          </div>
        </div>
      </div>
    </div>
  </Modal>
</template>
