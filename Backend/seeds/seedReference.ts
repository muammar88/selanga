export function indexUniqueReferences<T, K>(
  records: T[],
  getKey: (record: T) => K | null | undefined,
  seedName: string,
  referenceName: string,
): Map<K, T> {
  const references = new Map<K, T>();

  for (const record of records) {
    const key = getKey(record);
    if (key === null || key === undefined) continue;

    if (references.has(key)) {
      throw new Error(
        `${seedName}: ${referenceName} "${String(key)}" ambigu; ditemukan lebih dari satu record.`,
      );
    }

    references.set(key, record);
  }

  return references;
}

export function requireReference<T, K>(
  references: Map<K, T>,
  key: K,
  seedName: string,
  referenceName: string,
  prerequisiteSeed: string,
): T {
  const reference = references.get(key);

  if (!reference) {
    throw new Error(
      `${seedName}: ${referenceName} "${String(key)}" tidak ditemukan. Jalankan ${prerequisiteSeed} terlebih dahulu.`,
    );
  }

  return reference;
}
