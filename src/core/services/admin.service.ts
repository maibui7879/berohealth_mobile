import { api } from '../api';
import type { FoodCatalogItem } from './nutrition.service';

export interface AdminFoodInput {
  food_name_vi: string;
  food_name_en?: string;
  code?: string;
  display_name_vi?: string;
  kcal_100g: number;
  protein_100g: number;
  carbs_100g: number;
  fat_100g: number;
  source?: string;
  image_url?: string;
  image_credit?: string;
}

export type AdminFoodPatch = Partial<AdminFoodInput>;

export interface AdminNotification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  data: Record<string, unknown> | null;
  is_read: boolean;
  created_at: string;
}

export interface AdminNotificationQuery {
  limit?: number;
  offset?: number;
  unread?: boolean;
}

const notificationQuery = ({ limit = 20, offset = 0, unread }: AdminNotificationQuery = {}) => {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  if (unread !== undefined) params.set('unread', String(unread));
  return `/admin/notifications?${params.toString()}`;
};

export const adminService = {
  createFood: (dto: AdminFoodInput) => api.post<FoodCatalogItem>('/admin/foods', dto),
  updateFood: (id: string, dto: AdminFoodPatch) =>
    api.patch<FoodCatalogItem>(`/admin/foods/${encodeURIComponent(id)}`, dto),
  listFoods: (query?: { search?: string; offset?: number; limit?: number }) => {
    const params = new URLSearchParams();
    if (query?.search) params.set('search', query.search);
    if (query?.offset !== undefined) params.set('offset', String(query.offset));
    if (query?.limit !== undefined) params.set('limit', String(query.limit));
    return api.get<{ items: FoodCatalogItem[]; total: number }>(`/admin/foods?${params.toString()}`);
  },
  listNotifications: (query?: AdminNotificationQuery) =>
    api.get<AdminNotification[]>(notificationQuery(query)),
  unreadNotificationCount: () =>
    api.get<{ unread: number }>('/admin/notifications/unread-count'),
  markNotificationRead: (id: string) =>
    api.patch<AdminNotification | null>(`/admin/notifications/${encodeURIComponent(id)}/read`),
  markAllNotificationsRead: () =>
    api.post<{ unread: number }>('/admin/notifications/read-all'),
};

