import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import Inbox from 'lucide-react-native/icons/inbox';
import { Screen } from '../../../components';
import {
  workoutService,
  type ActivityType,
} from '../../../core/services/workout.service';
import { DiaryHeader } from '../components';
import {
  STITCH_COLORS,
  WORKOUT_ACTIVITY_ORDER,
  WORKOUT_LABELS,
  normalizeExerciseTemplate,
  translateDiaryError,
  type NormalizedExerciseTemplate,
} from '../diary-helpers';

type CategoryFilter = 'ALL' | ActivityType;

const FILTER_OPTIONS: Array<{ key: CategoryFilter; label: string }> = [
  { key: 'ALL', label: 'Tất cả' },
  ...WORKOUT_ACTIVITY_ORDER.map(type => ({
    key: type,
    label: WORKOUT_LABELS[type] ?? type,
  })),
];

export function WorkoutLibraryScreen({
  onBack,
  onSelectTemplate,
}: {
  onBack: () => void;
  onSelectTemplate: (template: NormalizedExerciseTemplate) => void;
}) {
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>('ALL');
  const [templates, setTemplates] = useState<NormalizedExerciseTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retrySeed, setRetrySeed] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    workoutService
      .listTemplates(
        selectedCategory === 'ALL' ? undefined : selectedCategory,
        controller.signal,
      )
      .then(results => {
        if (controller.signal.aborted) return;
        const normalized = Array.isArray(results)
          ? results
              .filter(item => item.is_active !== false)
              .map(normalizeExerciseTemplate)
          : [];
        setTemplates(normalized);
      })
      .catch(reason => {
        if (controller.signal.aborted) return;
        setError(
          translateDiaryError(
            reason,
            'Vui lòng kiểm tra kết nối mạng và thử lại.',
          ),
        );
        setTemplates([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [selectedCategory, retrySeed]);

  return (
    <Screen
      edges={['top', 'bottom']}
      style={{ backgroundColor: STITCH_COLORS.background }}
    >
      <DiaryHeader
        title="Thư viện bài tập"
        backLabel="Quay lại Nhật ký tập"
        onBack={onBack}
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="p-ui-md pb-ui-xl gap-ui-md"
        showsVerticalScrollIndicator={false}
      >
        {/* Bộ lọc loại bài tập được backend hỗ trợ */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-ui-xs pb-ui-xs"
        >
          {FILTER_OPTIONS.map(option => {
            const active = selectedCategory === option.key;
            return (
              <Pressable
                key={option.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setSelectedCategory(option.key)}
                className={`min-h-ui-minTouchTarget items-center justify-center rounded-ui-round px-ui-md ${
                  active
                    ? 'bg-[#226B4D]'
                    : 'border border-[#E3E7E3] bg-white active:bg-[#EEF6F0]'
                }`}
              >
                <Text
                  className={`text-ui-labelSm ${
                    active ? 'text-white' : 'text-[#24312B]'
                  }`}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Trạng thái Đang tải / Lỗi / Trống / Danh sách */}
        {loading ? (
          <View className="items-center gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-lg">
            <ActivityIndicator color={STITCH_COLORS.primary} />
            <Text className="text-center text-ui-bodyMd text-[#667085]">
              Đang tải thư viện bài tập...
            </Text>
          </View>
        ) : error ? (
          <View className="gap-ui-xs rounded-ui-lg border border-[#B42318]/25 bg-[#FDECEC] p-ui-md">
            <Text className="text-ui-titleMd text-[#B42318]">
              Không tải được thư viện bài tập
            </Text>
            <Text className="text-ui-bodySm text-[#B42318]">{error}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setRetrySeed(value => value + 1)}
              className="mt-ui-xs min-h-ui-minTouchTarget self-start justify-center rounded-ui-md border border-[#B42318]/30 bg-white px-ui-md active:opacity-80"
            >
              <Text className="text-ui-labelSm text-[#B42318]">Thử lại</Text>
            </Pressable>
          </View>
        ) : templates.length === 0 ? (
          <View className="items-center gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-lg">
            <Inbox size={28} color={STITCH_COLORS.mutedText} />
            <Text className="text-center text-ui-titleMd text-[#24312B]">
              Chưa có bài mẫu thuộc nhóm này
            </Text>
            <Text className="text-center text-ui-bodySm text-[#667085]">
              Hãy thử chọn loại hoạt động khác hoặc ghi buổi tập tự do.
            </Text>
          </View>
        ) : (
          <View className="gap-ui-sm">
            {templates.map(template => (
              <Pressable
                key={template.id || template.code}
                accessibilityRole="button"
                accessibilityLabel={`Xem chi tiết ${template.nameVi}`}
                onPress={() => onSelectTemplate(template)}
                className="flex-row items-center justify-between gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md active:border-[#226B4D]"
              >
                <View className="min-w-0 flex-1 gap-ui-xs">
                  <View className="flex-row items-center gap-ui-xs">
                    <View className="rounded-ui-round bg-[#EEF6F0] px-ui-sm py-ui-xs">
                      <Text className="text-ui-labelSm text-[#226B4D]">
                        {template.activityLabel}
                      </Text>
                    </View>
                    {template.difficultyLabel !== '—' ? (
                      <Text className="text-ui-labelSm text-[#667085]">
                        {template.difficultyLabel}
                      </Text>
                    ) : null}
                  </View>
                  <Text className="text-ui-titleMd text-[#24312B]">
                    {template.nameVi}
                  </Text>
                  <Text className="text-ui-bodySm text-[#667085]">
                    Nhóm cơ: {template.muscleGroupsLabel} · Mặc định:{' '}
                    {template.defaultDurationMinutes !== null
                      ? `${template.defaultDurationMinutes} phút`
                      : '—'}
                  </Text>
                </View>
                <ChevronRight size={20} color={STITCH_COLORS.mutedText} />
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
