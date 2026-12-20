import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ChevronLeft, ChevronRight, Info } from 'lucide-react-native';
import Check from 'lucide-react-native/icons/check';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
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
  shiftIsoDate,
  todayIso,
} from '../diary-helpers';

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim().replace(',', '.');
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

export function ManualFoodScreen({
  initialDate,
  initialMealType,
  onBack,
  onLogged,
}: {
  initialDate: string;
  initialMealType: MealType;
  onBack: () => void;
  onLogged: (loggedDate: string) => void;
}) {
  const today = todayIso();
  const [name, setName] = useState('');
  const [kcalText, setKcalText] = useState('');
  const [gramText, setGramText] = useState('');
  const [proteinText, setProteinText] = useState('');
  const [carbsText, setCarbsText] = useState('');
  const [fatText, setFatText] = useState('');
  const [logDate, setLogDate] = useState(
    initialDate > today ? today : initialDate,
  );
  const [mealType, setMealType] = useState<MealType>(initialMealType);
  const [mealPickerOpen, setMealPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canGoNextDate = logDate < today;

  const handleSave = async () => {
    if (saving) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Vui lòng nhập tên món ăn.');
      return;
    }
    const kcal = parseOptionalNumber(kcalText);
    if (kcal === null) {
      setError('Vui lòng nhập số calo hợp lệ.');
      return;
    }
    const weightG = parseOptionalNumber(gramText);
    const proteinG = parseOptionalNumber(proteinText);
    const carbsG = parseOptionalNumber(carbsText);
    const fatG = parseOptionalNumber(fatText);

    setSaving(true);
    setError(null);
    try {
      await nutritionService.createMeal({
        date: logDate,
        meal_type: mealType,
        items: [
          {
            food_name_vi: trimmedName,
            estimated_kcal: Math.round(kcal),
            weight_g: weightG !== null && weightG > 0 ? weightG : null,
            amount_unit: weightG !== null && weightG > 0 ? 'g' : undefined,
            protein_g: proteinG,
            carbs_g: carbsG,
            fat_g: fatG,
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
          : 'Không thể lưu món ăn. Vui lòng thử lại.',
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
      {/* Header */}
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
          Nhập thủ công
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
          {/* Banner thông báo phạm vi cá nhân */}
          <View className="flex-row items-start gap-2 rounded-[14px] border border-[#226B4D]/20 bg-[#EEF6F0] px-4 py-2">
            <View className="mt-1">
              <Info size={16} color={STITCH_COLORS.primary} />
            </View>
            <Text className="flex-1 text-[13px] leading-[18px] text-[#226B4D]">
              Chỉ ghi nhận vào Nhật ký cá nhân của bạn, không tạo món mới vào
              danh mục công khai.
            </Text>
          </View>

          {/* Thông tin bắt buộc & gram nếu biết */}
          <View className="gap-4 rounded-[18px] border border-[#E3E7E3] bg-white p-4">
            <View className="gap-1">
              <Text className="text-[12px] font-medium leading-[16px] text-[#24312B]">
                Tên món ăn *
              </Text>
              <TextInput
                value={name}
                onChangeText={value => {
                  setName(value);
                  setError(null);
                }}
                placeholder="Ví dụ: Bún chả tự làm"
                placeholderTextColor={STITCH_COLORS.mutedText}
                accessibilityLabel="Tên món ăn"
                className="min-h-[44px] rounded-[14px] border border-[#E3E7E3] bg-white px-4 py-2 text-[14px] leading-[20px] text-[#24312B]"
              />
            </View>

            <View className="flex-row gap-2">
              <View className="flex-1 gap-1">
                <Text className="text-[12px] font-medium leading-[16px] text-[#24312B]">
                  Calo (kcal) *
                </Text>
                <TextInput
                  value={kcalText}
                  onChangeText={value => {
                    setKcalText(value);
                    setError(null);
                  }}
                  keyboardType="numeric"
                  placeholder="Ví dụ: 420"
                  placeholderTextColor={STITCH_COLORS.mutedText}
                  accessibilityLabel="Calo (kcal)"
                  className="min-h-[44px] rounded-[14px] border border-[#E3E7E3] bg-white px-4 py-2 text-[14px] leading-[20px] text-[#24312B]"
                />
              </View>
              <View className="flex-1 gap-1">
                <Text className="text-[12px] font-medium leading-[16px] text-[#24312B]">
                  Gram (nếu biết)
                </Text>
                <TextInput
                  value={gramText}
                  onChangeText={setGramText}
                  keyboardType="decimal-pad"
                  placeholder="Để trống nếu —"
                  placeholderTextColor={STITCH_COLORS.mutedText}
                  accessibilityLabel="Gram (nếu biết)"
                  className="min-h-[44px] rounded-[14px] border border-[#E3E7E3] bg-white px-4 py-2 text-[14px] leading-[20px] text-[#24312B]"
                />
              </View>
            </View>
          </View>

          {/* Đạm, tinh bột, chất béo tùy chọn */}
          <View className="gap-2 rounded-[18px] border border-[#E3E7E3] bg-white p-4">
            <View>
              <Text className="text-[16px] font-semibold leading-[22px] text-[#24312B]">
                Dinh dưỡng bổ sung (tùy chọn)
              </Text>
              <Text className="text-[13px] leading-[18px] text-[#667085]">
                Phần chưa biết có thể bỏ trống và sẽ hiển thị là —.
              </Text>
            </View>
            <View className="flex-row gap-2">
              <View className="flex-1 gap-1">
                <Text className="text-[12px] font-medium leading-[16px] text-[#667085]">
                  Đạm (g)
                </Text>
                <TextInput
                  value={proteinText}
                  onChangeText={setProteinText}
                  keyboardType="decimal-pad"
                  placeholder="—"
                  placeholderTextColor={STITCH_COLORS.mutedText}
                  accessibilityLabel="Đạm (g)"
                  className="min-h-[44px] rounded-[14px] border border-[#E3E7E3] bg-white px-2 py-2 text-[14px] leading-[20px] text-[#24312B]"
                />
              </View>
              <View className="flex-1 gap-1">
                <Text className="text-[12px] font-medium leading-[16px] text-[#667085]">
                  Tinh bột (g)
                </Text>
                <TextInput
                  value={carbsText}
                  onChangeText={setCarbsText}
                  keyboardType="decimal-pad"
                  placeholder="—"
                  placeholderTextColor={STITCH_COLORS.mutedText}
                  accessibilityLabel="Tinh bột (g)"
                  className="min-h-[44px] rounded-[14px] border border-[#E3E7E3] bg-white px-2 py-2 text-[14px] leading-[20px] text-[#24312B]"
                />
              </View>
              <View className="flex-1 gap-1">
                <Text className="text-[12px] font-medium leading-[16px] text-[#667085]">
                  Béo (g)
                </Text>
                <TextInput
                  value={fatText}
                  onChangeText={setFatText}
                  keyboardType="decimal-pad"
                  placeholder="—"
                  placeholderTextColor={STITCH_COLORS.mutedText}
                  accessibilityLabel="Béo (g)"
                  className="min-h-[44px] rounded-[14px] border border-[#E3E7E3] bg-white px-2 py-2 text-[14px] leading-[20px] text-[#24312B]"
                />
              </View>
            </View>
          </View>

          {/* Ngày và bữa */}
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

            <View className="flex-row items-center justify-between gap-2">
              <Text className="text-[12px] font-medium leading-[16px] text-[#667085]">
                Bữa ăn
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Chọn bữa ăn"
                onPress={() => setMealPickerOpen(true)}
                className="min-h-[44px] flex-row items-center gap-2 rounded-[8px] border border-[#E3E7E3] bg-[#F8FAF8] px-4 active:bg-[#EEF6F0]"
              >
                <Text className="text-[13px] font-medium leading-[18px] text-[#24312B]">
                  {MEAL_SHORT_LABELS[mealType]}
                </Text>
                <ChevronDown size={16} color={STITCH_COLORS.mutedText} />
              </Pressable>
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

        {/* Nút Lưu cố định ở đáy */}
        <View className="border-t border-[#E3E7E3] bg-white p-4">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Lưu vào Nhật ký"
            disabled={saving}
            onPress={() => {
              handleSave();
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
              Lưu vào Nhật ký
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {/* Modal chọn bữa */}
      <Modal
        visible={mealPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMealPickerOpen(false)}
      >
        <Pressable
          onPress={() => setMealPickerOpen(false)}
          className="flex-1 justify-end bg-[#24312B]/40"
        >
          <View className="rounded-t-[18px] border-t border-[#E3E7E3] bg-white px-4 pb-8 pt-4">
            <Text className="mb-3 text-[18px] font-semibold text-[#24312B]">
              Chọn bữa ăn
            </Text>
            <View className="gap-2">
              {MEAL_ORDER.map(type => {
                const active = mealType === type;
                return (
                  <Pressable
                    key={type}
                    accessibilityRole="button"
                    onPress={() => {
                      setMealType(type);
                      setMealPickerOpen(false);
                    }}
                    className={`min-h-[44px] flex-row items-center justify-between rounded-[14px] border px-4 ${
                      active
                        ? 'border-[#226B4D] bg-[#EEF6F0]'
                        : 'border-[#E3E7E3] bg-[#F8FAF8]'
                    }`}
                  >
                    <Text
                      className={`text-[14px] font-semibold ${
                        active ? 'text-[#226B4D]' : 'text-[#24312B]'
                      }`}
                    >
                      {MEAL_SHORT_LABELS[type]}
                    </Text>
                    {active ? (
                      <Check size={16} color={STITCH_COLORS.primary} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Pressable>
      </Modal>
    </Screen>
  );
}
