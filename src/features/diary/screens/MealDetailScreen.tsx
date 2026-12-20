import { useState } from 'react';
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
import { ChevronLeft } from 'lucide-react-native';
import CalendarCheck from 'lucide-react-native/icons/calendar-check';
import RotateCcw from 'lucide-react-native/icons/rotate-ccw';
import { ConfirmDialog, Screen } from '../../../components';
import {
  nutritionService,
  type DiaryMeal,
  type MealItem,
  type MealItemInput,
  type MealType,
} from '../../../core/services/nutrition.service';
import {
  MEAL_FULL_LABELS,
  MEAL_SHORT_LABELS,
  STITCH_COLORS,
  formatDateFullVN,
  getMealId,
  getMealTitle,
  getMealWeightDisplay,
  type PlanCheckInLink,
} from '../diary-helpers';

interface EditableItemState {
  original: MealItem;
  weightText: string;
  kcalText: string;
  hasBaseWeight: boolean;
}

function buildEditableItems(meal: DiaryMeal): EditableItemState[] {
  const rawItems: MealItem[] =
    meal.items && meal.items.length > 0
      ? meal.items
      : [
          {
            food_name_vi: getMealTitle(meal),
            estimated_kcal: Math.round(meal.meal_kcal ?? 0),
            weight_g: null,
            is_allergen: meal.is_safe === false,
            warnings: [],
          },
        ];

  return rawItems.map(item => {
    const hasBaseWeight =
      typeof item.weight_g === 'number' &&
      Number.isFinite(item.weight_g) &&
      item.weight_g > 0;
    return {
      original: item,
      weightText: hasBaseWeight ? String(Math.round(item.weight_g!)) : '',
      kcalText: String(Math.round(item.estimated_kcal ?? 0)),
      hasBaseWeight,
    };
  });
}

function scaleByWeight(
  value: number | null | undefined,
  baseWeight: number,
  nextWeight: number,
): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.round(((value * nextWeight) / baseWeight) * 10) / 10;
}

export function MealDetailScreen({
  date,
  meal,
  planLink,
  onBack,
  onUpdated,
  onDeleted,
  onRelogToPlan,
}: {
  date: string;
  meal: DiaryMeal;
  planLink: PlanCheckInLink | null;
  onBack: () => void;
  onUpdated: () => void;
  onDeleted: () => void;
  onRelogToPlan: () => void;
}) {
  const mealId = getMealId(meal);
  const mealType: MealType = meal.meal_type ?? 'LUNCH';
  const [items, setItems] = useState<EditableItemState[]>(() =>
    buildEditableItems(meal),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmMode, setConfirmMode] = useState<'delete' | 'relog' | null>(
    null,
  );

  const isPlanRecord = Boolean(planLink);

  const handleWeightChange = (index: number, nextText: string) => {
    setError(null);
    setItems(prev =>
      prev.map((entry, idx) => {
        if (idx !== index) return entry;
        const parsed = Number(nextText.replace(',', '.'));
        if (
          entry.hasBaseWeight &&
          entry.original.weight_g &&
          Number.isFinite(parsed) &&
          parsed >= 0
        ) {
          const baseKcal = Number(entry.original.estimated_kcal ?? 0);
          const scaledKcal = Math.round(
            (baseKcal * parsed) / entry.original.weight_g,
          );
          return {
            ...entry,
            weightText: nextText,
            kcalText: String(scaledKcal),
          };
        }
        return { ...entry, weightText: nextText };
      }),
    );
  };

  const handleKcalChange = (index: number, nextText: string) => {
    setError(null);
    setItems(prev =>
      prev.map((entry, idx) =>
        idx === index ? { ...entry, kcalText: nextText } : entry,
      ),
    );
  };

  const handleSaveFreeChanges = async () => {
    if (busy || !mealId) return;
    const payloadItems: MealItemInput[] = [];

    for (const entry of items) {
      const kcal = Number(entry.kcalText.replace(',', '.'));
      if (!Number.isFinite(kcal) || kcal < 0) {
        setError('Vui lòng nhập số calo hợp lệ cho từng món.');
        return;
      }
      const weightTrimmed = entry.weightText.trim().replace(',', '.');
      const parsedWeight = weightTrimmed ? Number(weightTrimmed) : null;
      if (
        parsedWeight !== null &&
        (!Number.isFinite(parsedWeight) || parsedWeight < 0)
      ) {
        setError('Vui lòng nhập khối lượng hợp lệ.');
        return;
      }

      const baseWeight = entry.original.weight_g;
      const canScale =
        entry.hasBaseWeight &&
        typeof baseWeight === 'number' &&
        baseWeight > 0 &&
        parsedWeight !== null;

      payloadItems.push({
        food_name_vi: entry.original.food_name_vi || 'Món ăn',
        food_name_en: entry.original.food_name_en ?? undefined,
        estimated_kcal: Math.round(kcal),
        weight_g:
          parsedWeight !== null && parsedWeight > 0 ? parsedWeight : null,
        amount_unit:
          parsedWeight !== null && parsedWeight > 0
            ? entry.original.amount_unit ?? 'g'
            : undefined,
        protein_g: canScale
          ? scaleByWeight(entry.original.protein_g, baseWeight, parsedWeight)
          : entry.original.protein_g ?? null,
        carbs_g: canScale
          ? scaleByWeight(entry.original.carbs_g, baseWeight, parsedWeight)
          : entry.original.carbs_g ?? null,
        fat_g: canScale
          ? scaleByWeight(entry.original.fat_g, baseWeight, parsedWeight)
          : entry.original.fat_g ?? null,
        is_allergen: Boolean(entry.original.is_allergen),
        warnings: entry.original.warnings ?? [],
      });
    }

    setBusy(true);
    setError(null);
    try {
      await nutritionService.updateMeal(mealId, {
        meal_type: mealType,
        items: payloadItems,
      });
      onUpdated();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : 'Không thể lưu thay đổi. Vui lòng thử lại.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (busy || !mealId) return;
    setBusy(true);
    setError(null);
    try {
      await nutritionService.deleteMeal(mealId);
      setConfirmMode(null);
      onDeleted();
    } catch (reason) {
      setConfirmMode(null);
      setError(
        reason instanceof Error
          ? reason.message
          : 'Không thể xóa bản ghi. Vui lòng thử lại.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmRelog = async () => {
    if (busy || !mealId || !planLink) return;
    setBusy(true);
    setError(null);
    try {
      await nutritionService.deleteMeal(mealId);
      try {
        await nutritionService.reopenPlanMeal(planLink.planId, {
          date: planLink.date,
          meal_index: planLink.mealIndex,
        });
      } catch {
        // Bữa có thể vẫn đang mở, không cần chặn chuyển hướng
      }
      setConfirmMode(null);
      onRelogToPlan();
    } catch (reason) {
      setConfirmMode(null);
      setError(
        reason instanceof Error
          ? reason.message
          : 'Không thể thực hiện ghi nhận lại. Vui lòng thử lại.',
      );
    } finally {
      setBusy(false);
    }
  };

  const mealLabelLower = MEAL_SHORT_LABELS[mealType].toLowerCase();

  return (
    <Screen
      edges={['top', 'bottom']}
      style={{ backgroundColor: STITCH_COLORS.background }}
    >
      {/* Header */}
      <View className="flex-row items-center gap-2 border-b border-[#E3E7E3] bg-[#F8FAF8] px-4 pb-2 pt-4">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại Nhật ký"
          onPress={onBack}
          className="h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[14px] border border-[#E3E7E3] bg-white active:bg-[#EEF6F0]"
        >
          <ChevronLeft size={20} color={STITCH_COLORS.text} />
        </Pressable>
        <Text className="text-[18px] font-semibold leading-[24px] text-[#24312B]">
          Chi tiết bản ghi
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
          {!isPlanRecord ? (
            /* Trường hợp 1: Món ghi tự do */
            <>
              <View className="gap-2 rounded-[18px] border border-[#E3E7E3] bg-white p-4">
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="text-[12px] font-medium leading-[16px] text-[#667085]">
                    {formatDateFullVN(date)} · {MEAL_FULL_LABELS[mealType]}
                  </Text>
                  <View className="rounded-full border border-[#E3E7E3] bg-[#F8FAF8] px-2 py-1">
                    <Text className="text-[12px] font-medium leading-[16px] text-[#667085]">
                      Ghi tự do
                    </Text>
                  </View>
                </View>
                <Text className="text-[18px] font-semibold leading-[24px] text-[#24312B]">
                  Bữa {mealLabelLower} tự chọn ({items.length} món)
                </Text>
                <Text className="text-[13px] leading-[18px] text-[#667085]">
                  Hiển thị đủ các món trong bản ghi để khi chỉnh sửa không làm
                  mất món còn lại.
                </Text>
              </View>

              {items.map((entry, idx) => (
                <View
                  key={`${entry.original.id ?? entry.original.food_name_vi}-${idx}`}
                  className="gap-2 rounded-[18px] border border-[#E3E7E3] bg-white p-4"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="flex-1 text-[16px] font-semibold leading-[22px] text-[#24312B]">
                      {idx + 1}. {entry.original.food_name_vi || 'Món ăn'}
                    </Text>
                    <Text className="text-[12px] font-medium leading-[16px] text-[#226B4D]">
                      {Math.round(Number(entry.kcalText) || 0)} kcal
                    </Text>
                  </View>

                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="text-[13px] leading-[18px] text-[#667085]">
                      Khối lượng (g)
                    </Text>
                    <TextInput
                      value={entry.weightText}
                      onChangeText={value => handleWeightChange(idx, value)}
                      keyboardType="decimal-pad"
                      placeholder="—"
                      placeholderTextColor={STITCH_COLORS.mutedText}
                      accessibilityLabel={`Khối lượng món ${idx + 1}`}
                      className="min-h-[44px] w-24 rounded-[14px] border border-[#E3E7E3] bg-white px-2 text-right text-[14px] text-[#24312B]"
                    />
                  </View>

                  {!entry.hasBaseWeight ? (
                    <View className="flex-row items-center justify-between gap-2">
                      <Text className="text-[13px] leading-[18px] text-[#667085]">
                        Calo (kcal)
                      </Text>
                      <TextInput
                        value={entry.kcalText}
                        onChangeText={value => handleKcalChange(idx, value)}
                        keyboardType="numeric"
                        placeholder="0"
                        placeholderTextColor={STITCH_COLORS.mutedText}
                        accessibilityLabel={`Calo món ${idx + 1}`}
                        className="min-h-[44px] w-24 rounded-[14px] border border-[#E3E7E3] bg-white px-2 text-right text-[14px] text-[#24312B]"
                      />
                    </View>
                  ) : null}
                </View>
              ))}
            </>
          ) : (
            /* Trường hợp 2: Món liên kết kế hoạch */
            <>
              <View className="gap-2 rounded-[18px] border border-[#E3E7E3] bg-white p-4">
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="text-[12px] font-medium leading-[16px] text-[#667085]">
                    {formatDateFullVN(date)} · {MEAL_FULL_LABELS[mealType]}
                  </Text>
                  <View className="flex-row items-center gap-1 rounded-full bg-[#EEF6F0] px-2 py-1">
                    <CalendarCheck size={14} color={STITCH_COLORS.primary} />
                    <Text className="text-[12px] font-medium leading-[16px] text-[#226B4D]">
                      Từ lịch trình
                    </Text>
                  </View>
                </View>
                <Text className="text-[18px] font-semibold leading-[24px] text-[#24312B]">
                  {getMealTitle(meal)}
                </Text>
                <Text className="text-[14px] leading-[20px] text-[#667085]">
                  Thực tế đã ghi: {getMealWeightDisplay(meal)} ·{' '}
                  {Math.round(meal.meal_kcal ?? 0)} kcal
                </Text>
              </View>

              <View className="gap-1 rounded-[14px] border border-[#226B4D]/20 bg-[#EEF6F0] p-4">
                <Text className="text-[12px] font-semibold leading-[16px] text-[#226B4D]">
                  Quy tắc bản ghi từ lịch trình
                </Text>
                <Text className="text-[13px] leading-[18px] text-[#226B4D]">
                  Để chỉnh lại khẩu phần món liên kết kế hoạch, hãy dùng thao
                  tác Ghi nhận lại (xác nhận xóa bản cũ, mở lại bữa nếu đang
                  đóng rồi nhập lại ở luồng kế hoạch).
                </Text>
              </View>
            </>
          )}

          {error ? (
            <View className="rounded-[14px] border border-[#B42318]/25 bg-[#FDECEC] px-4 py-3">
              <Text className="text-[13px] leading-[18px] text-[#B42318]">
                {error}
              </Text>
            </View>
          ) : null}
        </ScrollView>

        {/* Hành động đáy */}
        {!isPlanRecord ? (
          <View className="border-t border-[#E3E7E3] bg-white p-4">
            <View className="flex-row gap-2">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Xóa bản ghi"
                disabled={busy}
                onPress={() => setConfirmMode('delete')}
                className="min-h-[44px] flex-1 items-center justify-center rounded-[14px] bg-[#FDECEC] px-2 active:opacity-80"
              >
                <Text className="text-[15px] font-semibold leading-[20px] text-[#B42318]">
                  Xóa bản ghi
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Lưu thay đổi"
                disabled={busy}
                onPress={() => {
                  handleSaveFreeChanges();
                }}
                className="min-h-[44px] flex-1 flex-row items-center justify-center gap-1 rounded-[14px] bg-[#226B4D] px-2 active:bg-[#18573D]"
              >
                {busy ? (
                  <ActivityIndicator
                    color={STITCH_COLORS.onPrimary}
                    size="small"
                  />
                ) : null}
                <Text className="text-[15px] font-semibold leading-[20px] text-white">
                  Lưu thay đổi
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View className="border-t border-[#E3E7E3] bg-white p-4">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ghi nhận lại"
              disabled={busy}
              onPress={() => setConfirmMode('relog')}
              className="min-h-[44px] flex-row items-center justify-center gap-1 rounded-[14px] bg-[#226B4D] px-4 active:bg-[#18573D]"
            >
              <RotateCcw size={16} color={STITCH_COLORS.onPrimary} />
              <Text className="text-[15px] font-semibold leading-[20px] text-white">
                Ghi nhận lại
              </Text>
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>

      {/* Modal xác nhận xóa hoặc ghi nhận lại */}
      <ConfirmDialog
        visible={confirmMode !== null}
        title={
          confirmMode === 'relog'
            ? 'Ghi nhận lại món kế hoạch?'
            : 'Xóa bản ghi này?'
        }
        description={
          confirmMode === 'relog'
            ? 'Hệ thống sẽ xóa bản ghi cũ, mở lại bữa nếu đang đóng và đưa bạn về luồng kế hoạch để nhập lại.'
            : 'Bản ghi sẽ bị xóa khỏi Nhật ký. Thao tác xóa món không tự động mở lại bữa trong Lịch trình.'
        }
        cancelLabel="Giữ lại"
        confirmLabel={confirmMode === 'relog' ? 'Tiếp tục' : 'Xóa bản ghi'}
        confirmVariant={confirmMode === 'relog' ? 'primary' : 'danger'}
        loading={busy}
        dismissOnBackdrop={!busy}
        onCancel={() => {
          if (!busy) setConfirmMode(null);
        }}
        onConfirm={() => {
          if (confirmMode === 'relog') handleConfirmRelog();
          else handleConfirmDelete();
        }}
      />
    </Screen>
  );
}
