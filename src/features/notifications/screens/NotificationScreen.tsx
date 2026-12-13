import { BookOpen, CircleCheck, Info } from 'lucide-react-native';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { colors } from '../../../components';
import type { AppNotification } from '../../../core/services/notification.service';
import { NotificationRow } from '../components';

type NotificationsState = {
  items: AppNotification[]; unreadCount: number; loading: boolean; refreshing: boolean; loadingMore: boolean; hasMore: boolean; error: string | null;
  reload: () => void; loadMore: () => void; markRead: (id: string) => void; markAllRead: () => void;
};

export function NotificationScreen({ state }: { state: NotificationsState }) {
  const { items, unreadCount, loading, refreshing, loadingMore, hasMore, error, reload, loadMore, markRead, markAllRead } = state;
  if (loading && items.length === 0) return <View className="flex-1 items-center justify-center gap-3"><ActivityIndicator color={colors.primary} /><Text className="text-sm text-[#718096]">Đang tải thông báo…</Text></View>;
  return <View className="flex-1">
    <View className="flex-row items-center justify-between border-b border-[#E3E7E3] bg-white px-5 py-3"><Text className="text-sm text-[#667085]">{unreadCount > 0 ? `${unreadCount} thông báo chưa đọc` : 'Bạn đã xem hết thông báo'}</Text>{unreadCount > 0 ? <Pressable accessibilityRole="button" onPress={markAllRead} className="flex-row items-center gap-1.5 rounded-lg px-1 py-2 active:bg-[#EEF6F0]"><CircleCheck size={16} color={colors.primary} /><Text className="text-sm font-bold text-[#226B4D]">Đã đọc tất cả</Text></Pressable> : null}</View>
    {error ? <View className="mx-5 mt-4 flex-row items-center justify-between rounded-xl border border-[#F0D4C9] bg-[#FFF7F4] px-4 py-3"><Text className="mr-3 flex-1 text-sm text-[#9A3412]">{error}</Text><Pressable accessibilityRole="button" onPress={reload} className="rounded-lg p-1"><Info size={18} color="#9A3412" /></Pressable></View> : null}
    <FlatList data={items} keyExtractor={item => item.id} renderItem={({ item }) => <NotificationRow item={item} onPress={() => markRead(item.id)} />} contentContainerStyle={items.length === 0 ? { flexGrow: 1 } : undefined} onEndReached={() => { if (hasMore) loadMore(); }} onEndReachedThreshold={0.35} refreshing={refreshing} onRefresh={reload} ListEmptyComponent={<View className="flex-1 items-center justify-center px-10"><View className="mb-4 h-16 w-16 items-center justify-center rounded-3xl bg-[#EEF6F0]"><BookOpen size={30} color={colors.primary} strokeWidth={1.8} /></View><Text className="text-center text-lg font-bold text-[#24312B]">Chưa có thông báo</Text><Text className="mt-2 text-center text-sm leading-5 text-[#667085]">Những cập nhật về mục tiêu, nhắc lịch và hoạt động của bạn sẽ xuất hiện ở đây.</Text></View>} ListFooterComponent={loadingMore ? <View className="py-4"><ActivityIndicator color={colors.primary} /></View> : undefined} />
  </View>;
}
