import { formatToRupiah } from '@/libs/rupiahFormatter';
import { terbilangUang } from '@/libs/terbilangUang';
import { formatDate, formatDateTime } from '@/libs/dateFormatter';

declare module '@vue/runtime-core' {
  interface ComponentCustomProperties {
    $formatToRupiah: typeof formatToRupiah;
    $terbilangUang: typeof terbilangUang;
    $formatDate: typeof formatDate;
    $formatDateTime: typeof formatDateTime;
  }
}
