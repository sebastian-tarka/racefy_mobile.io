import { useEffect, useRef } from 'react';
import type { SportTypeWithIcon } from '../../../hooks/useSportTypes';
import { api } from '../../../services/api';
import { logger } from '../../../services/logger';
import { plannedSessionSetup } from '../../../services/workout/plannedSession';
import type { GuidedWorkout } from '../../../types/workout';
import { getErrorMessage } from '../../../utils/errors';

interface Params {
  /** From the "today's plan" card on Home; undefined on every other way in. */
  session: { weekId: number; sessionOrder: number } | undefined;
  isIdle: boolean;
  sportTypes: SportTypeWithIcon[];
  sportsLoading: boolean;
  /** A pinned event owns the discipline, so the plan stays out of its way. */
  hasEvent: boolean;
  setSport: (sport: SportTypeWithIcon) => void;
  applyPlan: (plan: GuidedWorkout) => void;
  /** Clears the route param, so the same session can be started again later. */
  onDone: () => void;
}

/** Presets the sport and goal of a planned training session before the start. */
export function usePlannedSession(params: Params) {
  const { session, isIdle, sportTypes, sportsLoading } = params;
  // Read through a ref: the setters change identity on most renders, and a
  // re-run would cancel the request that is already out.
  const latest = useRef(params);
  latest.current = params;
  const key = session ? `${session.weekId}:${session.sessionOrder}` : null;
  const handled = useRef<string | null>(null);
  const ready = isIdle && !sportsLoading && sportTypes.length > 0;

  useEffect(() => {
    if (!key) {
      handled.current = null;
      return;
    }
    if (!ready || handled.current === key) return;
    handled.current = key;
    const { weekId, sessionOrder } = latest.current.session!;

    api
      .getWeek(weekId)
      .then((week) => {
        const { hasEvent, isIdle: stillIdle, sportTypes: sports } = latest.current;
        if (hasEvent || !stillIdle) return;
        const setup = plannedSessionSetup(
          week.suggested_activities?.find((a) => a.session_order === sessionOrder),
          sports,
        );
        if (!setup) {
          logger.warn('activity', 'Planned session not applied', { weekId, sessionOrder });
          return;
        }
        latest.current.setSport(setup.sport);
        if (setup.plan) latest.current.applyPlan(setup.plan);
      })
      .catch((error) => {
        logger.warn('activity', 'Planned session could not be loaded', {
          weekId,
          error: getErrorMessage(error),
        });
      })
      .finally(() => latest.current.onDone());
  }, [key, ready]);
}
