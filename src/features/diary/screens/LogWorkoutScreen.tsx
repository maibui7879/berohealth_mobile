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
  workoutService,
  type ActivityType,
} from '../../../core/services/workout.service';
import { DiaryDateStepper, DiaryHeader } from '../components';
import {
  STITCH_COLORS,
  WORKOUT_ACTIVITY_ORDER,
  WORKOUT_LABELS,
  formatActivityLabel,
  parseStrictInteger,
  todayIso,
  translateDiaryError,
  type NormalizedExerciseTemplate,
} from '../diary-helpers';

export function LogWorkoutScreen({
  initialDate,
  template,
  backLabel = 'Quay lại Nhật ký tập',
  onBack,
  onLogged,
}: {
  initialDate: string;
  template?: NormalizedExerciseTemplate | null;
  backLabel?: string;
  onBack: () => void;
  onLogged: (loggedDate: string) => void;
}) {
  const today = todayIso();
  const [activityType, setActivityType] = useState<ActivityType>(
    template?.activityType ?? 'RUNNING',
  );
  const [logDate, setLogDate] = useState(
    initialDate > today ? today : initialDate,
  );
  const [durationText, setDurationText] = useState(
    String(template?.defaultDurationMinutes ?? 30),
  );
  const [kcalText, setKcalText] = useState('');
  const [activityPickerOpen, setActivityPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const visibleError =
    error &&
    kcalText.trim() === '' &&
    (error.toLowerCase().includes('calo') ||
      error.toLowerCase().includes('burned_kcal'))
      ? null
      : error;

  const handleSave = async () => {
    if (saving) return;
    const durationCheck = parseStrictInteger(durationText, {
      min: 1,
      max: 1440,
    });
    if (!durationCheck.ok) {
      if (durationCheck.reason === 'empty') {
        setError('Vui lòng nhập thời lượng buổi tập (phút).');
      } else if (durationCheck.reason === 'decimal') {
        setError(
          'Thời lượng tập phải là số nguyên dương (tối thiểu 1 phút), không nhập số thập phân.',
        );
      } else if (durationCheck.reason === 'range') {
        setError('Thời lượng tập phải từ 1 đến 1.440 phút.');
      } else {
        setError('Thời lượng tập phải là số nguyên dương hợp lệ (ví dụ: 30).');
      }
      return;
    }

    if (logDate > today) {
      setError('Không thể ghi nhận buổi tập cho ngày tương lai.');
      return;
    }

    const kcalTrimmed = kcalText.trim();
    let burnedKcal: number | undefined;
    if (kcalTrimmed) {
      const kcalCheck = parseStrictInteger(kcalTrimmed, { min: 1, max: 10000 });
      if (!kcalCheck.ok) {
        if (kcalCheck.reason === 'decimal') {
          setError(
            'Calo ước tính phải là số nguyên dương (tối thiểu 1 kcal), không nhập số thập phân.',
          );
        } else if (kcalCheck.reason === 'range') {
          setError('Calo ước tính phải nằm trong khoảng từ 1 đến 10.000 kcal.');
        } else {
          setError(
            'Calo ước tính phải là số nguyên dương hợp lệ (ví dụ: 180).',
          );
        }
        return;
      }
      burnedKcal = kcalCheck.value;
    }

    setSaving(true);
    setError(null);
    try {
      await workoutService.createWorkout({
        activity_type: activityType,
        duration_minutes: durationCheck.value,
        ...(burnedKcal !== undefined ? { burned_kcal: burnedKcal } : {}),
        date: logDate,
        ...(template?.id ? { template_id: template.id } : {}),
      });
      onLogged(logDate);
    } catch (reason) {
      setError(
        translateDiaryError(
          reason,
          'Không thể lưu buổi tập. Vui lòng thử lại.',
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
        title="Ghi buổi tập tự do"
        backLabel={backLabel}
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
          {/* Thông tin buổi tập */}
          <View className="gap-ui-md rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md">
            {template ? (
              <View className="flex-row items-center justify-between gap-ui-sm">
                <Text className="text-ui-labelSm text-[#667085]">
                  Điền sẵn từ bài mẫu
                </Text>
                <View className="max-w-[60%] rounded-ui-round bg-[#EEF6F0] px-ui-sm py-ui-xs">
                  <Text
                    numberOfLines={1}
                    className="text-ui-labelSm text-[#226B4D]"
                  >
                    {template.nameVi}
                  </Text>
                </View>
              </View>
            ) : null}

            {/* Loại hoạt động */}
            <View className="gap-ui-xs">
              <Text className="text-ui-labelSm text-[#24312B]">
                Loại hoạt động
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Chọn loại hoạt động"
                onPress={() => setActivityPickerOpen(true)}
                className="min-h-ui-minTouchTarget flex-row items-center justify-between rounded-ui-md border border-[#E3E7E3] bg-white px-ui-md py-ui-sm active:bg-[#EEF6F0]"
              >
                <Text className="text-ui-bodyMd text-[#24312B]">
                  {formatActivityLabel(activityType)}
                </Text>
                <ChevronDown size={16} color={STITCH_COLORS.mutedText} />
              </Pressable>
            </View>

            {/* Ngày thực hiện */}
            <View className="gap-ui-xs">
              <Text className="text-ui-labelSm text-[#24312B]">
                Ngày thực hiện
              </Text>
              <View className="flex-row items-center justify-between rounded-ui-md border border-[#E3E7E3] bg-white px-ui-sm py-ui-xs">
                <Text className="px-ui-xs text-ui-bodySm text-[#667085]">
                  Chọn ngày
                </Text>
                <DiaryDateStepper
                  value={logDate}
                  maxDate={today}
                  onChange={setLogDate}
                />
              </View>
            </View>

            {/* Thời lượng & Calo ước tính */}
            <View className="flex-row gap-ui-sm">
              <View className="flex-1 gap-ui-xs">
                <Text className="text-ui-labelSm text-[#24312B]">
                  Thời lượng (phút)
                </Text>
                <TextInput
                  value={durationText}
                  onChangeText={value => {
                    setDurationText(value);
                    setError(null);
                  }}
                  keyboardType="numeric"
                  placeholder="30"
                  placeholderTextColor={STITCH_COLORS.mutedText}
                  accessibilityLabel="Thời lượng (phút)"
                  className="min-h-ui-minTouchTarget rounded-ui-md border border-[#E3E7E3] bg-white px-ui-md py-ui-sm text-ui-bodyMd text-[#24312B]"
                />
              </View>
              <View className="flex-1 gap-ui-xs">
                <Text className="text-ui-labelSm text-[#24312B]">
                  Calo ước tính (kcal)
                </Text>
                <TextInput
                  value={kcalText}
                  onChangeText={value => {
                    setKcalText(value);
                    setError(null);
                  }}
                  keyboardType="numeric"
                  placeholder="Tùy chọn"
                  placeholderTextColor={STITCH_COLORS.mutedText}
                  accessibilityLabel="Calo ước tính (kcal)"
                  className="min-h-ui-minTouchTarget rounded-ui-md border border-[#E3E7E3] bg-white px-ui-md py-ui-sm text-ui-bodyMd text-[#24312B]"
                />
              </View>
            </View>

            <Text className="text-ui-bodySm text-[#667085]">
              Không tự tính calo chính xác chỉ từ tên bài mẫu; bạn có thể nhập
              số ước tính nếu biết hoặc để trống.
            </Text>
          </View>

          {/* Quy tắc nghiệp vụ rõ ràng */}
          <View className="flex-row items-start gap-ui-sm rounded-ui-md border border-[#226B4D]/20 bg-[#EEF6F0] px-ui-md py-ui-sm">
            <View className="mt-ui-xs">
              <Info size={16} color={STITCH_COLORS.primary} />
            </View>
            <Text className="flex-1 text-ui-bodySm text-[#226B4D]">
              Buổi tập tự do chỉ lưu vào Nhật ký tập, không tự đánh dấu hoàn
              thành buổi tập trong Lịch trình dù trùng tên.
            </Text>
          </View>

          {visibleError ? (
            <View className="rounded-ui-md border border-[#B42318]/25 bg-[#FDECEC] px-ui-md py-3">
              <Text className="text-ui-bodySm text-[#B42318]">{visibleError}</Text>
            </View>
          ) : null}
        </ScrollView>

        {/* Nút Lưu cố định ở đáy */}
        <View className="border-t border-[#E3E7E3] bg-white p-ui-md">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Lưu buổi tập"
            disabled={saving}
            onPress={() => {
              handleSave();
            }}
            className={`min-h-ui-minTouchTarget flex-row items-center justify-center gap-ui-xs rounded-ui-md px-ui-md py-ui-sm ${
              saving ? 'bg-[#226B4D]/75' : 'bg-[#226B4D] active:bg-[#18573D]'
            }`}
          >
            {saving ? (
              <ActivityIndicator color={STITCH_COLORS.onPrimary} size="small" />
            ) : (
              <Check size={16} color={STITCH_COLORS.onPrimary} />
            )}
            <Text className="text-ui-labelLg text-white">
              {saving ? 'Đang lưu...' : 'Lưu buổi tập'}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {/* Modal chọn loại hoạt động */}
      <Modal
        visible={activityPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setActivityPickerOpen(false)}
      >
        <Pressable
          onPress={() => setActivityPickerOpen(false)}
          className="flex-1 justify-end bg-[#24312B]/40"
        >
          <View className="rounded-t-ui-lg border-t border-[#E3E7E3] bg-white px-ui-md pb-ui-xl pt-ui-md">
            <Text className="mb-3 text-ui-headlineMd text-[#24312B]">
              Chọn loại hoạt động
            </Text>
            <View className="gap-ui-sm">
              {WORKOUT_ACTIVITY_ORDER.map(type => {
                const active = activityType === type;
                return (
                  <Pressable
                    key={type}
                    accessibilityRole="button"
                    onPress={() => {
                      setActivityType(type);
                      setActivityPickerOpen(false);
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
                      {WORKOUT_LABELS[type] ?? type}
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
