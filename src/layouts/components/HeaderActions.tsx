import Bell from 'lucide-react-native/icons/bell';
import BotMessageSquare from 'lucide-react-native/icons/bot-message-square';
import { BookOpen } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { colors } from '../../components';

export function HeaderActions({ onChat, onNotifications, onConversations, unreadCount = 0 }: { onChat?: () => void; onNotifications?: () => void; onConversations?: () => void; unreadCount?: number }) {
  return <View className="flex-row items-center gap-2">
    {onConversations ? <Pressable accessibilityLabel="Mở các cuộc trò chuyện" accessibilityRole="button" hitSlop={6} onPress={onConversations} className="h-11 w-11 items-center justify-center rounded-lg active:bg-[#F2F3F0]"><BookOpen size={21} color={colors.primary} strokeWidth={2} /></Pressable> : null}
    {onChat ? <Pressable accessibilityLabel="Mở trợ lý AI" accessibilityRole="button" hitSlop={6} onPress={onChat} className="h-11 w-11 items-center justify-center rounded-lg active:bg-[#F2F3F0]"><BotMessageSquare size={21} color={colors.primary} strokeWidth={2} /></Pressable> : null}
    {onNotifications ? <Pressable accessibilityLabel="Mở thông báo" accessibilityRole="button" hitSlop={6} onPress={onNotifications} className="relative h-11 w-11 items-center justify-center rounded-lg active:bg-[#F2F3F0]"><Bell size={21} color={colors.primary} strokeWidth={2} />{unreadCount > 0 ? <View className="absolute right-2 top-1 min-h-4 min-w-4 items-center justify-center rounded-full bg-[#B42318] px-1"><Text className="text-[10px] font-bold text-white">{unreadCount > 99 ? '99+' : unreadCount}</Text></View> : null}</Pressable> : null}
  </View>;
}
