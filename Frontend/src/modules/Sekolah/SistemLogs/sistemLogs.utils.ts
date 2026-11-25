interface SistemLogActor {
  user_id?: number | null;
  meta?: unknown;
}

function readActor(meta: unknown): { name?: string; role?: string } {
  if (!meta || typeof meta !== 'object' || Array.isArray(meta)) {
    return {};
  }

  const actor = (meta as Record<string, unknown>).actor;
  if (!actor || typeof actor !== 'object' || Array.isArray(actor)) {
    return {};
  }

  const actorRecord = actor as Record<string, unknown>;
  return {
    name:
      typeof actorRecord.name === 'string' && actorRecord.name.trim()
        ? actorRecord.name.trim()
        : undefined,
    role:
      typeof actorRecord.role === 'string' && actorRecord.role.trim()
        ? actorRecord.role.trim()
        : undefined,
  };
}

export function getSistemLogActorLabel(log: SistemLogActor): string {
  const { name, role } = readActor(log.meta);

  if (name) {
    return role ? `${name} (${role})` : name;
  }

  if (typeof log.user_id === 'number' && Number.isSafeInteger(log.user_id) && log.user_id > 0) {
    return `User ID: ${log.user_id}`;
  }

  return 'Sistem';
}
