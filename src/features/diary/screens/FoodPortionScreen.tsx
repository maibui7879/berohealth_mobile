import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import Check from 'lucide-react-native/icons/check';
import { Screen } from '../../../components';
import {
  nutritionService,
  type MealType,
} from '../../../core/services/nutrition.service';
import {
  MEAL_ORDER,
  MEAL_SHORT_LABELS,
  STITCH_COLORS,
  formatDateFullVN,
  formatMacroValue,
  shiftIsoDate,
  todayIso,
  type NormalizedFoodOption,
} from '../diary-helpers';

const QUICK_GRAMS = [100, 150, 200];

export function FoodPortionScreen({
  food,
  initialDate,
  initialMealType,
  onBack,
  onLogged,
}: {
  food: NormalizedFoodOption;
  initialDate: string;
  initialMealType: MealType;
  onBack: () => void;
  onLogged: (loggedDate: string) => void;
}) {
  const today = todayIso();
  const [gramsText, setGramsText] = useState(String(food.defaultWeightG || 150));
  const [gramFocused, setGramFocused] = useState(false);
  const [logDate, setLogDate] = useState(
    initialDate > today ? today : initialDate,
  );
  const [mealType, setMealType] = useState<MealType>(initialMealType);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const grams = useMemo(() => {
    const parsed = Number(gramsText.replace(',', '.'));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }, [gramsText]);

  const ratio = grams / 100;
  const calcKcal = Math.round(food.kcalPer100g * ratio);
  const calcProtein =
    food.proteinPer100g !== null
      ? Math.round(food.proteinPer100g * ratio * 10) / 10
      : null;
  const calcCarbs =
    food.carbsPer100g !== null
      ? Math.round(food.carbsPer100g * ratio * 10) / 10
      : null;
  const calcFat =
    food.fatPer100g !== null
      ? Math.round(food.fatPer100g * ratio * 10) / 10
      : null;

  const handleSubmit = async () => {
    if (saving) return;
    if (grams <= 0) {
      setError('Vui lòng nhập khối lượng lớn hơn 0 gram.');
      return;
    }
    if (logDate > today) {
      setError('Không thể ghi nhận bữa ăn cho ngày tương lai.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await nutritionService.createMeal({
        date: logDate,
        meal_type: mealType,
        items: [
          {
            food_name_vi: food.nameVi,
            food_name_en: food.nameEn ?? undefined,
            weight_g: Math.round(grams * 10) / 10,
            amount_unit: 'g',
            estimated_kcal: calcKcal,
            protein_g: calcProtein,
            carbs_g: calcCarbs,
            fat_g: calcFat,
            is_allergen: false,
            warnings: [],
          },
        ],
      });
      onLogged(logDate);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : 'Không thể lưu bữa ăn. Vui lòng thử lại.',
      );
    } finally {
      setSaving(false);
    }
  };

  const canGoNextDate = logDate < today;

  return (
    <Screen
      edges={['top', 'bottom']}
      style={{ backgroundColor: STITCH_COLORS.background }}
    >
      {/* Header có nút quay lại N02 */}
      <View className="flex-row items-center gap-2 border-b border-[#E3E7E3] bg-[#F8FAF8] px-4 pb-2 pt-4">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại Tìm món"
          onPress={onBack}
          className="h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[14px] border border-[#E3E7E3] bg-white active:bg-[#EEF6F0]"
        >
          <ChevronLeft size={20} color={STITCH_COLORS.text} />
        </Pressable>
        <Text className="text-[18px] font-semibold leading-[24px] text-[#24312B]">
          Khẩu phần món
        </Text>
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          className="flex-1"
          contentContainerClassName="p-4 pb-6 gap-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Tên, nguồn, số liệu trên 100g */}
          <View className="gap-1 rounded-[18px] border border-[#E3E7E3] bg-white p-4">
            <View className="flex-row items-center justify-between gap-2">
              <View className="rounded-full bg-[#EEF6F0] px-2 py-1">
                <Text className="text-[12px] font-medium leading-[16px] text-[#226B4D]">
                  {food.sourceLabel}
                </Text>
              </View>
              <Text className="text-[13px] leading-[18px] text-[#667085]">
                {food.isAiEstimate ? 'Ước tính trên 100g' : 'Chuẩn trên 100g'}
              </Text>
            </View>
            <Text className="mt-1 text-[18px] font-semibold leading-[24px] text-[#24312B]">
              {food.nameVi}
            </Text>
            <Text className="text-[13px] leading-[18px] text-[#667085]">
              {Math.round(food.kcalPer100g)} kcal · Đạm{' '}
              {formatMacroValue(food.proteinPer100g)} · Tinh bột{' '}
              {formatMacroValue(food.carbsPer100g)} · Béo{' '}
              {formatMacroValue(food.fatPer100g)} / 100g
            </Text>
          </View>

          {/* Nhập gram + nút nhanh 100g / 150g / 200g */}
          <View className="gap-2 rounded-[18px] border border-[#E3E7E3] bg-white p-4">
            <Text className="text-[16px] font-semibold leading-[22px] text-[#24312B]">
              Khối lượng đã ăn (gram)
            </Text>
            <View className="flex-row items-center gap-2">
              <TextInput
                value={gramsText}
                onChangeText={value => {
                  setGramsText(value);
                  setError(null);
                }}
                onFocus={() => setGramFocused(true)}
                onBlur={() => setGramFocused(false)}
                keyboardType="decimal-pad"
                accessibilityLabel="Khối lượng đã ăn theo gram"
                className={`min-h-[44px] flex-1 rounded-[14px] border bg-white px-4 py-2 text-[18px] font-semibold leading-[24px] text-[#24312B] ${
                  gramFocused ? 'border-[#226B4D]' : 'border-[#E3E7E3]'
                }`}
              />
              <Text className="text-[16px] font-semibold leading-[22px] text-[#667085]">
                g
              </Text>
            </View>
            <View className="flex-row gap-1">
              {QUICK_GRAMS.map(option => {
                const active = Math.round(grams) === option;
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      setGramsText(String(option));
                      setError(null);
                    }}
                    className={`min-h-[44px] flex-1 items-center justify-center rounded-[8px] border ${
                      active
                        ? 'border-[#226B4D] bg-[#EEF6F0]'
                        : 'border-[#E3E7E3] bg-[#F8FAF8]'
                    }`}
                  >
                    <Text
                      className={`text-[12px] font-medium leading-[16px] ${
                        active ? 'text-[#226B4D]' : 'text-[#24312B]'
                      }`}
                    >
                      {option}g
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text className="text-[13px] leading-[18px] text-[#667085]">
              Không tự quy đổi đơn vị bát hoặc hộp sang gram khi chưa có dữ liệu
              định lượng.
            </Text>
          </View>

          {/* Calo và macro theo lượng đã chọn */}
          <View className="gap-2 rounded-[18px] border border-[#E3E7E3] bg-white p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-[16px] font-semibold leading-[22px] text-[#24312B]">
                Theo lượng đã chọn
              </Text>
              <Text className="text-[18px] font-semibold leading-[24px] text-[#226B4D]">
                {calcKcal} kcal
              </Text>
            </View>
            <View className="flex-row gap-2 border-t border-[#E3E7E3] pt-2">
              <View className="flex-1">
                <Text className="text-[12px] font-medium leading-[16px] text-[#667085]">
                  Đạm
                </Text>
                <Text className="text-[16px] font-semibold leading-[22px] text-[#24312B]">
                  {formatMacroValue(calcProtein)}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="text-[12px] font-medium leading-[16px] text-[#667085]">
                  Tinh bột
                </Text>
                <Text className="text-[16px] font-semibold leading-[22px] text-[#24312B]">
                  {formatMacroValue(calcCarbs)}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="text-[12px] font-medium leading-[16px] text-[#667085]">
                  Chất béo
                </Text>
                <Text className="text-[16px] font-semibold leading-[22px] text-[#24312B]">
                  {formatMacroValue(calcFat)}
                </Text>
              </View>
            </View>
          </View>

          {/* Chọn bữa và kiểm tra ngày */}
          <View className="gap-2 rounded-[18px] border border-[#E3E7E3] bg-white p-4">
            <View className="flex-row items-center justify-between gap-2">
              <Text className="text-[12px] font-medium leading-[16px] text-[#667085]">
                Ngày ghi nhận
              </Text>
              <View className="min-h-[44px] flex-row items-center rounded-[8px] border border-[#E3E7E3] bg-[#F8FAF8] px-1">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Ngày trước"
                  onPress={() => setLogDate(prev => shiftIsoDate(prev, -1))}
                  className="h-9 w-9 items-center justify-center rounded-[6px] active:bg-[#EEF6F0]"
                >
                  <ChevronLeft size={16} color={STITCH_COLORS.text} />
                </Pressable>
                <Text className="px-2 text-[13px] font-medium leading-[18px] text-[#24312B]">
                  {formatDateFullVN(logDate)}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Ngày sau"
                  disabled={!canGoNextDate}
                  onPress={() => {
                    if (canGoNextDate) {
                      setLogDate(prev => shiftIsoDate(prev, 1));
                    }
                  }}
                  className={`h-9 w-9 items-center justify-center rounded-[6px] ${
                    canGoNextDate ? 'active:bg-[#EEF6F0]' : 'opacity-35'
                  }`}
                >
                  <ChevronRight size={16} color={STITCH_COLORS.text} />
                </Pressable>
              </View>
            </View>

            <View className="gap-1">
              <Text className="text-[12px] font-medium leading-[16px] text-[#667085]">
                Chọn bữa
              </Text>
              <View className="gap-1">
                {[MEAL_ORDER.slice(0, 3), MEAL_ORDER.slice(3, 6)].map(
                  (row, rowIdx) => (
                    <View key={rowIdx} className="flex-row gap-1">
                      {row.map(type => {
                        const active = mealType === type;
                        return (
                          <Pressable
                            key={type}
                            accessibilityRole="button"
                            accessibilityState={{ selected: active }}
                            onPress={() => setMealType(type)}
                            className={`min-h-[44px] flex-1 items-center justify-center rounded-[8px] border px-1 ${
                              active
                                ? 'border-[#226B4D] bg-[#EEF6F0]'
                                : 'border-[#E3E7E3] bg-[#F8FAF8]'
                            }`}
                          >
                            <Text
                              numberOfLines={1}
                              className={`text-[12px] font-medium leading-[16px] ${
                                active ? 'text-[#226B4D]' : 'text-[#24312B]'
                              }`}
                            >
                              {MEAL_SHORT_LABELS[type]}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ),
                )}
              </View>
            </View>
          </View>

          {error ? (
            <View className="rounded-[14px] border border-[#B42318]/25 bg-[#FDECEC] px-4 py-3">
              <Text className="text-[13px] leading-[18px] text-[#B42318]">
                {error}
              </Text>
            </View>
          ) : null}
        </ScrollView>

        {/* Nút Ghi nhận đã ăn cố định ở đáy */}
        <View className="border-t border-[#E3E7E3] bg-white p-4">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ghi nhận đã ăn"
            disabled={saving}
            onPress={() => {
              handleSubmit();
            }}
            className={`min-h-[44px] flex-row items-center justify-center gap-1 rounded-[14px] px-4 py-2 ${
              saving ? 'bg-[#226B4D]/70' : 'bg-[#226B4D] active:bg-[#18573D]'
            }`}
          >
            {saving ? (
              <ActivityIndicator color={STITCH_COLORS.onPrimary} size="small" />
            ) : (
              <Check size={16} color={STITCH_COLORS.onPrimary} />
            )}
            <Text className="text-[15px] font-semibold leading-[20px] text-white">
              Ghi nhận đã ăn
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
