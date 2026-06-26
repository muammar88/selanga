import { Injectable } from '@nestjs/common';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

/**
 * Cache in-memory sederhana dengan TTL (Time To Live).
 * Data disimpan di memori server dan otomatis expired.
 */
@Injectable()
export class MemoryCacheService {
  private cache = new Map<string, CacheEntry<any>>();

  /**
   * Simpan data ke cache
   * @param key - Kunci unik untuk data
   * @param value - Data yang ingin disimpan
   * @param ttlMs - Berapa lama data tersimpan dalam milidetik (default: 5 menit)
   */
  set<T>(key: string, value: T, ttlMs: number = 5 * 60 * 1000): void {
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  /**
   * Ambil data dari cache
   * @returns Data jika masih valid, atau undefined jika sudah expired/tidak ada
   */
  get<T>(key: string): T | undefined {
    const entry = this.cache.get(key);
    if (!entry) return undefined;

    // Cek apakah data sudah kedaluwarsa
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key); // Bersihkan data lama
      return undefined;
    }

    return entry.value as T;
  }

  /**
   * Hapus data dari cache (misalnya saat sekolah update config)
   */
  delete(key: string): void {
    this.cache.delete(key);
  }
}
