import { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import Dumbbell from 'lucide-react-native/icons/dumbbell';
import ExternalLink from 'lucide-react-native/icons/external-link';
import PlayCircle from 'lucide-react-native/icons/play-circle';
import {
  Alert,
  Button,
  Card,
  ConfirmDialog,
  Screen,
  YouTubePlayer,
  colors,
} from '../../../components';
import type {
  NutritionPlan,
  NutritionPlanWorkout,
} from '../../../core/services/nutrition.service';
import { getYouTubeVideoId } from '../../../core/utils/youtube';
import { PlanBadge } from '../components/PlanDayCards';
import { usePlanWorkout } from '../hooks/usePlanWorkout';
import { amount, fullDate } from '../plan-display';
import { PlanWorkoutCheckInScreen } from './PlanWorkoutCheckInScreen';

function difficultyName(value?: string | null) {
  if (value === 'EASY') return 'Nhẹ';
  if (value === 'MEDIUM') return 'Trung bình';
  if (value === 'HARD') return 'Cao';
  return 'Chưa có dữ liệu';
}

function WorkoutFact({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-w-0 flex-1 gap-ui-xs">
      <Text className="text-ui-labelSm text-brand-mutedText">{label}</Text>
      <Text className="text-ui-bodyMd font-semibold text-brand-text">
        {value}
      </Text>
    </View>
  );
}

export function PlanWorkoutDetailScreen({
  plan,
  date,
  workout,
  workoutIndex,
  onBack,
  onChanged,
}: {
  plan: NutritionPlan;
  date: string;
  workout: NutritionPlanWorkout;
  workoutIndex: number;
  onBack: () => void;
  onChanged: () => void;
}) {
  const data = usePlanWorkout({ plan, date, workoutIndex, onChanged });
  const [reopenConfirmation, setReopenConfirmation] = useState(false);
  const [manualCheckIn, setManualCheckIn] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const hasYouTubeVideo = getYouTubeVideoId(workout.demo_video_url) !== null;
  const status = data.state?.status;
  const statusLabel = data.future
    ? 'Chưa đến ngày tập'
    : status === 'COMPLETED'
    ? 'Đã hoàn thành'
    : status === 'SKIPPED'
    ? 'Đã bỏ qua'
    : status === 'PLANNED'
    ? 'Chưa hoàn thành'
    : 'Chưa tải được trạng thái';
  const time = workout.start_time ?? workout.scheduled_time;
  const canReopen =
    data.canEdit && (status === 'COMPLETED' || status === 'SKIPPED');
  const canComplete = data.canEdit && status === 'PLANNED';

  const openVideo = async () => {
    if (!workout.demo_video_url) return;
    setVideoError(null);
    try {
      await Linking.openURL(workout.demo_video_url);
    } catch {
      setVideoError('Không thể mở liên kết video. Vui lòng thử lại.');
    }
  };

  if (manualCheckIn) {
    return (
      <PlanWorkoutCheckInScreen
        planId={plan.id}
        date={date}
        workoutIndex={workoutIndex}
        workout={workout}
        state={data.state ?? undefined}
        futureDay={data.future}
        onBack={() => setManualCheckIn(false)}
        onChanged={() => {
          data.reload();
          onChanged();
        }}
      />
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <View className="min-h-[60px] flex-row items-center gap-ui-sm border-b border-brand-border bg-brand-surface px-ui-md">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại kế hoạch"
          disabled={data.busy}
          onPress={onBack}
          className="w-ui-minTouchTarget h-ui-minTouchTarget items-center justify-center"
        >
          <ChevronLeft size={19} color={colors.text} />
        </Pressable>
        <Text className="flex-1 text-ui-titleMd text-brand-text">
          Chi tiết buổi tập
        </Text>
      </View>

      <ScrollView
        contentContainerClassName="p-ui-md gap-ui-md pb-ui-lg"
        showsVerticalScrollIndicator={false}
      >
        {data.loading ? (
          <Text className="text-ui-bodySm text-brand-mutedText">
            Đang tải trạng thái buổi tập…
          </Text>
        ) : null}
        {data.error ? (
          <View className="gap-ui-xs">
            <Alert tone="warning" message={data.error} />
            <Button
              size="small"
              variant="text"
              onPress={data.reload}
              disabled={data.busy}
            >
              Tải lại trạng thái
            </Button>
          </View>
        ) : null}

        <Card className="gap-ui-sm">
          <View className="flex-row flex-wrap items-center justify-between gap-ui-xs">
            <Text className="text-ui-labelSm text-brand-mutedText">
              {fullDate(date)}
              {time ? ` · ${time}` : ''}
            </Text>
            <PlanBadge
              label={statusLabel}
              positive={status === 'COMPLETED'}
              danger={status === 'SKIPPED'}
            />
          </View>
          <Text className="text-ui-titleMd text-brand-text">
            {workout.activity || workout.name || 'Buổi tập'}
          </Text>
          <View className="flex-row gap-ui-md border-t border-brand-border pt-ui-sm">
            <WorkoutFact
              label="Nhóm cơ"
              value={
                workout.muscle_groups?.length
                  ? workout.muscle_groups.join(', ')
                  : workout.activity_type || 'Chưa có dữ liệu'
              }
            />
            <WorkoutFact
              label="Thời lượng"
              value={amount(workout.duration_minutes, 'phút')}
            />
            <WorkoutFact
              label="Cường độ"
              value={difficultyName(workout.difficulty)}
            />
          </View>
          {workout.burned_kcal != null ? (
            <Text className="text-ui-labelSm text-brand-mutedText">
              Năng lượng dự kiến: {amount(workout.burned_kcal, 'kcal')}
            </Text>
          ) : null}
        </Card>

        <View className="flex-row items-center gap-ui-xs">
          <PlayCircle size={17} color={colors.primary} />
          <Text className="flex-1 text-ui-titleMd text-brand-text">
            Video hướng dẫn
          </Text>
          {workout.demo_video_url ? (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={
                hasYouTubeVideo
                  ? 'Mở video hướng dẫn trên YouTube'
                  : 'Mở video hướng dẫn'
              }
              onPress={openVideo}
              className="min-h-ui-minTouchTarget flex-row items-center gap-ui-xs px-ui-xs"
            >
              <Text className="text-ui-labelSm text-brand-primary">
                {hasYouTubeVideo ? 'Mở trên YouTube' : 'Mở video'}
              </Text>
              <ExternalLink size={14} color={colors.primary} />
            </Pressable>
          ) : null}
        </View>
        <Card className="gap-ui-sm">
          {workout.demo_video_url ? (
            hasYouTubeVideo ? (
              <>
                <YouTubePlayer
                  url={workout.demo_video_url}
                  title={workout.name || workout.activity || 'Buổi tập'}
                  onOpenExternal={openVideo}
                />
                <Text className="text-ui-labelSm text-brand-mutedText">
                  Video tham khảo · không tự ghi nhận hoàn thành
                </Text>
              </>
            ) : (
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Phát video hướng dẫn buổi tập"
                onPress={openVideo}
                className="min-h-ui-buttonLargeHeight flex-row items-center gap-ui-sm rounded-ui-md bg-brand-primaryTint px-ui-md"
              >
                <View className="w-ui-minTouchTarget h-ui-minTouchTarget items-center justify-center rounded-ui-round bg-brand-primary">
                  <PlayCircle size={21} color={colors.onPrimary} />
                </View>
                <View className="flex-1 gap-ui-xs">
                  <Text className="text-ui-labelLg text-brand-primary">
                    {workout.name ||
                      workout.activity ||
                      'Video bài tập mẫu'}
                  </Text>
                  <Text className="text-ui-labelSm text-brand-mutedText">
                    Video tham khảo · không tự ghi nhận hoàn thành
                  </Text>
                </View>
                <ExternalLink size={16} color={colors.primary} />
              </Pressable>
            )
          ) : (
            <Text className="text-ui-bodySm text-brand-mutedText">
              Kế hoạch này chưa có video hướng dẫn cho bài tập.
            </Text>
          )}
          {videoError ? <Alert tone="warning" message={videoError} /> : null}
          {workout.muscle_groups?.length ? (
            <Text className="text-ui-labelSm text-brand-mutedText">
              Nhóm vận động: {workout.muscle_groups.join(', ')}
            </Text>
          ) : null}
        </Card>

        <View className="flex-row items-center gap-ui-xs pt-ui-xs">
          <Dumbbell size={17} color={colors.primary} />
          <Text className="text-ui-titleMd text-brand-text">
            Ghi chú buổi tập
          </Text>
        </View>
        <Card>
          <Text className="text-ui-bodyMd text-brand-text">
            {workout.note ||
              'Kế hoạch chưa có ghi chú chi tiết cho buổi tập này.'}
          </Text>
        </Card>
      </ScrollView>

      <View className="gap-ui-sm border-t border-brand-border bg-brand-surface p-ui-md">
        {canComplete ? (
          <Button
            fullWidth
            variant="outline"
            disabled={data.busy}
            onPress={() => setManualCheckIn(true)}
          >
            Ghi nhận thời lượng thực tế
          </Button>
        ) : null}
        <Button
          fullWidth
          loading={data.busy}
          disabled={data.loading || (!canComplete && !canReopen)}
          variant={canReopen ? 'outline' : 'primary'}
          onPress={() => {
            if (canReopen) setReopenConfirmation(true);
            else data.complete();
          }}
        >
          {canReopen
            ? 'Mở lại buổi tập'
            : data.future
            ? 'Chưa đến ngày tập'
            : !data.canEdit
            ? 'Chỉ xem kế hoạch'
            : status === 'COMPLETED'
            ? 'Đã hoàn thành'
            : 'Hoàn thành buổi tập'}
        </Button>
      </View>

      <ConfirmDialog
        visible={reopenConfirmation}
        title="Mở lại buổi tập?"
        description="Backend sẽ gỡ lượt tập đã ghi khỏi Nhật ký và trừ lại năng lượng vận động trong ngày. Bạn có thể ghi nhận lại sau."
        confirmLabel="Mở lại buổi tập"
        loading={data.busy}
        dismissOnBackdrop={!data.busy}
        onCancel={() => {
          if (!data.busy) setReopenConfirmation(false);
        }}
        onConfirm={async () => {
          if (await data.reopen()) setReopenConfirmation(false);
        }}
      />
    </Screen>
  );
}
