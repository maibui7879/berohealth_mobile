import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ArrowUp from 'lucide-react-native/icons/arrow-up';
import BotMessageSquare from 'lucide-react-native/icons/bot-message-square';
import { aiService, type AiChatStreamEvent, type AiConversation, type AiMessage } from '../../../core/services';
import { ConversationSheet } from '../components';
import { colors } from '../../../components';

type ChatMessage = { id: string; role: 'user' | 'assistant'; content: string; createdAt: string; error?: boolean };

function formatMessageTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

const thinkingLabels = [
  'Đang phân tích câu hỏi…',
  'Đang cân đối dinh dưỡng…',
  'Đang nấu cháo ý tưởng…',
  'Đang chuẩn bị câu trả lời…',
];

function AssistantText({ content }: { content: string }) {
  const renderInline = (value: string, keyPrefix: string) => value.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if (part.startsWith('**') && part.endsWith('**')) {
      return <Text key={key} className="font-bold">{part.slice(2, -2)}</Text>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <Text key={key} className="italic">{part.slice(1, -1)}</Text>;
    }
    return <Text key={key}>{part}</Text>;
  });

  return (
    <View className="gap-1">
      {content.split(/\r?\n/).map((line, index) => {
        const bullet = line.match(/^\s*-\s+(.*)$/);
        const asteriskBullet = line.match(/^\s*\*\s+(.*)$/);
        const numbered = line.match(/^\s*(\d+)[.)]\s+(.*)$/);
        const heading = line.match(/^\s*#{1,3}\s+(.*)$/);
        const table = line.trim().startsWith('|') && line.trim().endsWith('|')
          ? line.trim().slice(1, -1).split('|').map(cell => cell.trim())
          : null;
        const tableDelimiter = table?.every(cell => /^:?-{3,}:?$/.test(cell));
        const previousLine = content.split(/\r?\n/)[index - 1]?.trim() ?? '';
        const previousIsTable = previousLine.startsWith('|') && previousLine.endsWith('|');
        if (tableDelimiter) return null;
        if (table) {
          return <View key={`line-${index}`} className={`flex-row border-b border-[#E3E7E3] px-2 py-2 ${!previousIsTable ? 'rounded-t-lg bg-[#EEF6F0]' : 'bg-white'}`}>
            {table.map((cell, cellIndex) => <Text key={`${index}-${cellIndex}`} className={`flex-1 text-[13px] leading-5 text-[#24312B] ${!previousIsTable ? 'font-bold text-[#226B4D]' : ''}`}>{renderInline(cell, `table-${index}-${cellIndex}`)}</Text>)}
          </View>;
        }
        const listContent = bullet?.[1] ?? asteriskBullet?.[1] ?? numbered?.[2];
        if (listContent) {
          return <View key={`line-${index}`} className="flex-row gap-2 py-0.5"><View className={`mt-2 h-1.5 w-1.5 rounded-full ${numbered ? 'bg-[#226B4D]' : 'bg-[#7FAE92]'}`} /><Text className="flex-1 text-[15px] leading-6 text-[#24312B]">{renderInline(listContent, `line-${index}`)}</Text></View>;
        }
        const value = heading ? heading[1] : line;
        return <Text key={`line-${index}`} className={`leading-6 text-[#24312B] ${heading ? 'mt-2 text-base font-bold' : 'text-[15px]'}`}>{renderInline(value, `line-${index}`)}</Text>;
      })}
    </View>
  );
}

function MessageBubble({ message, thinkingLabel }: { message: ChatMessage; thinkingLabel?: string }) {
  const assistant = message.role === 'assistant';
  return (
    <View className={`mb-3 max-w-[86%] ${assistant ? 'self-start' : 'self-end'}`}>
      <View className={`rounded-2xl px-4 py-3 ${assistant ? 'rounded-tl-md border border-[#E3E7E3] bg-white' : 'rounded-tr-md bg-[#226B4D]'}`}>
        {assistant ? <View className="mb-1 flex-row items-center gap-1"><BotMessageSquare size={14} color={colors.mutedText} /><Text className="text-xs font-bold text-[#226B4D]">Bero AI</Text></View> : null}
        {assistant ? (
          message.content ? (
            <AssistantText content={message.content} />
          ) : thinkingLabel ? (
            <View className="flex-row items-center gap-2 py-1">
              <ActivityIndicator color={colors.primary} size="small" />
              <Text className="text-sm italic text-[#667085]">{thinkingLabel}</Text>
            </View>
          ) : null
        ) : <Text className="text-[15px] leading-6 text-white">{message.content}</Text>}
      </View>
      <Text className={`mt-1 text-[11px] text-[#98A59D] ${assistant ? 'text-left' : 'text-right'}`}>{formatMessageTime(message.createdAt)}</Text>
    </View>
  );
}

export function ChatScreen({ onBack: _onBack, showConversations = false, onConversationsChange }: { onBack: () => void; showConversations?: boolean; onConversationsChange?: (visible: boolean) => void }) {
  const { top } = useSafeAreaInsets();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string>();
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [thinkingLabel, setThinkingLabel] = useState(thinkingLabels[0]);
  const [error, setError] = useState<string | null>(null);
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [conversationsLoading, setConversationsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const typingQueueRef = useRef<Array<{ id: string; text: string }>>([]);
  const typingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadConversations = useCallback(async () => {
    setConversationsLoading(true);
    try {
      const result = await aiService.listConversations();
      setConversations(result.items);
    } catch {
      setConversations([]);
    } finally {
      setConversationsLoading(false);
    }
  }, []);

  useEffect(() => { void loadConversations(); }, [loadConversations]);

  useEffect(() => {
    if (!loading) {
      setThinkingLabel(thinkingLabels[0]);
      return;
    }

    let index = 0;
    setThinkingLabel(thinkingLabels[index]);
    const timer = setInterval(() => {
      index = (index + 1) % thinkingLabels.length;
      setThinkingLabel(thinkingLabels[index]);
    }, 1400);

    return () => clearInterval(timer);
  }, [loading]);

  useEffect(() => () => {
    abortRef.current?.abort();
    if (typingTimerRef.current) clearInterval(typingTimerRef.current);
  }, []);

  const updateAssistant = useCallback((id: string, update: (current: ChatMessage) => ChatMessage) => {
    setMessages(current => current.map(message => message.id === id ? update(message) : message));
  }, []);

  const enqueueAssistantText = useCallback((id: string, text: string) => {
    if (!text) return;
    typingQueueRef.current.push({ id, text });
    if (typingTimerRef.current) return;
    typingTimerRef.current = setInterval(() => {
      const item = typingQueueRef.current[0];
      if (!item) {
        if (typingTimerRef.current) clearInterval(typingTimerRef.current);
        typingTimerRef.current = null;
        return;
      }
      const character = item.text.charAt(0);
      item.text = item.text.slice(1);
      updateAssistant(item.id, current => ({ ...current, content: current.content + character }));
      if (!item.text) typingQueueRef.current.shift();
    }, 18);
  }, [updateAssistant]);

  const sendMessage = async (value = draft) => {
    const text = value.trim();
    if (!text || loading) return;
    setDraft('');
    setError(null);
    setSuggestions([]);
    setLoading(true);
    const userId = `user-${Date.now()}`;
    const assistantId = `assistant-${Date.now()}`;
    const createdAt = new Date().toISOString();
    setMessages(current => [...current, { id: userId, role: 'user', content: text, createdAt }, { id: assistantId, role: 'assistant', content: '', createdAt }]);

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await aiService.streamChat({ message: text, conversation_id: conversationId }, (event: AiChatStreamEvent) => {
        if (event.type === 'meta') {
          if (event.conversation_id) setConversationId(event.conversation_id);
          if (event.suggested_questions?.length) setSuggestions(event.suggested_questions);
        } else if (event.type === 'token') {
          enqueueAssistantText(assistantId, event.token);
        } else if (event.type === 'error') {
          if (event.conversation_id) setConversationId(event.conversation_id);
          throw new Error(event.message);
        }
      }, controller.signal);
    } catch (reason) {
      if ((reason as Error)?.name !== 'AbortError') {
        const message = reason instanceof Error ? reason.message : 'Không thể kết nối với Bero AI.';
        setError(message);
        updateAssistant(assistantId, current => ({ ...current, content: message, error: true }));
      }
    } finally {
      abortRef.current = null;
      setLoading(false);
      void loadConversations();
    }
  };

  const openConversation = async (conversation: AiConversation) => {
    if (loading) return;
    setConversationsLoading(true);
    try {
      const history = await aiService.getConversation(conversation.id);
      const visible = history.filter(item => item.role === 'user' || item.role === 'assistant');
      setConversationId(conversation.id);
      setMessages(visible.map((item: AiMessage) => ({ id: item.id, role: item.role as 'user' | 'assistant', content: item.content, createdAt: item.created_at })));
      setSuggestions([]);
      onConversationsChange?.(false);
    } finally {
      setConversationsLoading(false);
    }
  };

  const deleteConversation = (conversation: AiConversation) => {
    Alert.alert('Xóa cuộc trò chuyện?', 'Lịch sử cuộc trò chuyện này sẽ bị xóa.', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => { void (async () => { await aiService.deleteConversation(conversation.id); setConversations(items => items.filter(item => item.id !== conversation.id)); if (conversation.id === conversationId) { setConversationId(undefined); setMessages([]); } })(); } },
    ]);
  };

  const startNewConversation = () => { setConversationId(undefined); setMessages([]); setSuggestions([]); setError(null); onConversationsChange?.(false); };

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? top + 8 : 0}
    >
      <View className="flex-1 px-4 pt-2">
        {messages.length === 0 ? (
          <View className="flex-1 items-center justify-center px-7">
            <View className="mb-4 h-16 w-16 items-center justify-center rounded-2xl bg-[#EEF6F0]"><BotMessageSquare size={30} color={colors.primary} /></View>
            <Text className="text-center text-2xl font-bold text-[#24312B]">Xin chào, tôi là Bero AI</Text>
            <Text className="mt-2 text-center text-[15px] leading-6 text-[#667085]">Tôi có thể hỗ trợ bạn về dinh dưỡng, món ăn và kế hoạch vận động.</Text>
            <View className="mt-6 w-full gap-2">
              {['Hôm nay tôi nên ăn gì?', 'Gợi ý bữa ăn giàu đạm', 'Đánh giá tiến độ của tôi'].map(item => <Pressable key={item} onPress={() => void sendMessage(item)} className="rounded-xl border border-[#E3E7E3] bg-white px-4 py-3 active:bg-[#EEF6F0]"><Text className="text-sm font-medium text-[#226B4D]">{item}</Text></Pressable>)}
            </View>
          </View>
        ) : (
          <FlatList ref={listRef} data={messages} keyExtractor={item => item.id} renderItem={({ item }) => <MessageBubble message={item} thinkingLabel={loading && item.role === 'assistant' ? thinkingLabel : undefined} />} contentContainerStyle={{ paddingTop: 8, paddingBottom: 12 }} onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })} keyboardShouldPersistTaps="handled" />
        )}
        {suggestions.length > 0 ? (
          <View className="h-[52px]">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 6 }}>
              {suggestions.map(item => <Pressable key={item} onPress={() => void sendMessage(item)} style={{ minHeight: 40, flexShrink: 0, justifyContent: 'center' }} className="rounded-full border border-[#B9D8C5] bg-[#EEF6F0] px-3"><Text className="text-xs font-semibold text-[#226B4D]">{item}</Text></Pressable>)}
            </ScrollView>
          </View>
        ) : null}
        {error ? <Text className="mb-2 text-xs text-[#B42318]">{error}</Text> : null}
        <View className="mb-2 flex-row items-end gap-2 rounded-2xl border border-[#E3E7E3] bg-white px-3 py-2 focus:border-[#226B4D]">
          <TextInput value={draft} onChangeText={setDraft} placeholder="Hỏi Bero AI..." placeholderTextColor={colors.mutedText} multiline maxLength={1000} editable={!loading} className="max-h-28 min-h-10 flex-1 px-1 py-2 text-[15px] text-[#24312B]" accessibilityLabel="Tin nhắn cho Bero AI" onSubmitEditing={() => void sendMessage()} />
          <Pressable accessibilityLabel="Gửi tin nhắn" accessibilityRole="button" disabled={!draft.trim() || loading} onPress={() => void sendMessage()} className={`mb-1 h-10 w-10 items-center justify-center rounded-full ${draft.trim() && !loading ? 'bg-[#226B4D] active:opacity-70' : 'bg-[#E3E7E3]'}`}>
            {loading ? <ActivityIndicator size="small" color={colors.surface} /> : <ArrowUp size={18} color={draft.trim() ? colors.surface : colors.mutedText} />}
          </Pressable>
        </View>
      </View>
      <ConversationSheet visible={showConversations} items={conversations} loading={conversationsLoading} onClose={() => onConversationsChange?.(false)} onSelect={conversation => void openConversation(conversation)} onDelete={deleteConversation} onNew={startNewConversation} />
    </KeyboardAvoidingView>
  );
}
