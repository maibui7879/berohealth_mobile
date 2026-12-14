import { CircleCheck, Info, type LucideIcon } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import type { AppNotification } from '../../../core/services/notification.service';

const notificationMeta: Record<AppNotification['type'], { Icon: LucideIcon; color: string; background: string }> = {
  SUBMISSION_APPROVED: { Icon: CircleCheck, color: '#247653', background: '#E8F4ED' },
  SUBMISSION_REJECTED: { Icon: Info, color: '#B54708', background: '#FFF3E5' },
  REPORT_ACTIONED: { Icon: CircleCheck, color: '#247653', background: '#E8F4ED' },
  GOAL_COMPLETED: { Icon: CircleCheck, color: '#246B8A', background: '#E8F2F7' },
  REMINDER: { Icon: Info, color: '#8B5E34', background: '#F8F0E7' },
  DAILY_PLAN_SUMMARY: { Icon: CircleCheck, color: '#247653', background: '#E8F4ED' },
  SYSTEM: { Icon: Info, color: '#5F6F82', background: '#EEF1F3' },
};

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const minutes = Math.floor(Math.max(0, Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ngày trước`;
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function NotificationRow({ item, onPress }: { item: AppNotification; onPress: () => void }) {
  const meta = notificationMeta[item.type] ?? notificationMeta.SYSTEM;
  const Icon = meta.Icon;
  return <Pressable accessibilityRole="button" accessibilityLabel={item.title} onPress={onPress} className={`flex-row gap-3 border-b border-[#E3E7E3] px-5 py-4 active:bg-[#EEF6F0] bg-white`}>
    <View className="h-11 w-11 items-center justify-center rounded-2xl" style={{ backgroundColor: meta.background }}><Icon size={21} color={meta.color} strokeWidth={2} /></View>
    <View className="min-w-0 flex-1"><View className="flex-row items-start gap-2"><Text className={`flex-1 text-[15px] leading-5 ${item.is_read ? 'font-medium text-[#4F5A53]' : 'font-semibold text-[#24312B]'}`} numberOfLines={2}>{item.title}</Text>{!item.is_read ? <View className="mt-1.5 h-2 w-2 rounded-full bg-[#226B4D]" /> : null}</View>{item.body ? <Text className="mt-1 text-[14px] leading-5 text-[#667085]" numberOfLines={3}>{item.body}</Text> : null}<Text className="mt-2 text-xs text-[#96A39A]">{formatTime(item.created_at)}</Text></View>
  </Pressable>;
}
