import type * as Types from '../../types/api';
import type { ApiBase } from './base';
import { withQuery } from './query';

type Constructable<T = object> = new (...args: any[]) => T;

export function MessagingMixin<TBase extends Constructable<ApiBase>>(Base: TBase) {
  return class MessagingMixin extends Base {
    // ============ MESSAGING ============

    async getConversations(page = 1): Promise<Types.PaginatedResponse<Types.Conversation>> {
      return this.request(withQuery('/conversations', { page }));
    }

    async startConversation(userId: number): Promise<Types.ApiResponse<Types.Conversation>> {
      return this.request('/conversations', {
        method: 'POST',
        body: JSON.stringify({ user_id: userId }),
      });
    }

    async getConversation(id: number): Promise<Types.Conversation> {
      const response = await this.request<Types.ApiResponse<Types.Conversation>>(
        `/conversations/${id}`,
      );
      return response.data;
    }

    async deleteConversation(id: number): Promise<void> {
      await this.request(`/conversations/${id}`, { method: 'DELETE' });
    }

    async getMessages(
      conversationId: number,
      page = 1,
    ): Promise<Types.PaginatedResponse<Types.Message>> {
      return this.request(withQuery(`/conversations/${conversationId}/messages`, { page }));
    }

    async sendMessage(
      conversationId: number,
      content: string,
    ): Promise<Types.ApiResponse<Types.Message>> {
      return this.request(`/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content, type: 'text' }),
      });
    }

    /**
     * Send a message with files (docs/features/messaging/chat-attachments.md): multipart
     * `attachments[]` (1–5, ≤ 10 MB, JPG/PNG/WebP/PDF/GPX checked by content) plus an
     * optional caption. 422 while `features.chat_attachments` is off. Built by
     * `buildMessageFormData`; reports upload progress for the pending bubble.
     */
    async sendMessageWithAttachments(
      conversationId: number,
      body: FormData,
      options: { onProgress?: (fraction: number) => void; signal?: AbortSignal } = {},
    ): Promise<Types.ApiResponse<Types.Message>> {
      return this.upload(`/conversations/${conversationId}/messages`, body, options);
    }

    async markConversationAsRead(conversationId: number): Promise<void> {
      await this.request(`/conversations/${conversationId}/read`, {
        method: 'POST',
      });
    }

    async getUnreadCount(): Promise<number> {
      const response = await this.request<{ unread_count: number }>('/conversations/unread-count');
      return response.unread_count;
    }

    /**
     * Rename a team chat. Captain-only on the backend (returns 403 otherwise).
     */
    async updateConversation(id: number, data: { name: string }): Promise<Types.Conversation> {
      const response = await this.request<Types.ApiResponse<Types.Conversation>>(
        `/conversations/${id}`,
        {
          method: 'PATCH',
          body: JSON.stringify(data),
        },
      );
      return response.data;
    }

    /**
     * List active participants of a conversation (excludes soft-removed users).
     * Used for the participants bottom sheet on team chats.
     */
    async getConversationParticipants(id: number): Promise<Types.ConversationParticipant[]> {
      const response = await this.request<Types.ApiResponse<Types.ConversationParticipant[]>>(
        `/conversations/${id}/participants`,
      );
      return response.data;
    }

    // ============ DEBUG LOGS ============

    /**
     * Send debug logs to server for analysis
     * Used during development to help diagnose issues
     */
    async sendDebugLogs(payload: Types.DebugLogsRequest): Promise<Types.DebugLogsResponse> {
      const response = await this.request<Types.DebugLogsResponse>('/debug/logs', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return response;
    }

    // ============ NOTIFICATIONS ============

    /**
     * Get paginated notifications
     */
    async getNotifications(
      page: number = 1,
      perPage: number = 20,
    ): Promise<Types.NotificationListResponse> {
      return await this.request<Types.NotificationListResponse>(
        withQuery('/notifications', { per_page: perPage, page }),
      );
    }

    /**
     * Get unread notification count
     */
    async getUnreadNotificationCount(): Promise<Types.UnreadCountResponse> {
      return await this.request<Types.UnreadCountResponse>('/notifications/unread-count');
    }

    /**
     * Mark a notification as read
     */
    async markNotificationAsRead(notificationId: string): Promise<Types.MarkAsReadResponse> {
      return await this.request<Types.MarkAsReadResponse>(`/notifications/${notificationId}/read`, {
        method: 'POST',
      });
    }

    /**
     * Mark all notifications as read
     */
    async markAllNotificationsAsRead(): Promise<Types.MarkAllAsReadResponse> {
      return await this.request<Types.MarkAllAsReadResponse>('/notifications/read-all', {
        method: 'POST',
      });
    }

    // ============ DEVICE REGISTRATION (Push Notifications) ============

    /**
     * Register device for push notifications
     * @param fcmToken - Push token (Expo or FCM)
     * @param deviceType - 'ios' or 'android'
     */
    async registerDevice(
      fcmToken: string,
      deviceType: Types.DeviceType,
    ): Promise<Types.DeviceRegistrationResponse> {
      return this.request<Types.DeviceRegistrationResponse>('/device/register', {
        method: 'POST',
        body: JSON.stringify({
          fcm_token: fcmToken,
          device_type: deviceType,
        }),
      });
    }

    /**
     * Unregister device from push notifications
     * Called on logout to remove the device token
     * @param fcmToken - this phone's token; without it the API forgets every device of the account
     */
    async unregisterDevice(fcmToken?: string | null): Promise<Types.DeviceUnregisterResponse> {
      return this.request<Types.DeviceUnregisterResponse>('/device/unregister', {
        method: 'POST',
        body: JSON.stringify(fcmToken ? { fcm_token: fcmToken } : {}),
      });
    }
  };
}
