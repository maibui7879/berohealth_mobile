import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '../../../core/api';
import {
  notificationService,
  type AppNotification,
} from '../../../core/services/notification.service';

const PAGE_SIZE = 20;

function getErrorMessage(error: unknown) {
  if (error instanceof ApiError || error instanceof Error) return error.message;
  return 'Không thể tải thông báo. Vui lòng thử lại.';
}

export function useNotifications() {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async (refresh = false) => {
    const id = ++requestId.current;
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [notifications, unread] = await Promise.all([
        notificationService.list({ limit: PAGE_SIZE, offset: 0 }),
        notificationService.unreadCount(),
      ]);
      if (id !== requestId.current) return;
      setItems(notifications);
      setUnreadCount(unread.unread);
      setHasMore(notifications.length === PAGE_SIZE);
    } catch (reason) {
      if (id === requestId.current) setError(getErrorMessage(reason));
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (loading || refreshing || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const next = await notificationService.list({ limit: PAGE_SIZE, offset: items.length });
      setItems(current => [...current, ...next.filter(item => !current.some(existing => existing.id === item.id))]);
      setHasMore(next.length === PAGE_SIZE);
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setLoadingMore(false);
    }
  }, [hasMore, items.length, loading, loadingMore, refreshing]);

  const markRead = useCallback(async (id: string) => {
    const current = items.find(item => item.id === id);
    if (!current || current.is_read) return;
    setItems(list => list.map(item => item.id === id ? { ...item, is_read: true } : item));
    setUnreadCount(count => Math.max(0, count - 1));
    try {
      await notificationService.markRead(id);
    } catch (reason) {
      setItems(list => list.map(item => item.id === id ? { ...item, is_read: false } : item));
      setUnreadCount(count => count + 1);
      setError(getErrorMessage(reason));
    }
  }, [items]);

  const markAllRead = useCallback(async () => {
    const previous = items;
    setItems(list => list.map(item => ({ ...item, is_read: true })));
    setUnreadCount(0);
    try {
      await notificationService.markAllRead();
    } catch (reason) {
      setItems(previous);
      setUnreadCount(previous.filter(item => !item.is_read).length);
      setError(getErrorMessage(reason));
    }
  }, [items]);

  useEffect(() => {
    void load();
  }, [load]);

  return {
    items,
    unreadCount,
    loading,
    refreshing,
    loadingMore,
    hasMore,
    error,
    reload: () => load(true),
    loadMore,
    markRead,
    markAllRead,
  };
}
