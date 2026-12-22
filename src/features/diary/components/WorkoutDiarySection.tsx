import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import ArrowUpRight from 'lucide-react-native/icons/arrow-up-right';
import CalendarCheck from 'lucide-react-native/icons/calendar-check';
import Dumbbell from 'lucide-react-native/icons/dumbbell';
import Library from 'lucide-react-native/icons/library';
import Plus from 'lucide-react-native/icons/plus';
import { ConfirmDialog } from '../../../components';
import type { PlanWorkoutStateResponse } from '../../../core/services/nutrition.service';
import {
  workoutService,
  type Workout,
} from '../../../core/services/workout.service';
import {
  STITCH_COLORS,
  findPlanLinkForWorkout,
  formatDateShortVN,
  formatNumberVN,
  getWorkoutDisplayTitle,
  translateDiaryError,
} from '../diary-helpers';

export function WorkoutDiarySection({
  date,
  today,
  workouts,
  workoutStates,
  totalWorkoutMinutes,
  totalBurnedKcal,
  loading,
  error,
  onOpenLogWorkout,
  onOpenLibrary,
  onOpenPlan,
  onWorkoutDeleted,
}: {
  date: string;
  today: string;
  workouts: Workout[];
  workoutStates: PlanWorkoutStateResponse[];
  totalWorkoutMinutes: number;
  totalBurnedKcal: number;
  loading: boolean;
  error: string | null;
  onOpenLogWorkout: () => void;
  onOpenLibrary: () => void;
  onOpenPlan?: (planDate?: string) => void;
  onWorkoutDeleted: () => void;
}) {
  const [selectedToDelete, setSelectedToDelete] = useState<Workout | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleConfirmDelete = async () => {
    if (!selectedToDelete || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await workoutService.deleteWorkout(selectedToDelete.id);
      setSelectedToDelete(null);
      onWorkoutDeleted();
    } catch (reason) {
      setSelectedToDelete(null);
      setDeleteError(
        translateDiaryError(
          reason,
          'Không thể xóa buổi tập. Vui lòng thử lại.',
        ),
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      {/* Thẻ tổng phút & calo ước tính */}
      <View className="gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md">
        <View className="flex-row items-center justify-between gap-ui-sm">
          <Text className="text-ui-titleMd text-[#24312B]">
            {date === today
              ? 'Tổng hoạt động hôm nay'
              : `Tổng hoạt động ${formatDateShortVN(date)}`}
          </Text>
          <View className="rounded-ui-round bg-[#EEF6F0] px-ui-sm py-ui-xs">
            <Text className="text-ui-labelSm text-[#226B4D]">Ước tính</Text>
          </View>
        </View>
        <View className="flex-row gap-ui-sm border-t border-[#E3E7E3] pt-ui-sm">
          <View className="flex-1">
            <Text className="text-ui-labelSm text-[#667085]">
              Tổng thời lượng
            </Text>
            <Text className="text-ui-headlineLg text-[#24312B]">
              {formatNumberVN(totalWorkoutMinutes)} phút
            </Text>
          </View>
          <View className="flex-1">
            <Text className="text-ui-labelSm text-[#667085]">
              Calo tiêu hao ước tính
            </Text>
            <Text className="text-ui-headlineLg text-[#226B4D]">
              {formatNumberVN(totalBurnedKcal)} kcal
            </Text>
          </View>
        </View>
      </View>

      {/* Hai nút hành động chính: Ghi buổi tập & Thư viện bài tập */}
      <View className="flex-row gap-ui-sm">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ghi buổi tập"
          onPress={onOpenLogWorkout}
          className="min-h-ui-minTouchTarget flex-1 flex-row items-center justify-center gap-ui-xs rounded-ui-md bg-[#226B4D] px-ui-sm py-ui-sm active:bg-[#18573D]"
        >
          <Plus size={16} color={STITCH_COLORS.onPrimary} />
          <Text className="text-ui-labelSm text-white">Ghi buổi tập</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Thư viện bài tập"
          onPress={onOpenLibrary}
          className="min-h-ui-minTouchTarget flex-1 flex-row items-center justify-center gap-ui-xs rounded-ui-md border border-[#E3E7E3] bg-white px-ui-sm py-ui-sm active:bg-[#EEF6F0]"
        >
          <Library size={16} color={STITCH_COLORS.primary} />
          <Text className="text-ui-labelSm text-[#24312B]">
            Thư viện bài tập
          </Text>
        </Pressable>
      </View>

      {deleteError ? (
        <View className="rounded-ui-md border border-[#B42318]/25 bg-[#FDECEC] px-ui-md py-3">
          <Text className="text-ui-bodySm text-[#B42318]">{deleteError}</Text>
        </View>
      ) : null}

      {/* Nội dung danh sách hoặc trạng thái trống */}
      {!loading && !error ? (
        workouts.length === 0 ? (
          <View className="items-center gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-lg">
            <View className="h-14 w-14 items-center justify-center rounded-ui-round bg-[#EEF6F0]">
              <Dumbbell size={28} color={STITCH_COLORS.primary} />
            </View>
            <Text className="text-center text-ui-headlineMd text-[#24312B]">
              Chưa ghi buổi tập nào
            </Text>
            <Text className="text-center text-ui-bodySm text-[#667085]">
              Ghi nhận buổi tập tự do hoặc chọn bài mẫu từ Thư viện bài tập.
            </Text>
          </View>
        ) : (
          <View className="gap-ui-sm">
            <Text className="text-ui-headlineMd text-[#24312B]">
              Buổi tập đã ghi nhận
            </Text>

            {workouts.map(workout => {
              const planLink = findPlanLinkForWorkout(workout, workoutStates);
              const title = getWorkoutDisplayTitle(workout, planLink);
              const kcalLabel = `${formatNumberVN(
                workout.burned_kcal ?? 0,
              )} kcal ước tính`;

              if (planLink) {
                return (
                  <View
                    key={workout.id}
                    className="gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md"
                  >
                    <View className="flex-row items-start justify-between gap-ui-sm">
                      <View className="min-w-0 flex-1">
                        <Text className="text-ui-titleMd text-[#24312B]">
                          {title}
                        </Text>
                        <Text className="text-ui-bodySm text-[#667085]">
                          {Math.round(workout.duration_minutes)} phút ·{' '}
                          {kcalLabel}
                        </Text>
                      </View>
                      <View className="shrink-0 flex-row items-center gap-ui-xs rounded-ui-round bg-[#EEF6F0] px-ui-sm py-ui-xs">
                        <CalendarCheck
                          size={14}
                          color={STITCH_COLORS.primary}
                        />
                        <Text className="text-ui-labelSm text-[#226B4D]">
                          Từ lịch trình
                        </Text>
                      </View>
                    </View>

                    <View className="flex-row items-center justify-between border-t border-[#E3E7E3] pt-ui-sm">
                      <Text className="flex-1 text-ui-bodySm text-[#667085]">
                        Liên kết kế hoạch tập luyện
                      </Text>
                      {onOpenPlan ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Mở buổi tập trong kế hoạch"
                          onPress={() => onOpenPlan(planLink.date || date)}
                          className="min-h-ui-minTouchTarget flex-row items-center gap-ui-xs px-ui-xs active:opacity-70"
                        >
                          <Text className="text-ui-labelSm text-[#226B4D]">
                            Mở buổi tập
                          </Text>
                          <ArrowUpRight
                            size={14}
                            color={STITCH_COLORS.primary}
                          />
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                );
              }

              return (
                <Pressable
                  key={workout.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Buổi tập tự do ${title}`}
                  onPress={() => setSelectedToDelete(workout)}
                  className="flex-row items-center justify-between gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md active:bg-[#F8FAF8]"
                >
                  <View className="min-w-0 flex-1">
                    <Text className="text-ui-titleMd text-[#24312B]">
                      {title}
                    </Text>
                    <Text className="text-ui-bodySm text-[#667085]">
                      {Math.round(workout.duration_minutes)} phút · {kcalLabel}
                    </Text>
                  </View>
                  <View className="shrink-0 rounded-ui-round border border-[#E3E7E3] bg-[#F8FAF8] px-ui-sm py-ui-xs">
                    <Text className="text-ui-labelSm text-[#667085]">
                      Tự do
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )
      ) : null}

      <ConfirmDialog
        visible={selectedToDelete !== null}
        title="Xóa buổi tập này?"
        description={
          selectedToDelete
            ? `${getWorkoutDisplayTitle(selectedToDelete)} (${Math.round(
                selectedToDelete.duration_minutes,
              )} phút) sẽ bị xóa khỏi Nhật ký tập.`
            : undefined
        }
        cancelLabel="Giữ lại"
        confirmLabel="Xóa buổi tập"
        confirmVariant="danger"
        loading={deleting}
        dismissOnBackdrop={!deleting}
        onCancel={() => {
          if (!deleting) setSelectedToDelete(null);
        }}
        onConfirm={() => {
          handleConfirmDelete();
        }}
      />
    </>
  );
}
