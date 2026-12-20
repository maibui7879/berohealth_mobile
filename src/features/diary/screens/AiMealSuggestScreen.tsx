import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import AlertTriangle from 'lucide-react-native/icons/triangle-alert';
import CalendarClock from 'lucide-react-native/icons/calendar-clock';
import ClipboardCheck from 'lucide-react-native/icons/clipboard-check';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import { Screen } from '../../../components';
import { useAuth } from '../../../core/auth';
import {
  aiService,
  type SuggestMenuGroup,
  type SuggestMenuItem,
  type SuggestMenuResult,
} from '../../../core/services/ai.service';
import type { MealType } from '../../../core/services/nutrition.service';
import {
  MEAL_FULL_LABELS,
  MEAL_SHORT_LABELS,
  STITCH_COLORS,
  extractUserAllergies,
  formatDateShortVN,
  normalizeAiSuggestedItem,
  shiftIsoDate,
  todayIso,
  type NormalizedFoodOption,
} from '../diary-helpers';

type SuggestScope = 'meal' | 'day';

function normalizeGroups(
  result: SuggestMenuResult | null,
  fallbackMealType: MealType,
): SuggestMenuGroup[] {
  if (!result) return [];
  if (Array.isArray(result.meals) && result.meals.length > 0) {
    return result.meals.filter(group => (group.items?.length ?? 0) > 0);
  }
  const items = result.items ?? [];
  if (items.length === 0) return [];

  const map = new Map<MealType, SuggestMenuItem[]>();
  for (const item of items) {
    const key = item.meal_type ?? result.meal_type ?? fallbackMealType;
    const list = map.get(key) ?? [];
    list.push(item);
    map.set(key, list);
  }
  return Array.from(map.entries()).map(([meal_type, groupItems]) => ({
    meal_type,
    total_kcal: Math.round(
      groupItems.reduce((sum, item) => sum + Number(item.estimated_kcal ?? 0), 0),
    ),
    items: groupItems,
  }));
}

export function AiMealSuggestScreen({
  initialDate,
  mealType,
  onBack,
  onSelectSuggestion,
}: {
  initialDate: string;
  mealType: MealType;
  onBack: () => void;
  onSelectSuggestion: (
    food: NormalizedFoodOption,
    selectedMealType: MealType,
    selectedDate: string,
  ) => void;
}) {
  const { user } = useAuth();
  const today = todayIso();
  const futureDate = shiftIsoDate(today, 2);
  const [scope, setScope] = useState<SuggestScope>('meal');
  const [targetDate, setTargetDate] = useState(
    initialDate > today ? initialDate : today,
  );
  const [result, setResult] = useState<SuggestMenuResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadSeed, setReloadSeed] = useState(0);

  const isFuture = targetDate > today;
  const allergies = useMemo(
    () => extractUserAllergies(user?.allergies),
    [user?.allergies],
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    aiService
      .suggestMenu({
        date: targetDate,
        meal_type: scope === 'meal' ? mealType : undefined,
      })
      .then(data => {
        if (!active) return;
        setResult(data);
      })
      .catch(reason => {
        if (!active) return;
        setError(
          reason instanceof Error
            ? reason.message
            : 'Không thể tạo gợi ý từ AI. Vui lòng thử lại.',
        );
        setResult(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [targetDate, scope, mealType, reloadSeed]);

  const groups = useMemo(
    () => normalizeGroups(result, mealType),
    [result, mealType],
  );

  return (
    <Screen
      edges={['top', 'bottom']}
      style={{ backgroundColor: STITCH_COLORS.background }}
    >
      {/* Header */}
      <View className="flex-row items-center justify-between gap-2 border-b border-[#E3E7E3] bg-[#F8FAF8] px-4 pb-2 pt-4">
        <View className="flex-row items-center gap-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại Tìm món"
            onPress={onBack}
            className="h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[14px] border border-[#E3E7E3] bg-white active:bg-[#EEF6F0]"
          >
            <ChevronLeft size={20} color={STITCH_COLORS.text} />
          </Pressable>
          <Text className="text-[18px] font-semibold leading-[24px] text-[#24312B]">
            AI gợi ý bữa ăn
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tạo lại gợi ý"
          disabled={loading}
          onPress={() => setReloadSeed(value => value + 1)}
          className="h-[44px] w-[44px] items-center justify-center rounded-[14px] border border-[#E3E7E3] bg-white active:bg-[#EEF6F0]"
        >
          <RefreshCw size={18} color={STITCH_COLORS.primary} />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="p-4 pb-8 gap-4"
        showsVerticalScrollIndicator={false}
      >
        {/* Bộ chọn phạm vi (Một bữa / Cả ngày) và Chọn ngày */}
        <View className="gap-2 rounded-[18px] border border-[#E3E7E3] bg-white p-4">
          <View className="flex-row gap-1 rounded-[14px] border border-[#E3E7E3] bg-[#F8FAF8] p-1">
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: scope === 'meal' }}
              onPress={() => setScope('meal')}
              className={`min-h-[44px] flex-1 items-center justify-center rounded-[8px] px-2 ${
                scope === 'meal' ? 'bg-[#226B4D]' : 'bg-white'
              }`}
            >
              <Text
                className={`text-[12px] font-medium leading-[16px] ${
                  scope === 'meal' ? 'text-white' : 'text-[#667085]'
                }`}
              >
                Một bữa ({MEAL_SHORT_LABELS[mealType]})
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: scope === 'day' }}
              onPress={() => setScope('day')}
              className={`min-h-[44px] flex-1 items-center justify-center rounded-[8px] px-2 ${
                scope === 'day' ? 'bg-[#226B4D]' : 'bg-white'
              }`}
            >
              <Text
                className={`text-[12px] font-medium leading-[16px] ${
                  scope === 'day' ? 'text-white' : 'text-[#667085]'
                }`}
              >
                Cả ngày
              </Text>
            </Pressable>
          </View>

          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-[12px] font-medium leading-[16px] text-[#667085]">
              Ngày xem gợi ý
            </Text>
            <View className="flex-row items-center gap-1">
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: !isFuture }}
                onPress={() => setTargetDate(today)}
                className={`min-h-[44px] items-center justify-center rounded-[8px] border px-2 ${
                  !isFuture
                    ? 'border-[#226B4D] bg-[#EEF6F0]'
                    : 'border-[#E3E7E3] bg-white'
                }`}
              >
                <Text
                  className={`text-[12px] font-medium leading-[16px] ${
                    !isFuture ? 'text-[#226B4D]' : 'text-[#24312B]'
                  }`}
                >
                  {formatDateShortVN(today)} (Hôm nay)
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: isFuture }}
                onPress={() => setTargetDate(futureDate)}
                className={`min-h-[44px] items-center justify-center rounded-[8px] border px-2 ${
                  isFuture
                    ? 'border-[#226B4D] bg-[#EEF6F0]'
                    : 'border-[#E3E7E3] bg-white'
                }`}
              >
                <Text
                  className={`text-[12px] font-medium leading-[16px] ${
                    isFuture ? 'text-[#226B4D]' : 'text-[#24312B]'
                  }`}
                >
                  {formatDateShortVN(futureDate)} (Tương lai)
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Nhãn ước tính & Cảnh báo dị ứng */}
        <View className="gap-1">
          {allergies.length > 0 ? (
            <View className="flex-row items-start gap-2 rounded-[14px] border border-[#B42318]/25 bg-[#FDECEC] px-4 py-2">
              <View className="mt-1">
                <AlertTriangle size={16} color={STITCH_COLORS.danger} />
              </View>
              <Text className="flex-1 text-[13px] leading-[18px] text-[#B42318]">
                Cảnh báo dị ứng: Hồ sơ có dị ứng {allergies.join(', ')}. Hãy
                kiểm tra lại thành phần trước khi dùng.
              </Text>
            </View>
          ) : null}

          {isFuture ? (
            <View className="flex-row items-start gap-2 rounded-[14px] border border-[#E3E7E3] bg-white px-4 py-2">
              <View className="mt-1">
                <CalendarClock size={16} color={STITCH_COLORS.primary} />
              </View>
              <Text className="flex-1 text-[13px] leading-[18px] text-[#667085]">
                Ngày tương lai chỉ có thể xem gợi ý tham khảo, không thể ghi
                nhận “đã ăn” vào Nhật ký.
              </Text>
            </View>
          ) : null}

          <Text className="mt-1 text-[13px] leading-[18px] text-[#667085]">
            Số liệu chỉ là ước tính tham khảo. Nhận gợi ý chưa tự lưu vào Nhật
            ký và không tự thay thế món trong Lịch trình.
          </Text>
        </View>

        {/* Kết quả gợi ý */}
        {loading ? (
          <View className="items-center gap-2 rounded-[18px] border border-[#E3E7E3] bg-white p-6">
            <ActivityIndicator color={STITCH_COLORS.primary} />
            <Text className="text-[14px] leading-[20px] text-[#667085]">
              Đang tạo gợi ý bữa ăn phù hợp...
            </Text>
          </View>
        ) : error ? (
          <View className="gap-2 rounded-[18px] border border-[#B42318]/25 bg-[#FDECEC] p-4">
            <View className="flex-row items-center gap-2">
              <AlertTriangle size={20} color={STITCH_COLORS.danger} />
              <Text className="flex-1 text-[16px] font-semibold leading-[22px] text-[#B42318]">
                Không thể tải gợi ý AI
              </Text>
            </View>
            <Text className="text-[13px] leading-[18px] text-[#B42318]">
              {error}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setReloadSeed(value => value + 1)}
              className="mt-1 min-h-[44px] self-start justify-center rounded-[14px] border border-[#B42318]/30 bg-white px-4 active:opacity-80"
            >
              <Text className="text-[12px] font-medium text-[#B42318]">
                Thử lại
              </Text>
            </Pressable>
          </View>
        ) : groups.length === 0 ? (
          <View className="items-center gap-2 rounded-[18px] border border-[#E3E7E3] bg-white p-6">
            <Text className="text-[16px] font-semibold text-[#24312B]">
              Chưa có món gợi ý
            </Text>
            <Text className="text-center text-[13px] text-[#667085]">
              Nhấn làm mới để AI đề xuất thực đơn khác phù hợp hơn.
            </Text>
          </View>
        ) : (
          groups.map(group => (
            <View key={group.meal_type} className="gap-2">
              <View className="flex-row items-center justify-between">
                <Text className="text-[18px] font-semibold leading-[24px] text-[#24312B]">
                  {MEAL_FULL_LABELS[group.meal_type]} gợi ý
                </Text>
                <View className="rounded-full bg-[#EEF6F0] px-2 py-1">
                  <Text className="text-[12px] font-medium leading-[16px] text-[#226B4D]">
                    Ước tính AI
                  </Text>
                </View>
              </View>

              {group.items.map((item, idx) => {
                const weightPart =
                  typeof item.weight_g === 'number' && item.weight_g > 0
                    ? `${Math.round(item.weight_g)}g · `
                    : '';
                const proteinPart =
                  typeof item.protein_g === 'number'
                    ? ` · Đạm ${Math.round(item.protein_g)}g`
                    : '';

                return (
                  <View
                    key={`${group.meal_type}-${item.food_name_vi}-${idx}`}
                    className="gap-2 rounded-[18px] border border-[#E3E7E3] bg-white p-4"
                  >
                    <View className="gap-1">
                      <Text className="text-[16px] font-semibold leading-[22px] text-[#24312B]">
                        {item.food_name_vi}
                      </Text>
                      <Text className="text-[13px] leading-[18px] text-[#667085]">
                        Ước tính: {weightPart}
                        {Math.round(item.estimated_kcal)} kcal
                        {proteinPart}
                      </Text>
                      {item.reason ? (
                        <Text className="text-[12px] leading-[16px] text-[#667085]">
                          {item.reason}
                        </Text>
                      ) : null}
                    </View>

                    {isFuture ? (
                      <View className="min-h-[44px] flex-row items-center justify-center rounded-[14px] border border-[#E3E7E3] bg-[#F8FAF8] px-4">
                        <Text className="text-[12px] font-medium leading-[16px] text-[#667085]">
                          Không ghi “đã ăn” cho ngày tương lai
                        </Text>
                      </View>
                    ) : (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Chọn và kiểm tra khẩu phần ${item.food_name_vi}`}
                        onPress={() =>
                          onSelectSuggestion(
                            normalizeAiSuggestedItem(item),
                            group.meal_type,
                            targetDate,
                          )
                        }
                        className="min-h-[44px] flex-row items-center justify-center gap-1 rounded-[14px] bg-[#226B4D] px-4 active:bg-[#18573D]"
                      >
                        <ClipboardCheck
                          size={16}
                          color={STITCH_COLORS.onPrimary}
                        />
                        <Text className="text-[12px] font-medium leading-[16px] text-white">
                          Chọn &amp; kiểm tra khẩu phần
                        </Text>
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </View>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}
