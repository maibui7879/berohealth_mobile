import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import ExternalLink from 'lucide-react-native/icons/external-link';
import Play from 'lucide-react-native/icons/play';
import Plus from 'lucide-react-native/icons/plus';
import VideoOff from 'lucide-react-native/icons/video-off';
import { Screen, YouTubePlayer } from '../../../components';
import { workoutService } from '../../../core/services/workout.service';
import { getYouTubeVideoId } from '../../../core/utils/youtube';
import { DiaryHeader } from '../components';
import {
  STITCH_COLORS,
  normalizeExerciseTemplate,
  type NormalizedExerciseTemplate,
} from '../diary-helpers';

export function WorkoutTemplateDetailScreen({
  template,
  onBack,
  onLogWorkout,
}: {
  template: NormalizedExerciseTemplate;
  onBack: () => void;
  onLogWorkout: (resolved: NormalizedExerciseTemplate) => void;
}) {
  const [detail, setDetail] = useState<NormalizedExerciseTemplate>(template);
  const [videoError, setVideoError] = useState<string | null>(null);
  const hasYouTubeVideo = getYouTubeVideoId(detail.demoVideoUrl) !== null;

  useEffect(() => {
    setDetail(template);
    if (!template.code) return;
    const controller = new AbortController();
    workoutService
      .getTemplate(template.code, controller.signal)
      .then(fresh => {
        if (!controller.signal.aborted && fresh) {
          setDetail(normalizeExerciseTemplate(fresh));
        }
      })
      .catch(() => {
        // Giữ dữ liệu đã có từ danh sách thư viện nếu làm mới lỗi
      });
    return () => controller.abort();
  }, [template]);

  const handleOpenVideo = async () => {
    if (!detail.demoVideoUrl) return;
    setVideoError(null);
    try {
      const supported = await Linking.canOpenURL(detail.demoVideoUrl);
      if (supported) {
        await Linking.openURL(detail.demoVideoUrl);
      } else {
        setVideoError('Không thể mở liên kết video trên thiết bị này.');
      }
    } catch {
      setVideoError('Không thể mở liên kết video. Vui lòng thử lại.');
    }
  };

  return (
    <Screen
      edges={['top', 'bottom']}
      style={{ backgroundColor: STITCH_COLORS.background }}
    >
      <DiaryHeader
        title="Chi tiết bài mẫu"
        backLabel="Quay lại Thư viện bài tập"
        onBack={onBack}
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="p-ui-md pb-ui-lg gap-ui-md"
        showsVerticalScrollIndicator={false}
      >
        {/* Thông tin thực sự có của bài mẫu */}
        <View className="gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md">
          <View className="flex-row items-center gap-ui-xs">
            <View className="rounded-ui-round bg-[#EEF6F0] px-ui-sm py-ui-xs">
              <Text className="text-ui-labelSm text-[#226B4D]">
                {detail.activityLabel}
              </Text>
            </View>
          </View>
          <Text className="text-ui-headlineMd text-[#24312B]">
            {detail.nameVi}
          </Text>

          <View className="flex-row gap-ui-sm border-t border-[#E3E7E3] pt-ui-sm">
            <View className="flex-1">
              <Text className="text-ui-labelSm text-[#667085]">Nhóm cơ</Text>
              <Text className="text-ui-titleMd text-[#24312B]">
                {detail.muscleGroupsLabel}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-ui-labelSm text-[#667085]">Độ khó</Text>
              <Text className="text-ui-titleMd text-[#24312B]">
                {detail.difficultyLabel}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-ui-labelSm text-[#667085]">Mặc định</Text>
              <Text className="text-ui-titleMd text-[#24312B]">
                {detail.defaultDurationMinutes !== null
                  ? `${detail.defaultDurationMinutes} phút`
                  : '—'}
              </Text>
            </View>
          </View>
        </View>

        {/* Video hướng dẫn */}
        <View className="gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md">
          <Text className="text-ui-titleMd text-[#24312B]">
            Video hướng dẫn
          </Text>

          {detail.demoVideoUrl ? (
            hasYouTubeVideo ? (
              <>
                <YouTubePlayer
                  url={detail.demoVideoUrl}
                  title={detail.nameVi}
                  onOpenExternal={handleOpenVideo}
                />
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={`Mở video kỹ thuật ${detail.nameVi} trên YouTube`}
                  onPress={() => {
                    handleOpenVideo();
                  }}
                  className="min-h-ui-minTouchTarget flex-row items-center justify-between gap-ui-sm rounded-ui-md border border-[#226B4D]/20 bg-[#EEF6F0] p-ui-md active:opacity-80"
                >
                  <View className="min-w-0 flex-1">
                    <Text
                      numberOfLines={1}
                      className="text-ui-labelLg text-[#226B4D]"
                    >
                      Video kỹ thuật {detail.activityLabel.toLowerCase()}
                    </Text>
                    <Text className="text-ui-bodySm text-[#226B4D]">
                      {detail.demoVideoDuration
                        ? `${detail.demoVideoDuration} · Mở trên YouTube`
                        : 'Mở trên YouTube'}
                    </Text>
                  </View>
                  <ExternalLink size={16} color={STITCH_COLORS.primary} />
                </Pressable>
              </>
            ) : (
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`Mở video kỹ thuật ${detail.nameVi}`}
                onPress={() => {
                  handleOpenVideo();
                }}
                className="flex-row items-center justify-between gap-ui-sm rounded-ui-md border border-[#226B4D]/20 bg-[#EEF6F0] p-ui-md active:opacity-80"
              >
                <View className="min-w-0 flex-1 flex-row items-center gap-ui-sm">
                  <View className="h-10 w-10 shrink-0 items-center justify-center rounded-ui-round bg-[#226B4D]">
                    <Play size={16} color={STITCH_COLORS.onPrimary} />
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text
                      numberOfLines={1}
                      className="text-ui-labelLg text-[#226B4D]"
                    >
                      Video kỹ thuật {detail.activityLabel.toLowerCase()}
                    </Text>
                    <Text className="text-ui-bodySm text-[#226B4D]">
                      {detail.demoVideoDuration
                        ? `${detail.demoVideoDuration} · Liên kết từ thư viện`
                        : 'Liên kết từ thư viện'}
                    </Text>
                  </View>
                </View>
                <ExternalLink size={16} color={STITCH_COLORS.primary} />
              </Pressable>
            )
          ) : (
            <View className="flex-row items-center gap-ui-sm rounded-ui-md border border-[#E3E7E3] bg-[#F8FAF8] px-ui-md py-ui-sm">
              <VideoOff size={16} color={STITCH_COLORS.mutedText} />
              <Text className="flex-1 text-ui-bodySm text-[#667085]">
                Bài mẫu này chưa có video hướng dẫn.
              </Text>
            </View>
          )}

          {videoError ? (
            <Text className="text-ui-bodySm text-[#B42318]">{videoError}</Text>
          ) : null}
        </View>
      </ScrollView>

      {/* Nút Ghi buổi tập mở T04 */}
      <View className="border-t border-[#E3E7E3] bg-white p-ui-md">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ghi buổi tập"
          onPress={() => onLogWorkout(detail)}
          className="min-h-ui-minTouchTarget flex-row items-center justify-center gap-ui-xs rounded-ui-md bg-[#226B4D] px-ui-md py-ui-sm active:bg-[#18573D]"
        >
          <Plus size={16} color={STITCH_COLORS.onPrimary} />
          <Text className="text-ui-labelLg text-white">Ghi buổi tập</Text>
        </Pressable>
      </View>
    </Screen>
  );
}
