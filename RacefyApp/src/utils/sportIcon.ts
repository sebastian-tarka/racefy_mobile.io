import { Ionicons } from '@expo/vector-icons';

/**
 * Returns an Ionicons outline icon name for a sport type.
 *
 * Pass the sport type itself: the match is on English words, so it has to read
 * the slug — `name` is translated by the API ("Trening siłowy" matched nothing).
 */
export function getSportIcon(
  sport?: string | { slug?: string; name?: string } | null,
): keyof typeof Ionicons.glyphMap {
  const name = (typeof sport === 'string' ? sport : sport?.slug || sport?.name || '').toLowerCase();

  if (name.includes('run') || name.includes('jog') || name.includes('walk')) return 'walk-outline';
  if (name.includes('cycling') || name.includes('bik')) return 'bicycle-outline';
  if (name.includes('swim')) return 'water-outline';
  if (
    name.includes('gym') ||
    name.includes('weight') ||
    name.includes('fitness') ||
    name.includes('strength')
  )
    return 'barbell-outline';
  if (name.includes('yoga') || name.includes('pilates')) return 'body-outline';
  if (name.includes('hik') || name.includes('trek')) return 'trail-sign-outline';

  return 'fitness-outline';
}
