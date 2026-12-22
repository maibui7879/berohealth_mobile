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
import Check from 'lucide-react-native/icons/check';
import Heart from 'lucide-react-native/icons/heart';
import { Screen } from '../../../components';
import {
  nutritionService,
  type MealType,
} from '../../../core/services/nutrition.service';
import { DiaryDateStepper, DiaryHeader } from '../components';
import {
  MEAL_ORDER,
  MEAL_SHORT_LABELS,
  STITCH_COLORS,
  formatMacroValue,
  parseStrictNumber,
  todayIso,
  translateDiaryError,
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
  const [gramsText, setGramsText] = useState(
    String(food.defaultWeightG || 150),
  );
  const [gramFocused, setGramFocused] = useState(false);
  const [logDate, setLogDate] = useState(
    initialDate > today ? today : initialDate,
  );
  const [mealType, setMealType] = useState<MealType>(initialMealType);
  const [favoriteId, setFavoriteId] = useState<string | null>(
    food.favoriteId ?? null,
  );
  const [favoriteBusy, setFavoriteBusy] = useState(false);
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

  const handleToggleFavorite = async () => {
    if (favoriteBusy) return;
    setFavoriteBusy(true);
    setError(null);
    try {
      if (favoriteId) {
        await nutritionService.deleteFavorite(favoriteId);
        setFavoriteId(null);
      } else {
        const created = await nutritionService.createFavorite(
          food.id
            ? { food_id: food.id }
            : {
                food_name_vi: food.nameVi,
                food_name_en: food.nameEn ?? undefined,
                kcal_100g: Math.round(food.kcalPer100g),
                protein_100g: food.proteinPer100g ?? undefined,
                carbs_100g: food.carbsPer100g ?? undefined,
                fat_100g: food.fatPer100g ?? undefined,
              },
        );
        const createdId =
          created && typeof created === 'object' && 'id' in created
            ? String(created.id)
            : 'saved';
        setFavoriteId(createdId);
      }
    } catch (reason) {
      setError(
        translateDiaryError(
          reason,
          'Không thể cập nhật món yêu thích. Vui lòng thử lại.',
        ),
      );
    } finally {
      setFavoriteBusy(false);
    }
  };

  const handleSubmit = async () => {
    if (saving) return;
    const parsedGrams = parseStrictNumber(gramsText, {
      min: 0.1,
      max: 10000,
      allowZero: false,
    });
    if (!parsedGrams.ok) {
      if (parsedGrams.reason === 'empty') {
        setError('Vui lòng nhập khối lượng đã ăn (gram).');
      } else if (parsedGrams.reason === 'range') {
        setError('Khối lượng phải lớn hơn 0 và tối đa 10.000 gram.');
      } else {
        setError('Khối lượng phải là số hợp lệ (ví dụ: 150).');
      }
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
            weight_g: Math.round(parsedGrams.value * 10) / 10,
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
        translateDiaryError(
          reason,
          'Không thể lưu bữa ăn. Vui lòng thử lại.',
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      edges={['top', 'bottom']}
      style={{ backgroundColor: STITCH_COLORS.background }}
    >
      <DiaryHeader
        title="Khẩu phần món"
        backLabel="Quay lại Tìm món"
        onBack={onBack}
        rightSlot={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              favoriteId ? 'Bỏ khỏi yêu thích' : 'Lưu vào yêu thích'
            }
            accessibilityState={{ selected: Boolean(favoriteId) }}
            disabled={favoriteBusy}
            onPress={() => {
              handleToggleFavorite();
            }}
            className={`h-ui-minTouchTarget w-ui-minTouchTarget items-center justify-center rounded-ui-md border ${
              favoriteId
                ? 'border-[#226B4D] bg-[#EEF6F0]'
                : 'border-[#E3E7E3] bg-white active:bg-[#EEF6F0]'
            }`}
          >
            {favoriteBusy ? (
              <ActivityIndicator size="small" color={STITCH_COLORS.primary} />
            ) : (
              <Heart
                size={18}
                color={
                  favoriteId ? STITCH_COLORS.primary : STITCH_COLORS.mutedText
                }
                fill={favoriteId ? STITCH_COLORS.primary : 'none'}
              />
            )}
          </Pressable>
        }
      />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          className="flex-1"
          contentContainerClassName="p-ui-md pb-ui-lg gap-ui-md"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Tên, nguồn, số liệu trên 100g */}
          <View className="gap-ui-xs rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md">
            <View className="flex-row items-center justify-between gap-ui-sm">
              <View className="rounded-ui-round bg-[#EEF6F0] px-ui-sm py-ui-xs">
                <Text className="text-ui-labelSm text-[#226B4D]">
                  {food.sourceLabel}
                </Text>
              </View>
              <Text className="text-ui-bodySm text-[#667085]">
                {food.isAiEstimate ? 'Ước tính trên 100g' : 'Chuẩn trên 100g'}
              </Text>
            </View>
            <Text className="mt-ui-xs text-ui-headlineMd text-[#24312B]">
              {food.nameVi}
            </Text>
            <Text className="text-ui-bodySm text-[#667085]">
              {Math.round(food.kcalPer100g)} kcal · Đạm{' '}
              {formatMacroValue(food.proteinPer100g)} · Tinh bột{' '}
              {formatMacroValue(food.carbsPer100g)} · Béo{' '}
              {formatMacroValue(food.fatPer100g)} / 100g
            </Text>
          </View>

          {/* Nhập gram + nút nhanh 100g / 150g / 200g */}
          <View className="gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md">
            <Text className="text-ui-titleMd text-[#24312B]">
              Khối lượng đã ăn (gram)
            </Text>
            <View className="flex-row items-center gap-ui-sm">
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
                className={`min-h-ui-minTouchTarget flex-1 rounded-ui-md border bg-white px-ui-md py-ui-sm text-ui-headlineMd text-[#24312B] ${
                  gramFocused ? 'border-[#226B4D]' : 'border-[#E3E7E3]'
                }`}
              />
              <Text className="text-ui-titleMd text-[#667085]">g</Text>
            </View>
            <View className="flex-row gap-ui-xs">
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
                    className={`min-h-ui-minTouchTarget flex-1 items-center justify-center rounded-ui-sm border ${
                      active
                        ? 'border-[#226B4D] bg-[#EEF6F0]'
                        : 'border-[#E3E7E3] bg-[#F8FAF8]'
                    }`}
                  >
                    <Text
                      className={`text-ui-labelSm ${
                        active ? 'text-[#226B4D]' : 'text-[#24312B]'
                      }`}
                    >
                      {option}g
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text className="text-ui-bodySm text-[#667085]">
              Không tự quy đổi đơn vị bát hoặc hộp sang gram khi chưa có dữ liệu
              định lượng.
            </Text>
          </View>

          {/* Calo và macro theo lượng đã chọn */}
          <View className="gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md">
            <View className="flex-row items-center justify-between">
              <Text className="text-ui-titleMd text-[#24312B]">
                Theo lượng đã chọn
              </Text>
              <Text className="text-ui-headlineMd text-[#226B4D]">
                {calcKcal} kcal
              </Text>
            </View>
            <View className="flex-row gap-ui-sm border-t border-[#E3E7E3] pt-ui-sm">
              <View className="flex-1">
                <Text className="text-ui-labelSm text-[#667085]">Đạm</Text>
                <Text className="text-ui-titleMd text-[#24312B]">
                  {formatMacroValue(calcProtein)}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="text-ui-labelSm text-[#667085]">Tinh bột</Text>
                <Text className="text-ui-titleMd text-[#24312B]">
                  {formatMacroValue(calcCarbs)}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="text-ui-labelSm text-[#667085]">Chất béo</Text>
                <Text className="text-ui-titleMd text-[#24312B]">
                  {formatMacroValue(calcFat)}
                </Text>
              </View>
            </View>
          </View>

          {/* Chọn bữa và kiểm tra ngày */}
          <View className="gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md">
            <View className="flex-row items-center justify-between gap-ui-sm">
              <Text className="text-ui-labelSm text-[#667085]">
                Ngày ghi nhận
              </Text>
              <DiaryDateStepper
                value={logDate}
                maxDate={today}
                onChange={setLogDate}
              />
            </View>

            <View className="gap-ui-xs">
              <Text className="text-ui-labelSm text-[#667085]">Chọn bữa</Text>
              <View className="gap-ui-xs">
                {[MEAL_ORDER.slice(0, 3), MEAL_ORDER.slice(3, 6)].map(
                  (row, rowIdx) => (
                    <View key={rowIdx} className="flex-row gap-ui-xs">
                      {row.map(type => {
                        const active = mealType === type;
                        return (
                          <Pressable
                            key={type}
                            accessibilityRole="button"
                            accessibilityState={{ selected: active }}
                            onPress={() => setMealType(type)}
                            className={`min-h-ui-minTouchTarget flex-1 items-center justify-center rounded-ui-sm border px-ui-xs ${
                              active
                                ? 'border-[#226B4D] bg-[#EEF6F0]'
                                : 'border-[#E3E7E3] bg-[#F8FAF8]'
                            }`}
                          >
                            <Text
                              numberOfLines={1}
                              className={`text-ui-labelSm ${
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
            <View className="rounded-ui-md border border-[#B42318]/25 bg-[#FDECEC] px-ui-md py-3">
              <Text className="text-ui-bodySm text-[#B42318]">{error}</Text>
            </View>
          ) : null}
        </ScrollView>

        {/* Nút Ghi nhận đã ăn cố định ở đáy */}
        <View className="border-t border-[#E3E7E3] bg-white p-ui-md">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ghi nhận đã ăn"
            disabled={saving}
            onPress={() => {
              handleSubmit();
            }}
            className={`min-h-ui-minTouchTarget flex-row items-center justify-center gap-ui-xs rounded-ui-md px-ui-md py-ui-sm ${
              saving ? 'bg-[#226B4D]/70' : 'bg-[#226B4D] active:bg-[#18573D]'
            }`}
          >
            {saving ? (
              <ActivityIndicator color={STITCH_COLORS.onPrimary} size="small" />
            ) : (
              <Check size={16} color={STITCH_COLORS.onPrimary} />
            )}
            <Text className="text-ui-labelLg text-white">Ghi nhận đã ăn</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
