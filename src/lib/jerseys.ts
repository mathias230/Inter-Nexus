export interface TakenJersey {
  jersey_number: number;
  owner_id: string;
  owner_gamertag: string;
}

export async function fetchTakenJerseys(): Promise<TakenJersey[]> {
  try {
    const res = await fetch('/api/jerseys', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.taken) ? data.taken : [];
  } catch {
    return [];
  }
}

export function findJerseyConflict(
  taken: TakenJersey[],
  jerseyNumber: number | null | undefined,
  currentPlayerId?: string | null
): TakenJersey | null {
  if (!jerseyNumber || Number.isNaN(jerseyNumber)) return null;
  return (
    taken.find(
      (item) =>
        item.jersey_number === jerseyNumber && item.owner_id !== currentPlayerId
    ) ?? null
  );
}

export function findNextFreeJersey(
  taken: TakenJersey[],
  preferred = 10
): number {
  const used = new Set(taken.map((t) => t.jersey_number));
  if (!used.has(preferred)) return preferred;
  for (let n = 1; n <= 99; n++) {
    if (!used.has(n)) return n;
  }
  return preferred;
}

export function translateJerseyDbError(message: string): string {
  const lower = message.toLowerCase();
  if (
    lower.includes('profiles_unique_active_jersey_idx') ||
    lower.includes('duplicate key') ||
    lower.includes('23505')
  ) {
    return 'Ese número de dorsal ya está ocupado por otro jugador. Elige otro número.';
  }
  return message;
}
