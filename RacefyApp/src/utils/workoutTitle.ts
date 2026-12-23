/**
 * "Day 2 · Pull". Imported and generated plans often already start the name with
 * the day label, which would otherwise read "Day 2 · Day 2 · Pull".
 */
export function workoutTitle(dayLabel: string, name: string): string {
  const startsWithLabel =
    name === dayLabel || new RegExp(`^${escape(dayLabel)}(?![\\p{L}\\p{N}])`, 'iu').test(name);
  return startsWithLabel ? name : `${dayLabel} · ${name}`;
}

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
