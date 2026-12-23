import type { RaceEdition } from '../../types/api';

/** The edition asked for; otherwise the next one, otherwise the most recent. */
export function pickEdition(
  editions: RaceEdition[],
  editionId?: number,
  now = Date.now(),
): RaceEdition | undefined {
  const time = (e: RaceEdition) => (e.starts_at ? new Date(e.starts_at).getTime() : 0);
  const sorted = [...editions].sort((a, b) => time(a) - time(b));
  return (
    sorted.find((e) => e.id === editionId) ?? sorted.find((e) => time(e) >= now) ?? sorted.at(-1)
  );
}
