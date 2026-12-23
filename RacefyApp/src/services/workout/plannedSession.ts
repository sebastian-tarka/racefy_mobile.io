import type { SportTypeWithIcon } from '../../hooks/useSportTypes';
import type { SuggestedActivity } from '../../types/api';
import type { GuidedWorkout, WorkoutGoal } from '../../types/workout';
import { newWorkoutId } from './compile';

interface PlannedSessionSetup {
  sport: SportTypeWithIcon;
  plan: GuidedWorkout | null;
}

/**
 * What the recording screen should be set to for a session of the training plan.
 * The plan only carries totals and free text, so this is a simple goal, never intervals.
 * Null when the sport cannot be told: a goal on the wrong sport is worse than none.
 */
export function plannedSessionSetup(
  session: SuggestedActivity | undefined,
  sportTypes: SportTypeWithIcon[],
): PlannedSessionSetup | null {
  if (!session) return null;
  const sport =
    sportTypes.find((s) => s.id === session.sport_type_id) ??
    sportTypes.find((s) => s.slug === session.sport_slug);
  if (!sport) return null;

  const meters = session.target_distance_meters;
  const minutes = session.target_duration_minutes;
  // Without GPS a distance goal would never progress.
  let goal: WorkoutGoal | null = null;
  if (meters && sport.gps_profile?.enabled !== false) goal = { type: 'distance', meters };
  else if (minutes) goal = { type: 'time', seconds: minutes * 60 };

  return {
    sport,
    plan: goal && {
      id: newWorkoutId('plan'),
      name: '',
      mode: 'goal',
      goal,
      source: 'training_plan',
      sportTypeId: sport.id,
    },
  };
}
