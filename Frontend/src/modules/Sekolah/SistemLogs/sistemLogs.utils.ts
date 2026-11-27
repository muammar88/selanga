interface SistemLogActor {
  user_id?: number | null;
  actor_id?: number | null;
  actor_name?: string | null;
  actor_type?: string | null;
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
  const actorName = log.actor_name?.trim() || name;
  const actorRole = log.actor_type?.trim() || role;

  if (actorName) {
    return actorRole ? `${actorName} (${actorRole})` : actorName;
  }

  const actorId = log.actor_id ?? log.user_id;
  if (typeof actorId === 'number' && Number.isSafeInteger(actorId) && actorId > 0) {
    return `User ID: ${actorId}`;
  }

  return 'Sistem';
}
