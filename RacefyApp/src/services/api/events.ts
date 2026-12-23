import type * as Types from '../../types/api';
import type { ApiBase } from './base';
import { withQuery } from './query';

type Constructable<T = object> = new (...args: any[]) => T;

export function EventsMixin<TBase extends Constructable<ApiBase>>(Base: TBase) {
  return class EventsMixin extends Base {
    // ============ EVENTS ============

    async getEventStats(): Promise<Types.EventStats> {
      const response = await this.request<Types.ApiResponse<Types.EventStats>>('/events/stats');
      return response.data;
    }

    async getEventOverview(): Promise<Types.EventOverview> {
      const response =
        await this.request<Types.ApiResponse<Types.EventOverview>>('/events/overview');
      return response.data;
    }

    async getEvents(params?: {
      user_id?: number;
      status?: 'upcoming' | 'ongoing' | 'completed';
      sport_type_id?: number;
      page?: number;
      per_page?: number;
    }): Promise<Types.PaginatedResponse<Types.Event>> {
      return this.request(
        withQuery('/events', {
          user_id: params?.user_id,
          status: params?.status,
          sport_type_id: params?.sport_type_id,
          page: params?.page,
          per_page: params?.per_page,
        }),
      );
    }

    async getEvent(id: number): Promise<Types.Event> {
      const response = await this.request<Types.ApiResponse<Types.Event>>(`/events/${id}`);
      return response.data;
    }

    async getEventInvitation(id: number): Promise<Types.EventInvitation> {
      const response = await this.request<Types.ApiResponse<Types.EventInvitation>>(
        `/event-invitations/${id}`,
      );
      return response.data;
    }

    /** A direct invitation signs up; one needing approval becomes a join request. */
    async acceptEventInvitation(id: number): Promise<Types.EventInvitation> {
      const response = await this.request<Types.ApiResponse<Types.EventInvitation>>(
        `/event-invitations/${id}/accept`,
        { method: 'POST' },
      );
      return response.data;
    }

    async declineEventInvitation(id: number): Promise<void> {
      await this.request(`/event-invitations/${id}/decline`, { method: 'POST' });
    }

    async getEventRankingModes(): Promise<Types.RankingModeOption[]> {
      const response =
        await this.request<Types.ApiResponse<Types.RankingModeOption[]>>('/events/ranking-modes');

      return response.data;
    }

    async createEvent(data: Types.CreateEventRequest): Promise<Types.Event> {
      const response = await this.request<Types.ApiResponse<Types.Event>>('/events', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return response.data;
    }

    async updateEvent(id: number, data: Types.UpdateEventRequest): Promise<Types.Event> {
      const response = await this.request<Types.ApiResponse<Types.Event>>(`/events/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      return response.data;
    }

    async deleteEvent(id: number): Promise<void> {
      await this.request(`/events/${id}`, { method: 'DELETE' });
    }

    // ============ AI EVENT COVERS ============

    async getEventAiCovers(eventId: number): Promise<Types.EventAiCovers> {
      const response = await this.request<Types.ApiResponse<Types.EventAiCovers>>(
        `/events/${eventId}/cover/ai`,
      );
      return response.data;
    }

    /** 202 with a pending generation; 409 while another one runs; 403 when out of quota. */
    async generateEventAiCover(
      eventId: number,
      hint?: string,
    ): Promise<{ generation: Types.EventCoverGeneration; quota: Types.EventCoverQuota }> {
      const response = await this.request<{
        data: Types.EventCoverGeneration;
        quota: Types.EventCoverQuota;
      }>(`/events/${eventId}/cover/ai`, {
        method: 'POST',
        body: JSON.stringify(hint ? { hint } : {}),
      });
      return { generation: response.data, quota: response.quota };
    }

    async getEventAiCoverGeneration(
      eventId: number,
      generationId: number,
    ): Promise<Types.EventCoverGeneration> {
      const response = await this.request<Types.ApiResponse<Types.EventCoverGeneration>>(
        `/events/${eventId}/cover/ai/${generationId}`,
      );
      return response.data;
    }

    /** Previews the user generated for their other events; `apply` takes them too. */
    async getEventAiCoverLibrary(eventId: number): Promise<Types.EventCoverLibraryPreview[]> {
      const response = await this.request<Types.ApiResponse<Types.EventCoverLibraryPreview[]>>(
        `/events/${eventId}/cover/ai/library`,
      );
      return response.data;
    }

    /** Makes the preview the event cover right away — not on form save. */
    async applyEventAiCover(
      eventId: number,
      previewId: number,
    ): Promise<Types.ApplyEventCoverResponse> {
      return this.request<Types.ApplyEventCoverResponse>(
        `/events/${eventId}/cover/ai/previews/${previewId}/apply`,
        { method: 'POST' },
      );
    }

    // ============ EVENT SERIES ============
    // Owner-only. The rule and template can't be edited yet — PUT /events/{id}
    // changes a single edition.

    /** The waiting edition still runs; no further ones are generated until resumed. */
    async pauseEventSeries(seriesId: number): Promise<Types.EventSeriesSummary> {
      const response = await this.request<Types.ApiResponse<Types.EventSeriesSummary>>(
        `/event-series/${seriesId}/pause`,
        { method: 'POST' },
      );
      return response.data;
    }

    /** Generates the next edition right away if none is waiting. */
    async resumeEventSeries(seriesId: number): Promise<Types.EventSeriesSummary> {
      const response = await this.request<Types.ApiResponse<Types.EventSeriesSummary>>(
        `/event-series/${seriesId}/resume`,
        { method: 'POST' },
      );
      return response.data;
    }

    /** Ends the series and cancels the waiting upcoming edition; past ones stay. */
    async endEventSeries(seriesId: number): Promise<void> {
      await this.request(`/event-series/${seriesId}`, { method: 'DELETE' });
    }

    // ============ EVENT POINTS BUDGET ============

    /**
     * Preview the points budget for given event parameters (no event yet).
     * Used during event creation/edit to live-validate point_rewards against pool.
     */
    async previewPointsBudget(
      payload: Types.EventPointsBudgetPreviewRequest,
    ): Promise<Types.EventPointsBudget> {
      const response = await this.request<Types.ApiResponse<Types.EventPointsBudget>>(
        '/events/points-budget/preview',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
      );
      return response.data;
    }

    /**
     * Get the persisted points budget for an existing event.
     */
    async getEventPointsBudget(eventId: number): Promise<Types.EventPointsBudget> {
      const response = await this.request<Types.ApiResponse<Types.EventPointsBudget>>(
        `/events/${eventId}/points-budget`,
      );
      return response.data;
    }

    async registerForEvent(eventId: number): Promise<Types.EventRegistration> {
      const response = await this.request<Types.ApiResponse<Types.EventRegistration>>(
        `/events/${eventId}/register`,
        { method: 'POST' },
      );
      return response.data;
    }

    async cancelEventRegistration(eventId: number): Promise<void> {
      await this.request(`/events/${eventId}/register`, { method: 'DELETE' });
    }

    async getEventParticipants(eventId: number): Promise<Types.EventRegistration[]> {
      const response = await this.request<Types.ApiResponse<Types.EventRegistration[]>>(
        `/events/${eventId}/participants`,
      );
      return response.data;
    }

    async getEventActivities(eventId: number): Promise<Types.Activity[]> {
      const response = await this.request<Types.ApiResponse<Types.Activity[]>>(
        `/events/${eventId}/activities`,
      );
      return response.data;
    }

    // ============ EVENT STANDINGS / RESULTS ============

    /**
     * Get live standings for an ongoing event (public).
     * Returns individual (+ team when a team event) standings.
     */
    async getEventStandings(eventId: number): Promise<Types.EventStandingsResponse> {
      return this.request<Types.EventStandingsResponse>(`/events/${eventId}/standings`);
    }

    /**
     * Get finalized results for a completed event (public).
     */
    async getEventResults(eventId: number): Promise<Types.EventResultsResponse> {
      return this.request<Types.EventResultsResponse>(`/events/${eventId}/results`);
    }

    /**
     * The signed-in participant's finished result as a share image (+ public link when
     * the event and the profile are public). 422 `result_not_shareable` otherwise.
     */
    async createEventResultShare(
      eventId: number,
      body: Types.EventResultShareRequest,
    ): Promise<Types.EventResultShare> {
      const response = await this.request<Types.ApiResponse<Types.EventResultShare>>(
        `/events/${eventId}/result-share`,
        { method: 'POST', body: JSON.stringify(body) },
      );
      return response.data;
    }

    /**
     * Calculate and finalize event results (organizer only).
     */
    async finalizeEventResults(eventId: number): Promise<Types.EventResultsResponse> {
      return this.request<Types.EventResultsResponse>(`/events/${eventId}/finalize-results`, {
        method: 'POST',
      });
    }

    // ============ EVENT WATCH ============

    /**
     * Watch an event (get reminders). Not allowed once registered.
     */
    async watchEvent(eventId: number): Promise<Types.EventWatchResponse> {
      return this.request<Types.EventWatchResponse>(`/events/${eventId}/watch`, {
        method: 'POST',
      });
    }

    /**
     * Stop watching an event.
     */
    async unwatchEvent(eventId: number): Promise<Types.EventWatchResponse> {
      return this.request<Types.EventWatchResponse>(`/events/${eventId}/watch`, {
        method: 'DELETE',
      });
    }

    /**
     * Get watch status for an event (authenticated).
     */
    async getEventWatchStatus(eventId: number): Promise<Types.EventWatchStatus> {
      return this.request<Types.EventWatchStatus>(`/events/${eventId}/watch-status`);
    }

    /**
     * Get events the current user is watching.
     */
    async getMyWatchedEvents(): Promise<Types.Event[]> {
      const response = await this.request<Types.ApiResponse<Types.Event[]>>('/my-watched-events');
      return response.data;
    }

    async getMyEvents(): Promise<Types.Event[]> {
      const response = await this.request<Types.ApiResponse<Types.Event[]>>('/my-events');
      return response.data;
    }

    async getMyRegistrations(): Promise<Types.EventRegistration[]> {
      const response =
        await this.request<Types.ApiResponse<Types.EventRegistration[]>>('/my-registrations');
      return response.data;
    }

    async getMyOngoingEvents(): Promise<Types.Event[]> {
      const response = await this.request<Types.ApiResponse<Types.Event[]>>(
        '/my-registrations/ongoing-events',
      );
      return response.data;
    }

    async uploadEventCoverImage(eventId: number, imageUri: string): Promise<Types.Event> {
      const formData = new FormData();

      // Get file extension from URI
      const uriParts = imageUri.split('.');
      const fileExtension = uriParts[uriParts.length - 1];
      const mimeType = fileExtension === 'png' ? 'image/png' : 'image/jpeg';

      formData.append('cover_image', {
        uri: imageUri,
        type: mimeType,
        name: `cover.${fileExtension}`,
      } as any);

      const result = await this.request<Types.ApiResponse<Types.Event>>(
        `/events/${eventId}/cover-image`,
        { method: 'POST', body: formData },
      );
      return result.data;
    }

    async deleteEventCoverImage(eventId: number): Promise<void> {
      await this.request(`/events/${eventId}/cover-image`, { method: 'DELETE' });
    }

    // ============ EVENT COMMENTS ============

    async getEventComments(eventId: number): Promise<Types.Comment[]> {
      const response = await this.request<Types.ApiResponse<Types.Comment[]>>(
        `/events/${eventId}/comments`,
      );
      return response.data;
    }

    async createEventComment(
      eventId: number,
      data: Types.CreateCommentRequest,
    ): Promise<Types.Comment> {
      // Use FormData if photo is included
      if (data.photo) {
        const formData = new FormData();
        formData.append('content', data.content);
        if (data.parent_id) {
          formData.append('parent_id', String(data.parent_id));
        }

        const filename = data.photo.uri.split('/').pop() || 'photo.jpg';
        const match = /\.(\w+)$/.exec(filename);
        const ext = match ? match[1].toLowerCase() : 'jpg';
        const mimeType = ext === 'png' ? 'image/png' : ext === 'gif' ? 'image/gif' : 'image/jpeg';

        formData.append('photo', {
          uri: data.photo.uri,
          name: filename,
          type: mimeType,
        } as any);

        const result = await this.request<Types.ApiResponse<Types.Comment>>(
          `/events/${eventId}/comments`,
          { method: 'POST', body: formData },
        );
        return result.data;
      }

      const response = await this.request<Types.ApiResponse<Types.Comment>>(
        `/events/${eventId}/comments`,
        {
          method: 'POST',
          body: JSON.stringify(data),
        },
      );
      return response.data;
    }

    /**
     * Get event leaderboard (public, no auth required)
     */
    async getEventLeaderboard(
      eventId: number,
      limit = 50,
    ): Promise<Types.EventLeaderboardResponse> {
      return this.request<Types.EventLeaderboardResponse>(
        withQuery(`/leaderboard/event/${eventId}`, { limit: String(limit) }),
      );
    }

    /**
     * Get shareable link for an event
     * Events use slugs for public URLs
     */
    async getEventShareLink(id: number): Promise<Types.ShareLinkResponse> {
      const response = await this.request<Types.ApiResponse<Types.ShareLinkResponse>>(
        `/events/${id}/share-link`,
      );
      return response.data;
    }

    // ============ EVENT COMMENTARY ============

    /**
     * Get commentary stream for an event (public)
     * @param eventId - Event ID
     * @param params - Query parameters (per_page, page, language)
     */
    async getEventCommentary(
      eventId: number,
      params?: {
        per_page?: number;
        page?: number;
        language?: Types.CommentaryLanguage;
      },
    ): Promise<Types.CommentaryListResponse> {
      return this.request<Types.CommentaryListResponse>(
        withQuery(`/events/${eventId}/commentary`, {
          per_page: params?.per_page,
          page: params?.page,
          language: params?.language,
        }),
      );
    }

    /**
     * Get single commentary item (public)
     * @param eventId - Event ID
     * @param commentaryId - Commentary ID
     */
    async getCommentary(eventId: number, commentaryId: number): Promise<Types.EventCommentary> {
      const response = await this.request<Types.ApiResponse<Types.EventCommentary>>(
        `/events/${eventId}/commentary/${commentaryId}`,
      );
      return response.data;
    }

    /**
     * Get available commentary styles (public)
     */
    async getCommentaryStyles(): Promise<Types.CommentaryStylesResponse> {
      return this.request<Types.CommentaryStylesResponse>('/commentary/styles');
    }

    /**
     * Get available commentary languages (public)
     */
    async getCommentaryLanguages(): Promise<Types.CommentaryLanguagesResponse> {
      return this.request<Types.CommentaryLanguagesResponse>('/commentary/languages');
    }

    /**
     * Get commentary settings for an event (organizer only)
     * @param eventId - Event ID
     */
    async getCommentarySettings(eventId: number): Promise<Types.CommentarySettings> {
      return this.request<Types.CommentarySettings>(`/events/${eventId}/commentary/settings`);
    }

    /**
     * Update commentary settings for an event (organizer only)
     * @param eventId - Event ID
     * @param settings - Updated settings
     */
    async updateCommentarySettings(
      eventId: number,
      settings: Types.UpdateCommentarySettingsRequest,
    ): Promise<Types.CommentarySettings> {
      return this.request<Types.CommentarySettings>(`/events/${eventId}/commentary/settings`, {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
    }

    /**
     * Manually trigger commentary generation (organizer only)
     * @param eventId - Event ID
     * @param type - Commentary type to generate
     */
    async generateCommentary(
      eventId: number,
      type: Types.CommentaryType,
    ): Promise<Types.GenerateCommentaryResponse> {
      return this.request<Types.GenerateCommentaryResponse>(
        `/events/${eventId}/commentary/generate`,
        {
          method: 'POST',
          body: JSON.stringify({ type }),
        },
      );
    }

    /**
     * Delete a commentary item (organizer only)
     * @param eventId - Event ID
     * @param commentaryId - Commentary ID
     */
    async deleteCommentary(eventId: number, commentaryId: number): Promise<void> {
      await this.request(`/events/${eventId}/commentary/${commentaryId}`, {
        method: 'DELETE',
      });
    }

    /**
     * Boost a commentary (authenticated)
     * @param eventId - Event ID
     * @param commentaryId - Commentary ID
     */
    async boostCommentary(
      eventId: number,
      commentaryId: number,
    ): Promise<Types.BoostCommentaryResponse> {
      return this.request<Types.BoostCommentaryResponse>(
        `/events/${eventId}/commentary/${commentaryId}/boost`,
        {
          method: 'POST',
        },
      );
    }

    /**
     * Remove boost from a commentary (authenticated)
     * @param eventId - Event ID
     * @param commentaryId - Commentary ID
     */
    async unboostCommentary(
      eventId: number,
      commentaryId: number,
    ): Promise<Types.BoostCommentaryResponse> {
      return this.request<Types.BoostCommentaryResponse>(
        `/events/${eventId}/commentary/${commentaryId}/boost`,
        {
          method: 'DELETE',
        },
      );
    }

    /**
     * List users who boosted a commentary (paginated)
     */
    async getCommentaryBoosters(
      eventId: number,
      commentaryId: number,
      page = 1,
    ): Promise<Types.PaginatedResponse<Types.UserInteractor>> {
      return this.request<Types.PaginatedResponse<Types.UserInteractor>>(
        withQuery(`/events/${eventId}/commentary/${commentaryId}/boosts`, { page }),
      );
    }
  };
}
