import { api } from '../api';

export type NotificationType =
  | 'SUBMISSION_APPROVED'
  | 'SUBMISSION_REJECTED'
  | 'REPORT_ACTIONED'
  | 'GOAL_COMPLETED'
  | 'REMINDER'
  | 'DAILY_PLAN_SUMMARY'
  | 'SYSTEM';

export interface NotificationData {
  route?: string;
  [key: string]: unknown;
}

export interface AppNotification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  data: NotificationData | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationListParams {
  limit?: number;
  offset?: number;
  unread?: boolean;
  signal?: AbortSignal;
}

export interface UnreadNotificationCount {
  unread: number;
}

const buildListPath = ({ limit = 20, offset = 0, unread }: NotificationListParams) => {
  const params = new URLSearchParams({
    limit: String(Math.min(Math.max(limit, 1), 50)),
    offset: String(Math.max(offset, 0)),
  });
  if (unread !== undefined) params.set('unread', String(unread));
  return `/notifications?${params.toString()}`;
};

export const notificationService = {
  list: (params: NotificationListParams = {}) =>
    api.get<AppNotification[]>(buildListPath(params), true, params.signal),

  unreadCount: (signal?: AbortSignal) =>
    api.get<UnreadNotificationCount>('/notifications/unread-count', true, signal),

  markRead: (id: string, signal?: AbortSignal) =>
    api.patch<AppNotification | null>(`/notifications/${encodeURIComponent(id)}/read`, undefined, true, signal),

  markAllRead: (signal?: AbortSignal) =>
    api.post<UnreadNotificationCount>('/notifications/read-all', undefined, true, signal),
};
