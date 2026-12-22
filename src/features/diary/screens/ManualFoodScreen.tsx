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
import { Info } from 'lucide-react-native';
import Check from 'lucide-react-native/icons/check';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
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
  parseStrictInteger,
  parseStrictNumber,
  todayIso,
  translateDiaryError,
} from '../diary-helpers';

function validateOptionalMacro(
  raw: string,
  label: string,
): { ok: true; value: number | null } | { ok: false; message: string } {
  if (!raw.trim()) return { ok: true, value: null };
  const parsed = parseStrictNumber(raw, { min: 0, max: 5000 });
  if (!parsed.ok) {
    return {
      ok: false,
      message:
        parsed.reason === 'range'
          ? `${label} phải từ 0 đến 5.000g.`
          : `${label} phải là số không âm hợp lệ.`,
    };
  }
  return { ok: true, value: Math.round(parsed.value * 10) / 10 };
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

  const handleSave = async () => {
    if (saving) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Vui lòng nhập tên món ăn.');
      return;
    }

    const parsedKcal = parseStrictInteger(kcalText, { min: 0, max: 20000 });
    if (!parsedKcal.ok) {
      if (parsedKcal.reason === 'empty') {
        setError('Vui lòng nhập số calo của món ăn.');
      } else if (parsedKcal.reason === 'decimal') {
        setError(
          'Calo (kcal) vui lòng nhập số nguyên không âm, không nhập số thập phân.',
        );
      } else if (parsedKcal.reason === 'range') {
        setError('Calo (kcal) phải nằm trong khoảng từ 0 đến 20.000 kcal.');
      } else {
        setError('Vui lòng nhập số calo hợp lệ (ví dụ: 420).');
      }
      return;
    }

    let weightG: number | null = null;
    if (gramText.trim()) {
      const parsedGram = parseStrictNumber(gramText, {
        min: 0.1,
        max: 10000,
        allowZero: false,
      });
      if (!parsedGram.ok) {
        setError(
          parsedGram.reason === 'range'
            ? 'Khối lượng (gram) phải lớn hơn 0 và tối đa 10.000g.'
            : 'Khối lượng (gram) phải là số hợp lệ.',
        );
        return;
      }
      weightG = Math.round(parsedGram.value * 10) / 10;
    }

    const proteinCheck = validateOptionalMacro(proteinText, 'Đạm (g)');
    if (!proteinCheck.ok) {
      setError(proteinCheck.message);
      return;
    }
    const carbsCheck = validateOptionalMacro(carbsText, 'Tinh bột (g)');
    if (!carbsCheck.ok) {
      setError(carbsCheck.message);
      return;
    }
    const fatCheck = validateOptionalMacro(fatText, 'Chất béo (g)');
    if (!fatCheck.ok) {
      setError(fatCheck.message);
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
            food_name_vi: trimmedName,
            estimated_kcal: parsedKcal.value,
            weight_g: weightG,
            amount_unit: weightG !== null ? 'g' : undefined,
            protein_g: proteinCheck.value,
            carbs_g: carbsCheck.value,
            fat_g: fatCheck.value,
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
          'Không thể lưu món ăn. Vui lòng thử lại.',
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
        title="Nhập thủ công"
        backLabel="Quay lại Tìm món"
        onBack={onBack}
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
          {/* Banner thông báo phạm vi cá nhân */}
          <View className="flex-row items-start gap-ui-sm rounded-ui-md border border-[#226B4D]/20 bg-[#EEF6F0] px-ui-md py-ui-sm">
            <View className="mt-ui-xs">
              <Info size={16} color={STITCH_COLORS.primary} />
            </View>
            <Text className="flex-1 text-ui-bodySm text-[#226B4D]">
              Chỉ ghi nhận vào Nhật ký cá nhân của bạn, không tạo món mới vào
              danh mục công khai.
            </Text>
          </View>

          {/* Thông tin bắt buộc & gram nếu biết */}
          <View className="gap-ui-md rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md">
            <View className="gap-ui-xs">
              <Text className="text-ui-labelSm text-[#24312B]">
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
                className="min-h-ui-minTouchTarget rounded-ui-md border border-[#E3E7E3] bg-white px-ui-md py-ui-sm text-ui-bodyMd text-[#24312B]"
              />
            </View>

            <View className="flex-row gap-ui-sm">
              <View className="flex-1 gap-ui-xs">
                <Text className="text-ui-labelSm text-[#24312B]">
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
                  className="min-h-ui-minTouchTarget rounded-ui-md border border-[#E3E7E3] bg-white px-ui-md py-ui-sm text-ui-bodyMd text-[#24312B]"
                />
              </View>
              <View className="flex-1 gap-ui-xs">
                <Text className="text-ui-labelSm text-[#24312B]">
                  Gram (nếu biết)
                </Text>
                <TextInput
                  value={gramText}
                  onChangeText={setGramText}
                  keyboardType="decimal-pad"
                  placeholder="Để trống nếu —"
                  placeholderTextColor={STITCH_COLORS.mutedText}
                  accessibilityLabel="Gram (nếu biết)"
                  className="min-h-ui-minTouchTarget rounded-ui-md border border-[#E3E7E3] bg-white px-ui-md py-ui-sm text-ui-bodyMd text-[#24312B]"
                />
              </View>
            </View>
          </View>

          {/* Đạm, tinh bột, chất béo tùy chọn */}
          <View className="gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md">
            <View>
              <Text className="text-ui-titleMd text-[#24312B]">
                Dinh dưỡng bổ sung (tùy chọn)
              </Text>
              <Text className="text-ui-bodySm text-[#667085]">
                Phần chưa biết có thể bỏ trống và sẽ hiển thị là —.
              </Text>
            </View>
            <View className="flex-row gap-ui-sm">
              <View className="flex-1 gap-ui-xs">
                <Text className="text-ui-labelSm text-[#667085]">Đạm (g)</Text>
                <TextInput
                  value={proteinText}
                  onChangeText={setProteinText}
                  keyboardType="decimal-pad"
                  placeholder="—"
                  placeholderTextColor={STITCH_COLORS.mutedText}
                  accessibilityLabel="Đạm (g)"
                  className="min-h-ui-minTouchTarget rounded-ui-md border border-[#E3E7E3] bg-white px-ui-sm py-ui-sm text-ui-bodyMd text-[#24312B]"
                />
              </View>
              <View className="flex-1 gap-ui-xs">
                <Text className="text-ui-labelSm text-[#667085]">
                  Tinh bột (g)
                </Text>
                <TextInput
                  value={carbsText}
                  onChangeText={setCarbsText}
                  keyboardType="decimal-pad"
                  placeholder="—"
                  placeholderTextColor={STITCH_COLORS.mutedText}
                  accessibilityLabel="Tinh bột (g)"
                  className="min-h-ui-minTouchTarget rounded-ui-md border border-[#E3E7E3] bg-white px-ui-sm py-ui-sm text-ui-bodyMd text-[#24312B]"
                />
              </View>
              <View className="flex-1 gap-ui-xs">
                <Text className="text-ui-labelSm text-[#667085]">Béo (g)</Text>
                <TextInput
                  value={fatText}
                  onChangeText={setFatText}
                  keyboardType="decimal-pad"
                  placeholder="—"
                  placeholderTextColor={STITCH_COLORS.mutedText}
                  accessibilityLabel="Béo (g)"
                  className="min-h-ui-minTouchTarget rounded-ui-md border border-[#E3E7E3] bg-white px-ui-sm py-ui-sm text-ui-bodyMd text-[#24312B]"
                />
              </View>
            </View>
          </View>

          {/* Ngày và bữa */}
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

            <View className="flex-row items-center justify-between gap-ui-sm">
              <Text className="text-ui-labelSm text-[#667085]">Bữa ăn</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Chọn bữa ăn"
                onPress={() => setMealPickerOpen(true)}
                className="min-h-ui-minTouchTarget flex-row items-center gap-ui-sm rounded-ui-sm border border-[#E3E7E3] bg-[#F8FAF8] px-ui-md active:bg-[#EEF6F0]"
              >
                <Text className="text-ui-bodySm font-medium text-[#24312B]">
                  {MEAL_SHORT_LABELS[mealType]}
                </Text>
                <ChevronDown size={16} color={STITCH_COLORS.mutedText} />
              </Pressable>
            </View>
          </View>

          {error ? (
            <View className="rounded-ui-md border border-[#B42318]/25 bg-[#FDECEC] px-ui-md py-3">
              <Text className="text-ui-bodySm text-[#B42318]">{error}</Text>
            </View>
          ) : null}
        </ScrollView>

        {/* Nút Lưu cố định ở đáy */}
        <View className="border-t border-[#E3E7E3] bg-white p-ui-md">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Lưu vào Nhật ký"
            disabled={saving}
            onPress={() => {
              handleSave();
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
            <Text className="text-ui-labelLg text-white">Lưu vào Nhật ký</Text>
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
          <View className="rounded-t-ui-lg border-t border-[#E3E7E3] bg-white px-ui-md pb-ui-xl pt-ui-md">
            <Text className="mb-3 text-ui-headlineMd text-[#24312B]">
              Chọn bữa ăn
            </Text>
            <View className="gap-ui-sm">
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
                    className={`min-h-ui-minTouchTarget flex-row items-center justify-between rounded-ui-md border px-ui-md ${
                      active
                        ? 'border-[#226B4D] bg-[#EEF6F0]'
                        : 'border-[#E3E7E3] bg-[#F8FAF8]'
                    }`}
                  >
                    <Text
                      className={`text-ui-bodyMd font-semibold ${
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
