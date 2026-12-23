import type * as Types from '../../types/api';
import type { ApiBase } from './base';

type Constructable<T = object> = new (...args: any[]) => T;

export function RacesMixin<TBase extends Constructable<ApiBase>>(Base: TBase) {
  return class RacesMixin extends Base {
    // ============ RACE CALENDAR ============

    async getRace(slug: string): Promise<Types.Race> {
      const response = await this.request<Types.ApiResponse<Types.Race>>(
        `/races/${encodeURIComponent(slug)}`,
      );
      return response.data;
    }

    async setRaceInterest(editionId: number, status: 'interested'): Promise<void> {
      await this.request(`/races/editions/${editionId}/interest`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
    }

    async removeRaceInterest(editionId: number): Promise<void> {
      await this.request(`/races/editions/${editionId}/interest`, { method: 'DELETE' });
    }
  };
}
