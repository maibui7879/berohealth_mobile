import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ArrowUp from 'lucide-react-native/icons/arrow-up';
import BotMessageSquare from 'lucide-react-native/icons/bot-message-square';
import { aiService, nutritionService, type AiChatStreamEvent, type AiConversation, type AiMessage, type NutritionPlan, type SuggestPlanResult } from '../../../core/services';
import { ConversationSheet } from '../components';
import { AppModal, Button, colors } from '../../../components';

type ChatMessage = { id: string; role: 'user' | 'assistant'; content: string; createdAt: string; error?: boolean };
const PLAN_PREVIEW_MARKER = '__BHP_PLAN_PREVIEW__';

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

function parsePlanPreview(json: string): SuggestPlanResult {
  const parsed: unknown = JSON.parse(json);
  if (!isPlanPreview(parsed)) {
    throw new Error('Bản xem trước kế hoạch không có đủ dữ liệu.');
  }
  return parsed;
}

function isPlanPreview(value: unknown): value is SuggestPlanResult {
  if (
    !isRecord(value) ||
    typeof value.duration_days !== 'number' ||
    typeof value.goal_summary !== 'string' ||
    (value.start_date !== undefined && typeof value.start_date !== 'string') ||
    (value.end_date !== undefined && typeof value.end_date !== 'string') ||
    !Array.isArray(value.days) ||
    value.days.length === 0
  ) {
    return false;
  }
  return value.days.every(
    day =>
      isRecord(day) &&
      typeof day.day === 'number' &&
      (day.date === undefined || typeof day.date === 'string') &&
      Array.isArray(day.meals) &&
      day.meals.every(
        meal =>
          isRecord(meal) &&
          typeof meal.meal_type === 'string' &&
          typeof meal.suggestion === 'string' &&
          typeof meal.kcal === 'number',
      ),
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function PlanPreviewCard({
  plan,
  status,
  error,
  onSave,
  onDismiss,
}: {
  plan: SuggestPlanResult;
  status?: 'preview' | 'saving' | 'saved' | 'dismissed';
  error?: string;
  onSave: () => void;
  onDismiss: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const days = plan.days;
  const visibleDays = expanded ? days : days.slice(0, 3);

  return (
    <View className="mt-3 rounded-xl border border-[#B9D8C5] bg-[#F7FBF8] p-3">
      <Text className="text-sm font-bold text-[#226B4D]">Bản xem trước kế hoạch</Text>
      <Text className="mt-1 text-xs text-[#667085]">
        {plan.start_date ?? days[0]?.date} – {plan.end_date ?? days[days.length - 1]?.date} · {days.length} ngày
      </Text>
      {plan.goal_summary ? <Text className="mt-2 text-sm text-[#24312B]">{plan.goal_summary}</Text> : null}
      <View className="mt-2 gap-2">
        {visibleDays.map((day, index) => (
          <View key={`${day.date ?? day.day}-${index}`} className="rounded-lg bg-white p-2">
            <Text className="text-xs font-bold text-[#24312B]">
              {day.date ?? `Ngày ${day.day}`} · {day.total_kcal ?? day.meals.reduce((sum, meal) => sum + (meal.kcal ?? 0), 0)} kcal
            </Text>
            {day.meals.map((meal, mealIndex) => (
              <Text key={`${meal.meal_type}-${mealIndex}`} className="mt-1 text-xs leading-5 text-[#667085]">
                {meal.meal_type}: {meal.suggestion} ({meal.kcal} kcal)
              </Text>
            ))}
            {day.workout ? (
              <Text className="mt-1 text-xs leading-5 text-[#226B4D]">
                Tập luyện: {day.workout.activity ?? day.workout.note ?? 'Theo lịch'}{day.workout.duration_minutes ? ` · ${day.workout.duration_minutes} phút` : ''}
              </Text>
            ) : null}
          </View>
        ))}
      </View>
      {!expanded && days.length > visibleDays.length ? (
        <Pressable onPress={() => setExpanded(true)} className="mt-2 py-1">
          <Text className="text-xs font-semibold text-[#226B4D]">Xem thêm {days.length - visibleDays.length} ngày</Text>
        </Pressable>
      ) : null}
      {status === 'saved' ? (
        <Text className="mt-3 text-sm font-semibold text-[#226B4D]">Đã lưu kế hoạch vào tài khoản.</Text>
      ) : status === 'dismissed' ? (
        <Text className="mt-3 text-sm text-[#667085]">Đã bỏ qua bản xem trước. Kế hoạch chưa được lưu.</Text>
      ) : (
        <>
          {error ? <Text className="mt-2 text-xs text-[#B42318]">{error}</Text> : null}
          <View className="mt-3 flex-row gap-2">
            <Pressable
              accessibilityRole="button"
              disabled={status === 'saving'}
              onPress={onDismiss}
              className="min-h-10 flex-1 items-center justify-center rounded-lg border border-[#D0D5DD] px-2"
            >
              <Text className="text-xs font-semibold text-[#475467]">Không lưu</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={status === 'saving'}
              onPress={onSave}
              className={`min-h-10 flex-1 flex-row items-center justify-center gap-2 rounded-lg px-2 ${status === 'saving' ? 'bg-[#7FAE92]' : 'bg-[#226B4D]'}`}
            >
              {status === 'saving' ? <ActivityIndicator size="small" color="white" /> : null}
              <Text className="text-xs font-semibold text-white">{status === 'saving' ? 'Đang lưu…' : 'Lưu kế hoạch'}</Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

function MessageBubble({
  message,
  thinkingLabel,
  planPreview,
  planStatus,
  planError,
  onSavePlan,
  onDismissPlan,
}: {
  message: ChatMessage;
  thinkingLabel?: string;
  planPreview?: SuggestPlanResult;
  planStatus?: 'preview' | 'saving' | 'saved' | 'dismissed';
  planError?: string;
  onSavePlan: (messageId: string, preview: SuggestPlanResult) => void;
  onDismissPlan: (messageId: string) => void;
}) {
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
        {assistant && planPreview ? (
          <PlanPreviewCard
            plan={planPreview}
            status={planStatus}
            error={planError}
            onSave={() => onSavePlan(message.id, planPreview)}
            onDismiss={() => onDismissPlan(message.id)}
          />
        ) : null}
      </View>
      <Text className={`mt-1 text-[11px] text-[#98A59D] ${assistant ? 'text-left' : 'text-right'}`}>{formatMessageTime(message.createdAt)}</Text>
    </View>
  );
}

export function ChatScreen({ onBack: _onBack, onPlanSaved, showConversations = false, onConversationsChange }: { onBack: () => void; onPlanSaved?: (plan: NutritionPlan) => void; showConversations?: boolean; onConversationsChange?: (visible: boolean) => void }) {
  const { top } = useSafeAreaInsets();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [planPreviews, setPlanPreviews] = useState<Record<string, SuggestPlanResult>>({});
  const [planStatuses, setPlanStatuses] = useState<Record<string, 'preview' | 'saving' | 'saved' | 'dismissed'>>({});
  const [planErrors, setPlanErrors] = useState<Record<string, string>>({});
  const [conversationId, setConversationId] = useState<string>();
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [thinkingLabel, setThinkingLabel] = useState(thinkingLabels[0]);
  const [error, setError] = useState<string | null>(null);
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [conversationsLoading, setConversationsLoading] = useState(false);
  const [savedPlan, setSavedPlan] = useState<NutritionPlan | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const typingQueueRef = useRef<Array<{ id: string; text: string }>>([]);
  const typingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const savingPlansRef = useRef(new Set<string>());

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

  const savePlanPreview = useCallback(async (messageId: string, preview: SuggestPlanResult) => {
    if (planStatuses[messageId] !== 'preview' || savingPlansRef.current.has(messageId)) return;
    const dateFrom = preview.start_date ?? preview.days[0]?.date;
    const dateTo = preview.end_date ?? preview.days[preview.days.length - 1]?.date;
    if (!dateFrom || !dateTo || !preview.days.length) {
      setPlanErrors(current => ({ ...current, [messageId]: 'Bản xem trước chưa có đủ ngày để lưu.' }));
      return;
    }

    savingPlansRef.current.add(messageId);
    setPlanStatuses(current => ({ ...current, [messageId]: 'saving' }));
    setPlanErrors(current => ({ ...current, [messageId]: '' }));
    try {
      const saved = await nutritionService.createPlan({
        date_from: dateFrom,
        date_to: dateTo,
        title: `Kế hoạch ${preview.duration_days || preview.days.length} ngày`,
        goal_summary: preview.goal_summary,
        items: preview.days,
      });
      setPlanStatuses(current => ({ ...current, [messageId]: 'saved' }));
      setSavedPlan(saved.plan);
    } catch (reason) {
      setPlanStatuses(current => ({ ...current, [messageId]: 'preview' }));
      setPlanErrors(current => ({
        ...current,
        [messageId]: reason instanceof Error ? reason.message : 'Không thể lưu kế hoạch. Vui lòng thử lại.',
      }));
    } finally {
      savingPlansRef.current.delete(messageId);
    }
  }, [onPlanSaved, planStatuses]);

  const dismissPlanPreview = useCallback((messageId: string) => {
    setPlanStatuses(current => ({ ...current, [messageId]: 'dismissed' }));
    setPlanErrors(current => ({ ...current, [messageId]: '' }));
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
          if (event.token.startsWith(PLAN_PREVIEW_MARKER)) {
            try {
              const preview = parsePlanPreview(event.token.slice(PLAN_PREVIEW_MARKER.length));
              setPlanPreviews(current => ({ ...current, [assistantId]: preview }));
              setPlanStatuses(current => ({ ...current, [assistantId]: 'preview' }));
              setPlanErrors(current => ({ ...current, [assistantId]: '' }));
            } catch (reason) {
              const message = reason instanceof Error ? reason.message : 'Không đọc được bản xem trước kế hoạch.';
              setError(message);
              updateAssistant(assistantId, current => ({ ...current, content: message, error: true }));
            }
          } else {
            enqueueAssistantText(assistantId, event.token);
          }
        } else if (event.type === 'error') {
          if (event.conversation_id) setConversationId(event.conversation_id);
          setError(event.message);
          updateAssistant(assistantId, current => ({
            ...current,
            content: event.message,
            error: true,
          }));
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
      setPlanPreviews({});
      setPlanStatuses({});
      setPlanErrors({});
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

  const startNewConversation = () => { setConversationId(undefined); setMessages([]); setSuggestions([]); setPlanPreviews({}); setPlanStatuses({}); setPlanErrors({}); setError(null); onConversationsChange?.(false); };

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
              {['/plan', 'Hôm nay tôi nên ăn gì?', 'Gợi ý bữa ăn giàu đạm', 'Đánh giá tiến độ của tôi'].map(item => <Pressable key={item} onPress={() => void sendMessage(item)} className="rounded-xl border border-[#E3E7E3] bg-white px-4 py-3 active:bg-[#EEF6F0]"><Text className="text-sm font-medium text-[#226B4D]">{item === '/plan' ? 'Xem trước kế hoạch tuần (/plan)' : item}</Text></Pressable>)}
            </View>
          </View>
        ) : (
          <FlatList ref={listRef} data={messages} keyExtractor={item => item.id} renderItem={({ item }) => <MessageBubble message={item} thinkingLabel={loading && item.role === 'assistant' ? thinkingLabel : undefined} planPreview={planPreviews[item.id]} planStatus={planStatuses[item.id]} planError={planErrors[item.id]} onSavePlan={(messageId, preview) => { savePlanPreview(messageId, preview); }} onDismissPlan={dismissPlanPreview} />} contentContainerStyle={{ paddingTop: 8, paddingBottom: 12 }} onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })} keyboardShouldPersistTaps="handled" />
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
      <AppModal
        visible={Boolean(savedPlan)}
        title="Đã lưu kế hoạch"
        description="Kế hoạch đã được lưu vào tài khoản của bạn."
        onRequestClose={() => setSavedPlan(null)}
        footer={
          <View className="gap-ui-sm">
            <Button
              variant="primary"
              fullWidth
              onPress={() => {
                if (!savedPlan) return;
                const plan = savedPlan;
                setSavedPlan(null);
                onPlanSaved?.(plan);
              }}
            >
              Xem kế hoạch
            </Button>
            <Button
              variant="outline"
              fullWidth
              onPress={() => setSavedPlan(null)}
            >
              Ở lại chat
            </Button>
          </View>
        }
      >
        <Text className="text-ui-bodyMd text-brand-text">
          Bạn muốn mở lịch trình từ ngày {savedPlan?.date_from ?? 'đã chọn'} không?
        </Text>
      </AppModal>
    </KeyboardAvoidingView>
  );
}
