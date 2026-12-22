import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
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
import { DiaryHeader } from '../components';
import {
  MEAL_FULL_LABELS,
  MEAL_SHORT_LABELS,
  STITCH_COLORS,
  extractUserAllergies,
  formatDateShortVN,
  normalizeAiSuggestedItem,
  shiftIsoDate,
  todayIso,
  translateDiaryError,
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
      groupItems.reduce(
        (sum, item) => sum + Number(item.estimated_kcal ?? 0),
        0,
      ),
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
          translateDiaryError(
            reason,
            'Không thể tạo gợi ý từ AI. Vui lòng thử lại.',
          ),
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
      <DiaryHeader
        title="AI gợi ý bữa ăn"
        backLabel="Quay lại Tìm món"
        onBack={onBack}
        rightSlot={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tạo lại gợi ý"
            disabled={loading}
            onPress={() => setReloadSeed(value => value + 1)}
            className="h-ui-minTouchTarget w-ui-minTouchTarget items-center justify-center rounded-ui-md border border-[#E3E7E3] bg-white active:bg-[#EEF6F0]"
          >
            <RefreshCw size={18} color={STITCH_COLORS.primary} />
          </Pressable>
        }
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="p-ui-md pb-ui-xl gap-ui-md"
        showsVerticalScrollIndicator={false}
      >
        {/* Bộ chọn phạm vi (Một bữa / Cả ngày) và Chọn ngày */}
        <View className="gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md">
          <View className="flex-row gap-ui-xs rounded-ui-md border border-[#E3E7E3] bg-[#F8FAF8] p-ui-xs">
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: scope === 'meal' }}
              onPress={() => setScope('meal')}
              className={`min-h-ui-minTouchTarget flex-1 items-center justify-center rounded-ui-sm px-ui-sm ${
                scope === 'meal' ? 'bg-[#226B4D]' : 'bg-white'
              }`}
            >
              <Text
                className={`text-ui-labelSm ${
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
              className={`min-h-ui-minTouchTarget flex-1 items-center justify-center rounded-ui-sm px-ui-sm ${
                scope === 'day' ? 'bg-[#226B4D]' : 'bg-white'
              }`}
            >
              <Text
                className={`text-ui-labelSm ${
                  scope === 'day' ? 'text-white' : 'text-[#667085]'
                }`}
              >
                Cả ngày
              </Text>
            </Pressable>
          </View>

          <View className="flex-row items-center justify-between gap-ui-sm">
            <Text className="text-ui-labelSm text-[#667085]">
              Ngày xem gợi ý
            </Text>
            <View className="flex-row items-center gap-ui-xs">
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: !isFuture }}
                onPress={() => setTargetDate(today)}
                className={`min-h-ui-minTouchTarget items-center justify-center rounded-ui-sm border px-ui-sm ${
                  !isFuture
                    ? 'border-[#226B4D] bg-[#EEF6F0]'
                    : 'border-[#E3E7E3] bg-white'
                }`}
              >
                <Text
                  className={`text-ui-labelSm ${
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
                className={`min-h-ui-minTouchTarget items-center justify-center rounded-ui-sm border px-ui-sm ${
                  isFuture
                    ? 'border-[#226B4D] bg-[#EEF6F0]'
                    : 'border-[#E3E7E3] bg-white'
                }`}
              >
                <Text
                  className={`text-ui-labelSm ${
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
        <View className="gap-ui-xs">
          {allergies.length > 0 ? (
            <View className="flex-row items-start gap-ui-sm rounded-ui-md border border-[#B42318]/25 bg-[#FDECEC] px-ui-md py-ui-sm">
              <View className="mt-ui-xs">
                <AlertTriangle size={16} color={STITCH_COLORS.danger} />
              </View>
              <Text className="flex-1 text-ui-bodySm text-[#B42318]">
                Cảnh báo dị ứng: Hồ sơ có dị ứng {allergies.join(', ')}. Hãy
                kiểm tra lại thành phần trước khi dùng.
              </Text>
            </View>
          ) : null}

          {isFuture ? (
            <View className="flex-row items-start gap-ui-sm rounded-ui-md border border-[#E3E7E3] bg-white px-ui-md py-ui-sm">
              <View className="mt-ui-xs">
                <CalendarClock size={16} color={STITCH_COLORS.primary} />
              </View>
              <Text className="flex-1 text-ui-bodySm text-[#667085]">
                Ngày tương lai chỉ có thể xem gợi ý tham khảo, không thể ghi
                nhận “đã ăn” vào Nhật ký.
              </Text>
            </View>
          ) : null}

          <Text className="mt-ui-xs text-ui-bodySm text-[#667085]">
            Số liệu chỉ là ước tính tham khảo. Nhận gợi ý chưa tự lưu vào Nhật
            ký và không tự thay thế món trong Lịch trình.
          </Text>
        </View>

        {/* Kết quả gợi ý */}
        {loading ? (
          <View className="items-center gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-lg">
            <ActivityIndicator color={STITCH_COLORS.primary} />
            <Text className="text-ui-bodyMd text-[#667085]">
              Đang tạo gợi ý bữa ăn phù hợp...
            </Text>
          </View>
        ) : error ? (
          <View className="gap-ui-sm rounded-ui-lg border border-[#B42318]/25 bg-[#FDECEC] p-ui-md">
            <View className="flex-row items-center gap-ui-sm">
              <AlertTriangle size={20} color={STITCH_COLORS.danger} />
              <Text className="flex-1 text-ui-titleMd text-[#B42318]">
                Không thể tải gợi ý AI
              </Text>
            </View>
            <Text className="text-ui-bodySm text-[#B42318]">{error}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setReloadSeed(value => value + 1)}
              className="mt-ui-xs min-h-ui-minTouchTarget self-start justify-center rounded-ui-md border border-[#B42318]/30 bg-white px-ui-md active:opacity-80"
            >
              <Text className="text-ui-labelSm text-[#B42318]">Thử lại</Text>
            </Pressable>
          </View>
        ) : groups.length === 0 ? (
          <View className="items-center gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-lg">
            <Text className="text-ui-titleMd text-[#24312B]">
              Chưa có món gợi ý
            </Text>
            <Text className="text-center text-ui-bodySm text-[#667085]">
              Nhấn làm mới để AI đề xuất thực đơn khác phù hợp hơn.
            </Text>
          </View>
        ) : (
          groups.map(group => (
            <View key={group.meal_type} className="gap-ui-sm">
              <View className="flex-row items-center justify-between">
                <Text className="text-ui-headlineMd text-[#24312B]">
                  {MEAL_FULL_LABELS[group.meal_type]} gợi ý
                </Text>
                <View className="rounded-ui-round bg-[#EEF6F0] px-ui-sm py-ui-xs">
                  <Text className="text-ui-labelSm text-[#226B4D]">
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
                    className="gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md"
                  >
                    <View className="gap-ui-xs">
                      <Text className="text-ui-titleMd text-[#24312B]">
                        {item.food_name_vi}
                      </Text>
                      <Text className="text-ui-bodySm text-[#667085]">
                        Ước tính: {weightPart}
                        {Math.round(item.estimated_kcal)} kcal
                        {proteinPart}
                      </Text>
                      {item.reason ? (
                        <Text className="text-ui-labelSm text-[#667085]">
                          {item.reason}
                        </Text>
                      ) : null}
                    </View>

                    {isFuture ? (
                      <View className="min-h-ui-minTouchTarget flex-row items-center justify-center rounded-ui-md border border-[#E3E7E3] bg-[#F8FAF8] px-ui-md">
                        <Text className="text-ui-labelSm text-[#667085]">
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
                        className="min-h-ui-minTouchTarget flex-row items-center justify-center gap-ui-xs rounded-ui-md bg-[#226B4D] px-ui-md active:bg-[#18573D]"
                      >
                        <ClipboardCheck
                          size={16}
                          color={STITCH_COLORS.onPrimary}
                        />
                        <Text className="text-ui-labelSm text-white">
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
