<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type StyleValue } from 'vue';
import {
  IconPhoto,
  IconX,
  IconAlertTriangle,
  IconLoader2,
  IconArrowBackUp,
  IconCheck,
} from '@tabler/icons-vue';
import { useSchoolDashboardTheme } from '@/composables/useSchoolDashboardTheme';
import { toCanvasPoint } from '@/utils/imageCropCoordinates';

// ─────────────────────────────────────────────────────────────────────────────
// Props & Emits
// ─────────────────────────────────────────────────────────────────────────────
const props = defineProps<{
  show: boolean;
  imageFile: File | null;
  /** Lock to a specific aspect ratio (e.g. 1 for square). When null/undefined the user can choose from presets. */
  aspectRatio?: number | null;
  /** Human-readable label used in the header */
  label?: string;
  /** Accepted MIME types, e.g. ['image/png', 'image/jpeg']. Default: all images. */
  accept?: string[];
  /** Max file size in bytes. Default: 5 MB. */
  maxSize?: number;
  themeStyle?: StyleValue;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'crop', blob: Blob, preview: string): void;
}>();

const injectedThemeStyle = useSchoolDashboardTheme();
const resolvedThemeStyle = computed<StyleValue | undefined>(
  () => props.themeStyle ?? injectedThemeStyle?.value,
);

// ─────────────────────────────────────────────────────────────────────────────
// Aspect Ratio Presets
// ─────────────────────────────────────────────────────────────────────────────
const RATIO_PRESETS = [
  { key: 'free', label: 'Bebas', ratio: null },
  { key: 'original', label: 'Gunakan gambar asli', ratio: null },
  { key: '2:1', label: '2:1', ratio: 2 },
  { key: '1:1', label: '1:1', ratio: 1 },
  { key: '4:3', label: '4:3', ratio: 4 / 3 },
  { key: '4:5', label: '4:5', ratio: 4 / 5 },
  { key: '3:4', label: '3:4', ratio: 3 / 4 },
  { key: '16:9', label: '16:9', ratio: 16 / 9 },
  { key: '9:16', label: '9:16', ratio: 9 / 16 },
  { key: '3:2', label: '3:2', ratio: 3 / 2 },
  { key: '2:3', label: '2:3', ratio: 2 / 3 },
];

/** Active ratio: either locked via prop, or user-selected from presets */
const activatedRatio = ref<number | null>(
  props.aspectRatio !== undefined ? props.aspectRatio : null,
);
const activePresetKey = ref<string>(
  props.aspectRatio != null
    ? (RATIO_PRESETS.find((p) => p.ratio === props.aspectRatio)?.key ?? 'free')
    : 'free',
);

// Whether ratio is fixed via prop (no preset selector shown)
const isRatioLocked = computed(() => props.aspectRatio !== undefined && props.aspectRatio !== null);

const selectPreset = (preset: (typeof RATIO_PRESETS)[0]) => {
  activePresetKey.value = preset.key;
  activatedRatio.value = preset.ratio;
  if (!loadedImage.value || !canvasRef.value) return;

  if (preset.key === 'original') {
    cropRect.value = {
      x: 0,
      y: 0,
      w: canvasRef.value.width,
      h: canvasRef.value.height,
    };
    draw();
    drawPreview();
    return;
  }

  applyDefaultCrop();
};

// ─────────────────────────────────────────────────────────────────────────────
// Validation
// ─────────────────────────────────────────────────────────────────────────────
const error = ref<string | null>(null);

const MAX_SIZE = computed(() => props.maxSize ?? 5 * 1024 * 1024); // 5 MB default
const ACCEPTED = computed(
  () => props.accept ?? ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg'],
);

const validateFile = (file: File): string | null => {
  if (!ACCEPTED.value.includes(file.type)) {
    const allowed = ACCEPTED.value.map((m) => m.split('/')[1].toUpperCase()).join(', ');
    return `Tipe file tidak didukung. Hanya ${allowed} yang diizinkan.`;
  }
  if (file.size > MAX_SIZE.value) {
    const mb = (MAX_SIZE.value / 1024 / 1024).toFixed(0);
    return `Ukuran file terlalu besar. Maksimal ${mb} MB.`;
  }
  return null;
};

// ─────────────────────────────────────────────────────────────────────────────
// Canvas & Crop State
// ─────────────────────────────────────────────────────────────────────────────
const canvasRef = ref<HTMLCanvasElement | null>(null);
const previewCanvasRef = ref<HTMLCanvasElement | null>(null);
const loadedImage = ref<HTMLImageElement | null>(null);
let loadRequestId = 0;

const displayWidth = ref(0);
const displayHeight = ref(0);

const cropRect = ref({ x: 0, y: 0, w: 0, h: 0 });
const isDragging = ref(false);
const dragStart = ref({ x: 0, y: 0 });
const dragMode = ref<'create' | 'move' | 'resize'>('create');
const resizeHandle = ref<string | null>(null);
const moveStart = ref({ x: 0, y: 0, rx: 0, ry: 0 });

const HANDLE_SIZE = 10;

// ─────────────────────────────────────────────────────────────────────────────
// Draw
// ─────────────────────────────────────────────────────────────────────────────
const draw = () => {
  const canvas = canvasRef.value;
  if (!canvas || !loadedImage.value) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(loadedImage.value, 0, 0, canvas.width, canvas.height);

  const { x, y, w, h } = cropRect.value;
  if (w > 0 && h > 0) {
    // Darken outside
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.clearRect(x, y, w, h);
    ctx.drawImage(
      loadedImage.value,
      (x / canvas.width) * loadedImage.value.naturalWidth,
      (y / canvas.height) * loadedImage.value.naturalHeight,
      (w / canvas.width) * loadedImage.value.naturalWidth,
      (h / canvas.height) * loadedImage.value.naturalHeight,
      x,
      y,
      w,
      h,
    );
    // Border
    ctx.strokeStyle = '#0f2155';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    // Rule of thirds
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    [1, 2].forEach((i) => {
      ctx.moveTo(x + (w * i) / 3, y);
      ctx.lineTo(x + (w * i) / 3, y + h);
      ctx.moveTo(x, y + (h * i) / 3);
      ctx.lineTo(x + w, y + (h * i) / 3);
    });
    ctx.stroke();
    // Handles
    getHandlePositions().forEach(({ hx, hy }) => {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f2155';
      ctx.lineWidth = 2;
      ctx.fillRect(hx - HANDLE_SIZE / 2, hy - HANDLE_SIZE / 2, HANDLE_SIZE, HANDLE_SIZE);
      ctx.strokeRect(hx - HANDLE_SIZE / 2, hy - HANDLE_SIZE / 2, HANDLE_SIZE, HANDLE_SIZE);
    });
  }
};

const drawPreview = () => {
  const preview = previewCanvasRef.value;
  if (!preview || !loadedImage.value) return;
  const ctx = preview.getContext('2d');
  if (!ctx) return;
  const { x, y, w, h } = cropRect.value;
  const canvas = canvasRef.value!;
  const rx = loadedImage.value.naturalWidth / canvas.width;
  const ry = loadedImage.value.naturalHeight / canvas.height;
  ctx.clearRect(0, 0, preview.width, preview.height);
  if (w > 0 && h > 0) {
    ctx.drawImage(
      loadedImage.value,
      x * rx,
      y * ry,
      w * rx,
      h * ry,
      0,
      0,
      preview.width,
      preview.height,
    );
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// Handles & Hit Detection
// ─────────────────────────────────────────────────────────────────────────────
const getHandlePositions = () => {
  const { x, y, w, h } = cropRect.value;
  return [
    { key: 'nw', hx: x, hy: y },
    { key: 'ne', hx: x + w, hy: y },
    { key: 'sw', hx: x, hy: y + h },
    { key: 'se', hx: x + w, hy: y + h },
    { key: 'n', hx: x + w / 2, hy: y },
    { key: 's', hx: x + w / 2, hy: y + h },
    { key: 'w', hx: x, hy: y + h / 2 },
    { key: 'e', hx: x + w, hy: y + h / 2 },
  ];
};
const getHitHandle = (mx: number, my: number) =>
  getHandlePositions().find(
    ({ hx, hy }) => Math.abs(mx - hx) < HANDLE_SIZE && Math.abs(my - hy) < HANDLE_SIZE,
  )?.key ?? null;
const isInsideCrop = (mx: number, my: number) => {
  const { x, y, w, h } = cropRect.value;
  return mx >= x && mx <= x + w && my >= y && my <= y + h;
};
// Clamp value between min and max
// Get position relative to canvas, clamped to canvas bounds
const getCanvasPos = (e: MouseEvent | TouchEvent) => {
  const canvas = canvasRef.value;
  if (!canvas) return null;
  const rect = canvas.getBoundingClientRect();
  const src =
    'touches' in e
      ? ((e as TouchEvent).touches[0] ?? (e as TouchEvent).changedTouches[0])
      : (e as MouseEvent);
  if (!src) return null;

  return toCanvasPoint(src, rect, {
    width: canvas.width,
    height: canvas.height,
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// Mouse / Touch Events
// ─────────────────────────────────────────────────────────────────────────────
const _onWindowMouseMove = (e: MouseEvent) => onMouseMove(e);
const _onWindowMouseUp = () => onMouseUp();

const attachWindowDragListeners = () => {
  (window as any).addEventListener('mousemove', _onWindowMouseMove);
  (window as any).addEventListener('mouseup', _onWindowMouseUp);
};
const detachWindowDragListeners = () => {
  (window as any).removeEventListener('mousemove', _onWindowMouseMove);
  (window as any).removeEventListener('mouseup', _onWindowMouseUp);
};

const onMouseDown = (e: MouseEvent | TouchEvent) => {
  e.preventDefault();
  const position = getCanvasPos(e);
  if (!position) return;
  const { x, y } = position;
  isDragging.value = true;
  attachWindowDragListeners();
  const handle = getHitHandle(x, y);
  if (handle) {
    dragMode.value = 'resize';
    resizeHandle.value = handle;
    dragStart.value = { x, y };
    return;
  }
  if (cropRect.value.w > 0 && isInsideCrop(x, y)) {
    dragMode.value = 'move';
    moveStart.value = { x, y, rx: cropRect.value.x, ry: cropRect.value.y };
    return;
  }
  dragMode.value = 'create';
  dragStart.value = { x, y };
  cropRect.value = { x, y, w: 0, h: 0 };
};

const onMouseMove = (e: MouseEvent | TouchEvent) => {
  if (!isDragging.value) return;
  const position = getCanvasPos(e);
  const canvas = canvasRef.value;
  if (!position || !canvas) return;
  const { x, y } = position;

  if (dragMode.value === 'create') {
    const w = x - dragStart.value.x;
    const h = activatedRatio.value ? w / activatedRatio.value : y - dragStart.value.y;
    cropRect.value = {
      x: w >= 0 ? dragStart.value.x : x,
      y: h >= 0 ? dragStart.value.y : dragStart.value.y + h,
      w: Math.abs(w),
      h: Math.abs(h),
    };
  } else if (dragMode.value === 'move') {
    const dx = x - moveStart.value.x;
    const dy = y - moveStart.value.y;
    cropRect.value.x = Math.max(
      0,
      Math.min(canvas.width - cropRect.value.w, moveStart.value.rx + dx),
    );
    cropRect.value.y = Math.max(
      0,
      Math.min(canvas.height - cropRect.value.h, moveStart.value.ry + dy),
    );
  } else {
    const hk = resizeHandle.value!;
    const r = { ...cropRect.value };
    if (hk.includes('e')) r.w = Math.max(20, x - r.x);
    if (hk.includes('s')) r.h = Math.max(20, y - r.y);
    if (hk.includes('w')) {
      r.w = Math.max(20, r.x + r.w - x);
      r.x = x;
    }
    if (hk.includes('n')) {
      r.h = Math.max(20, r.y + r.h - y);
      r.y = y;
    }
    if (activatedRatio.value) {
      if (hk.includes('e') || hk.includes('w')) r.h = r.w / activatedRatio.value;
      else r.w = r.h * activatedRatio.value;
    }
    cropRect.value = r;
  }
  draw();
  drawPreview();
};

const onMouseUp = () => {
  if (!isDragging.value) return;
  isDragging.value = false;
  detachWindowDragListeners();
  draw();
  drawPreview();
};

// ─────────────────────────────────────────────────────────────────────────────
// Load & Default Crop
// ─────────────────────────────────────────────────────────────────────────────
const applyDefaultCrop = () => {
  if (!canvasRef.value || !loadedImage.value) return;
  const cw = canvasRef.value.width;
  const ch = canvasRef.value.height;
  if (activePresetKey.value === 'original') {
    cropRect.value = { x: 0, y: 0, w: cw, h: ch };
    draw();
    drawPreview();
    return;
  }
  const ratio = activatedRatio.value;
  let w = cw * 0.75;
  let h = ratio ? w / ratio : ch * 0.75;
  if (h > ch * 0.9) {
    h = ch * 0.9;
    w = ratio ? h * ratio : cw * 0.75;
  }
  const cx = (cw - w) / 2;
  const cy = (ch - h) / 2;
  cropRect.value = { x: cx, y: cy, w, h };
  draw();
  drawPreview();
};

const loadImage = () => {
  if (!props.imageFile) return;
  const requestId = ++loadRequestId;
  error.value = null;
  const validationError = validateFile(props.imageFile);
  if (validationError) {
    error.value = validationError;
    return;
  }

  const win = window as any;
  const reader = new win.FileReader();
  reader.onload = (ev: any) => {
    if (requestId !== loadRequestId) return;
    const img = new win.Image();
    img.onload = async () => {
      if (requestId !== loadRequestId) return;
      const maxW = 680;
      const maxH = 380;
      const ratio = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight, 1);
      displayWidth.value = Math.floor(img.naturalWidth * ratio);
      displayHeight.value = Math.floor(img.naturalHeight * ratio);
      loadedImage.value = img;
      await nextTick();

      const canvas = canvasRef.value;
      if (!canvas || requestId !== loadRequestId || !props.show) return;
      canvas.width = displayWidth.value;
      canvas.height = displayHeight.value;
      applyDefaultCrop();
    };
    img.onerror = () => {
      if (requestId !== loadRequestId) return;
      error.value = 'Gambar tidak dapat dibaca. Gunakan JPEG, PNG, atau WebP yang valid.';
    };
    img.src = ev.target!.result as string;
  };
  reader.readAsDataURL(props.imageFile);
};

// ─────────────────────────────────────────────────────────────────────────────
// Export (crop result)
// ─────────────────────────────────────────────────────────────────────────────
const applyCrop = () => {
  if (!loadedImage.value || !canvasRef.value || error.value) return;
  const { x, y, w, h } = cropRect.value;
  if (w < 1 || h < 1) return;
  const canvas = canvasRef.value;
  const rx = loadedImage.value.naturalWidth / canvas.width;
  const ry = loadedImage.value.naturalHeight / canvas.height;
  const offscreen = document.createElement('canvas');
  offscreen.width = Math.round(w * rx);
  offscreen.height = Math.round(h * ry);
  offscreen
    .getContext('2d')!
    .drawImage(
      loadedImage.value,
      x * rx,
      y * ry,
      w * rx,
      h * ry,
      0,
      0,
      offscreen.width,
      offscreen.height,
    );
  const mimeType = props.label === 'icon' ? 'image/png' : 'image/jpeg';
  offscreen.toBlob(
    (blob) => {
      if (blob) emit('crop', blob, offscreen.toDataURL(mimeType));
    },
    mimeType,
    0.93,
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Watchers & Keyboard
// ─────────────────────────────────────────────────────────────────────────────
watch(
  () => props.show,
  (val) => {
    if (val) {
      loadRequestId += 1;
      error.value = null;
      loadedImage.value = null;
      // Reset ratio lock
      activatedRatio.value = props.aspectRatio ?? null;
      activePresetKey.value =
        props.aspectRatio != null
          ? (RATIO_PRESETS.find((p) => p.ratio === props.aspectRatio)?.key ?? 'free')
          : 'free';
      if (props.imageFile) loadImage();
    } else {
      loadRequestId += 1;
      loadedImage.value = null;
    }
  },
);

watch(
  () => props.imageFile,
  (val) => {
    if (val && props.show) loadImage();
  },
);

const onKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') emit('close');
};
onMounted(() => (window as any).addEventListener('keydown', onKeyDown));
onBeforeUnmount(() => (window as any).removeEventListener('keydown', onKeyDown));

// Computed helper
const acceptedMimeLabel = computed(() =>
  ACCEPTED.value.map((m) => m.split('/')[1].toUpperCase()).join(', '),
);
const maxSizeMb = computed(() => (MAX_SIZE.value / 1024 / 1024).toFixed(0));
const cropLabel = computed(() => {
  if (props.label === 'icon') return 'Icon / Favicon';
  if (props.label === 'sidebar_building_image') return 'Foto Bangunan Sekolah';
  return 'Logo Sekolah';
});
const canApplyCrop = computed(() => {
  const { w, h } = cropRect.value;
  return Boolean(loadedImage.value && !error.value && w >= 1 && h >= 1);
});
const previewCanvasSize = computed(() => {
  const ratio = activatedRatio.value;
  if (!ratio) return { width: 136, height: 136 };

  const width = 136;
  return {
    width,
    height: Math.max(1, Math.round(width / ratio)),
  };
});
const previewFrameStyle = computed<StyleValue>(() => {
  const { width, height } = previewCanvasSize.value;
  return {
    width: `${width + 4}px`,
    height: `${height + 4}px`,
  };
});
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition ease-out duration-300 transform"
      enter-from-class="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
      enter-to-class="opacity-100 translate-y-0 sm:scale-100"
      leave-active-class="transition ease-in duration-200 transform"
      leave-from-class="opacity-100 translate-y-0 sm:scale-100"
      leave-to-class="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
    >
      <div
        v-if="show"
        class="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-0"
        :class="{ 'school-dashboard-theme-scope': resolvedThemeStyle }"
        :style="resolvedThemeStyle"
      >
        <!-- Backdrop -->
        <div
          class="fixed inset-0 bg-gray-600 bg-opacity-50 backdrop-blur-sm transition-opacity"
          @click="emit('close')"
        />

        <!-- Modal -->
        <div
          class="relative bg-white rounded-xl shadow-2xl w-full max-w-4xl flex flex-col overflow-hidden max-h-[96vh]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="image-crop-title"
        >
          <!-- Header (matches Form.vue) -->
          <div
            class="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50"
          >
            <div class="flex items-center gap-3">
              <IconPhoto class="school-modal-brand-icon w-6 h-6" />
              <div>
                <h3 id="image-crop-title" class="text-xl font-bold text-gray-800">
                  Crop &amp; Sesuaikan Gambar
                </h3>
                <p class="text-xs text-gray-400 font-medium mt-0.5">
                  {{ cropLabel }}
                  <span v-if="isRatioLocked"> · Rasio terkunci {{ activePresetKey }}</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Tutup editor crop"
              class="text-gray-400 hover:text-gray-600 transition-colors"
              @click="emit('close')"
            >
              <IconX class="w-6 h-6" />
            </button>
          </div>

          <!-- Body -->
          <div class="relative z-10 overflow-y-auto custom-scrollbar flex-1 max-h-[75vh]">
            <!-- Error Banner -->
            <div
              v-if="error"
              class="mx-6 mt-5 flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm font-medium"
            >
              <IconAlertTriangle class="mt-0.5 flex-shrink-0 w-5 h-5" />
              <span>{{ error }}</span>
            </div>

            <!-- When no error: Ratio Presets + Canvas + Preview -->
            <div v-if="!error && loadedImage" class="p-5 space-y-4">
              <!-- Ratio Preset Selector (only shown when ratio is NOT locked) -->
              <div v-if="!isRatioLocked" class="space-y-2">
                <p class="text-xs font-bold text-gray-500 uppercase tracking-widest">Rasio Crop</p>
                <div class="flex flex-wrap gap-2">
                  <button
                    v-for="preset in RATIO_PRESETS"
                    :key="preset.key"
                    type="button"
                    :aria-pressed="activePresetKey === preset.key"
                    @click="selectPreset(preset)"
                    :class="[
                      'crop-preset px-3 py-1.5 rounded-lg text-xs font-bold border transition-all',
                      activePresetKey === preset.key ? 'active shadow-sm' : 'inactive',
                    ]"
                  >
                    {{ preset.label }}
                  </button>
                </div>
              </div>

              <!-- Canvas + Preview side-by-side -->
              <div class="flex flex-col md:flex-row gap-4">
                <!-- Canvas -->
                <div
                  class="flex-1 bg-gray-950 rounded-lg flex items-center justify-center overflow-hidden p-3 min-h-[260px]"
                >
                  <canvas
                    ref="canvasRef"
                    class="rounded cursor-crosshair select-none max-w-full max-h-[360px]"
                    aria-label="Area crop gambar. Gunakan mouse atau sentuhan untuk menyesuaikan."
                    :style="{ width: displayWidth + 'px', height: displayHeight + 'px' }"
                    @mousedown="onMouseDown"
                    @mousemove="onMouseMove"
                    @touchstart.passive="onMouseDown"
                    @touchmove.passive="onMouseMove"
                    @touchend="onMouseUp"
                  />
                </div>

                <!-- Preview Panel -->
                <div class="w-full md:w-48 flex flex-col items-center gap-4 flex-shrink-0">
                  <div class="w-full">
                    <p
                      class="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2 text-center"
                    >
                      Preview
                    </p>
                    <div
                      class="mx-auto border-2 border-dashed border-gray-200 rounded-xl overflow-hidden bg-gray-50 flex items-center justify-center"
                      :style="previewFrameStyle"
                    >
                      <canvas
                        ref="previewCanvasRef"
                        :width="previewCanvasSize.width"
                        :height="previewCanvasSize.height"
                        class="rounded-lg"
                      />
                    </div>
                    <p class="text-[10px] text-gray-400 mt-1.5 text-center">Hasil setelah crop</p>
                  </div>

                  <!-- Info Box -->
                  <div
                    class="w-full bg-blue-50 border border-blue-100 rounded-xl p-3 text-[11px] text-blue-700 space-y-1 leading-relaxed"
                  >
                    <p class="font-bold text-blue-800 mb-1">Tips Crop:</p>
                    <p>• Drag di canvas → area baru</p>
                    <p>• Seret kotak → pindahkan</p>
                    <p>• Seret sudut → ubah ukuran</p>
                  </div>

                  <!-- File Info -->
                  <div
                    class="w-full bg-gray-50 border border-gray-100 rounded-xl p-3 text-[11px] text-gray-500 space-y-1"
                  >
                    <p class="font-bold text-gray-600">Info File:</p>
                    <p>Format: {{ acceptedMimeLabel }}</p>
                    <p>Maks. ukuran: {{ maxSizeMb }} MB</p>
                  </div>
                </div>
              </div>
            </div>

            <!-- Empty / loading state -->
            <div v-if="!error && !loadedImage" class="flex items-center justify-center py-20">
              <div class="flex flex-col items-center gap-3 text-gray-400">
                <IconLoader2 class="school-modal-brand-icon w-8 h-8 animate-spin" />
                <p class="text-sm font-medium">Memuat gambar...</p>
              </div>
            </div>
          </div>

          <!-- Footer (matches Form.vue) -->
          <div
            class="relative z-0 px-6 py-4 border-t border-gray-100 bg-gray-50 flex items-center justify-between gap-3"
          >
            <button
              v-if="loadedImage && !error"
              type="button"
              @click="applyDefaultCrop"
              class="flex items-center gap-2 px-4 py-2 text-sm font-bold text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 transition-all"
            >
              <IconArrowBackUp class="w-4 h-4" />
              Reset Crop
            </button>
            <div v-else />

            <div class="flex items-center gap-3">
              <button
                type="button"
                @click="emit('close')"
                class="px-5 py-2 text-sm font-bold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-200 transition-all"
              >
                BATAL
              </button>
              <button
                v-if="loadedImage && !error"
                type="button"
                @click="applyCrop"
                :disabled="!canApplyCrop"
                class="school-modal-primary-button relative px-6 py-2 text-sm font-bold rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-70 transition-all min-w-[140px] flex items-center justify-center gap-2"
              >
                <IconCheck class="w-4 h-4" />
                CROP &amp; GUNAKAN
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #d1d5db;
  border-radius: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #9ca3af;
}
canvas {
  image-rendering: -webkit-optimize-contrast;
}

.school-modal-brand-icon {
  color: var(--school-secondary);
}

.crop-preset.active {
  background: var(--school-secondary);
  border-color: var(--school-secondary);
  color: var(--school-on-secondary);
}

.crop-preset.inactive:hover {
  border-color: var(--school-secondary);
  color: var(--school-secondary-ink);
}

.school-modal-primary-button {
  background: var(--school-secondary);
  color: var(--school-on-secondary);
}

.school-modal-primary-button:hover:not(:disabled) {
  background: var(--school-secondary-hover);
}

.school-modal-primary-button:focus-visible {
  --tw-ring-color: var(--school-secondary-border);
}
</style>
