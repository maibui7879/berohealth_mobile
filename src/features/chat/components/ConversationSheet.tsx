import { BookOpen, CircleX, X } from 'lucide-react-native';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AiConversation } from '../../../core/services/ai.service';
import { colors } from '../../../components';

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

export function ConversationSheet({ visible, items, loading, onClose, onSelect, onDelete, onNew }: { visible: boolean; items: AiConversation[]; loading: boolean; onClose: () => void; onSelect: (item: AiConversation) => void; onDelete: (item: AiConversation) => void; onNew: () => void }) {
  return <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
    <View className="flex-1 flex-row bg-black/30"><SafeAreaView edges={['top', 'bottom']} className="h-full w-[86%] bg-[#F8FAF8] shadow-2xl">
      <View className="flex-row items-center justify-between border-b border-[#E3E7E3] px-5 py-4"><Text className="text-xl font-bold text-[#24312B]">Cuộc trò chuyện</Text><Pressable accessibilityRole="button" onPress={onClose} className="h-10 w-10 items-center justify-center rounded-full active:bg-[#EEF6F0]"><X size={22} color={colors.text} /></Pressable></View>
      <Pressable accessibilityRole="button" onPress={onNew} className="mx-5 mt-4 flex-row items-center justify-center gap-2 rounded-xl bg-[#226B4D] px-4 py-3 active:opacity-80"><BookOpen size={18} color="white" /><Text className="font-bold text-white">Cuộc trò chuyện mới</Text></Pressable>
      {loading ? <View className="items-center py-8"><ActivityIndicator color={colors.primary} /></View> : items.length === 0 ? <Text className="px-8 py-10 text-center text-sm text-[#718096]">Chưa có lịch sử trò chuyện.</Text> : <View className="mt-3">{items.map(item => <View key={item.id} className="flex-row items-center border-b border-[#E3E7E3] px-5 py-3"><Pressable accessibilityRole="button" onPress={() => onSelect(item)} className="min-w-0 flex-1 py-1"><Text className="text-[15px] font-bold text-[#24312B]" numberOfLines={1}>{item.title || 'Cuộc trò chuyện mới'}</Text><Text className="mt-1 text-xs text-[#84928A]">{formatDate(item.updated_at)}</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Xóa cuộc trò chuyện" onPress={() => onDelete(item)} className="ml-3 h-10 w-10 items-center justify-center rounded-lg active:bg-[#FDECEC]"><CircleX size={17} color="#B42318" /></Pressable></View>)}</View>}
    </SafeAreaView><Pressable accessibilityLabel="Đóng danh sách cuộc trò chuyện" onPress={onClose} className="flex-1" /></View>
  </Modal>;
}
