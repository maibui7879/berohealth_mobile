import { BookOpen, Camera, CircleCheck, Info, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  PermissionsAndroid,
  Pressable,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { launchImageLibrary, type Asset } from 'react-native-image-picker';
import { FoodCameraScreen } from '../components/FoodCameraScreen';
import { colors } from '../../../components';
import {
  aiService,
  type AnalyzeFoodResult,
} from '../../../core/services/ai.service';
import {
  nutritionService,
  type MealType,
} from '../../../core/services/nutrition.service';
import type { DailyDashboard } from '../../../core/services/nutrition.service';

function todayIso() {
  const value = new Date();
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(value.getDate()).padStart(2, '0')}`;
}

function mealTypeForNow(): MealType {
  const hour = new Date().getHours();
  if (hour < 10) return 'BREAKFAST';
  if (hour < 14) return 'LUNCH';
  if (hour < 18) return 'SNACK';
  return 'DINNER';
}

const mealLabels: Record<MealType, string> = {
  BREAKFAST: 'Bữa sáng',
  LUNCH: 'Bữa trưa',
  DINNER: 'Bữa tối',
  SNACK: 'Bữa phụ',
  PRE_WORKOUT: 'Trước tập',
  POST_WORKOUT: 'Sau tập',
};

export function ScanScreen({
  onCameraVisibilityChange,
}: {
  onCameraVisibilityChange?: (visible: boolean) => void;
} = {}) {
  const [image, setImage] = useState<Asset | null>(null);
  const [result, setResult] = useState<AnalyzeFoodResult | null>(null);
  const [mealType, setMealType] = useState<MealType>(mealTypeForNow());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [dailySummary, setDailySummary] = useState<DailyDashboard | null>(null);
  const [showMealPicker, setShowMealPicker] = useState(false);
  const [cameraVisible, setCameraVisible] = useState(false);

  const hasWarning = Boolean(
    result && (!result.is_safe_for_user || result.warnings.length),
  );
  const warningText =
    result?.warnings?.filter(Boolean).join(' ') ||
    'AI chưa thể xác nhận món này an toàn với hồ sơ dị ứng của bạn.';
  const macroText = useMemo(
    () =>
      result
        ? [
            result.protein_g != null
              ? `Đạm ${Math.round(result.protein_g)}g`
              : null,
            result.carbs_g != null
              ? `Tinh bột ${Math.round(result.carbs_g)}g`
              : null,
            result.fat_g != null ? `Béo ${Math.round(result.fat_g)}g` : null,
          ]
            .filter(Boolean)
            .join(' · ')
        : '',
    [result],
  );

  const reset = () => {
    setImage(null);
    setResult(null);
    setError('');
    setSaved(false);
    setDailySummary(null);
    setLoading(false);
    setSaving(false);
  };

  const closeCamera = () => {
    setCameraVisible(false);
    onCameraVisibilityChange?.(false);
  };

  const analyze = async (asset: Asset | undefined) => {
    if (!asset?.uri) return;
    setImage(asset);
    setResult(null);
    setSaved(false);
    setError('');
    setLoading(true);
    try {
      setResult(
        await aiService.analyzeFood({
          imageUri: asset.uri,
          imageMimeType: asset.type,
          imageName: asset.fileName ?? undefined,
        }),
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Không thể phân tích ảnh món ăn.',
      );
    } finally {
      setLoading(false);
    }
  };

  const openCamera = async () => {
    setError('');
    try {
      if (Platform.OS === 'android') {
        const permission = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Cho phép truy cập camera',
            message: 'BeroHealth cần camera để chụp ảnh món ăn.',
            buttonNegative: 'Từ chối',
            buttonPositive: 'Cho phép',
          },
        );
        if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
          setError(
            permission === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN
              ? 'Quyền camera đã bị từ chối. Hãy bật quyền này trong Cài đặt ứng dụng.'
              : 'Cần cấp quyền camera để chụp ảnh món ăn.',
          );
          return;
        }
      }

      setCameraVisible(true);
      onCameraVisibilityChange?.(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể mở camera.');
    }
  };

  const pickFromGallery = async () => {
    setError('');
    try {
      const response = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 1600,
        maxHeight: 1600,
        selectionLimit: 1,
      });
      if (response.didCancel) return;
      if (response.errorCode) {
        setError(response.errorMessage ?? 'Không thể mở thư viện ảnh.');
        return;
      }
      await analyze(response.assets?.[0]);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Không thể mở thư viện ảnh.',
      );
    }
  };

  const saveMeal = async () => {
    if (!result || saving) return;
    setSaving(true);
    setError('');
    try {
      await nutritionService.createMeal({
        date: todayIso(),
        meal_type: mealType,
        items: [
          {
            food_name_vi: result.food_name_vi,
            food_name_en: result.food_name_en,
            estimated_kcal: Math.max(0, Number(result.estimated_kcal) || 0),
            is_allergen:
              !result.is_safe_for_user ||
              result.ingredients.some(item => item.is_allergen),
            warnings: result.warnings,
            weight_g: result.weight_g,
            protein_g: result.protein_g,
            carbs_g: result.carbs_g,
            fat_g: result.fat_g,
          },
        ],
      });
      setDailySummary(await nutritionService.getDailyDashboard(todayIso()));
      setSaved(true);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Không thể thêm món vào nhật ký.',
      );
    } finally {
      setSaving(false);
    }
  };

  if (cameraVisible) {
    return (
      <FoodCameraScreen
        onClose={closeCamera}
        onSelectFromGallery={() => {
          closeCamera();
          pickFromGallery();
        }}
        onCaptured={uri => {
          closeCamera();
          analyze({ uri, type: 'image/jpeg' });
        }}
      />
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-[#F8FAF8]"
      contentContainerStyle={{ padding: 20, paddingBottom: 36 }}
    >
      <View className="mb-6 flex-row items-center justify-between">
        <View>
          <Text className="text-[28px] font-bold text-[#24312B]">
            Quét món ăn
          </Text>
          <Text className="mt-1 text-[14px] text-[#717873]">
            Chụp ảnh để ước tính dinh dưỡng và kiểm tra dị ứng.
          </Text>
        </View>
        <View className="h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF4EE]">
          <BookOpen size={23} color={colors.primary} />
        </View>
      </View>
      {!image ? (
        <View className="rounded-3xl bg-white p-6">
          <View className="mb-5 items-center rounded-2xl border border-dashed border-[#BFD9CB] bg-[#F2F8F3] px-5 py-10">
            <Camera size={40} color={colors.primary} />
            <Text className="mt-3 text-center text-[17px] font-bold text-[#24312B]">
              Sẵn sàng nhận diện món ăn
            </Text>
            <Text className="mt-1 text-center text-[13px] leading-5 text-[#717873]">
              Ảnh rõ món ăn sẽ giúp AI ước tính khẩu phần và nguyên liệu tốt
              hơn.
            </Text>
          </View>
          <Pressable
            onPress={openCamera}
            className="mb-3 h-14 flex-row items-center justify-center rounded-2xl bg-[#348568] active:opacity-80"
          >
            <Camera size={20} color="white" />
            <Text className="ml-2 text-[16px] font-bold text-white">
              Chụp ảnh món ăn
            </Text>
          </Pressable>
          <Pressable
            onPress={pickFromGallery}
            className="h-14 flex-row items-center justify-center rounded-2xl border border-[#348568] bg-white active:opacity-80"
          >
            <BookOpen size={20} color={colors.primary} />
            <Text className="ml-2 text-[16px] font-bold text-[#286B53]">
              Chọn từ thư viện
            </Text>
          </Pressable>
          {error ? (
            <Text className="mt-3 text-center text-[13px] text-[#B4232D]">
              {error}
            </Text>
          ) : null}
        </View>
      ) : (
        <>
          <View className="overflow-hidden rounded-3xl bg-white">
            <Image
              source={{ uri: image.uri }}
              className="h-64 w-full"
              resizeMode="cover"
            />
            <Pressable
              onPress={reset}
              className="absolute right-3 top-3 h-10 w-10 items-center justify-center rounded-full bg-black/55"
            >
              <X size={20} color="white" />
            </Pressable>
          </View>
          {result ? (
            <View className="mt-4 rounded-3xl bg-white p-5">
              <View className="flex-row items-start justify-between">
                <View className="flex-1">
                  <Text className="text-[22px] font-bold text-[#24312B]">
                    {result.food_name_vi}
                  </Text>
                  <Text className="mt-1 text-[13px] text-[#717873]">
                    {result.weight_g
                      ? `${Math.round(result.weight_g)}g · `
                      : ''}
                    {result.food_name_en}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className="text-[24px] font-bold text-[#286B53]">
                    {Math.round(result.estimated_kcal)}{' '}
                    <Text className="text-[13px] font-medium">kcal</Text>
                  </Text>
                  {macroText ? (
                    <Text className="mt-1 text-[11px] text-[#717873]">
                      {macroText}
                    </Text>
                  ) : null}
                </View>
              </View>
              <View className="mt-5 flex-row items-center justify-between rounded-2xl bg-[#F4F7F4] px-4 py-3">
                <Text className="text-[13px] text-[#52605A]">Thêm vào</Text>
                <Pressable
                  onPress={() => setShowMealPicker(true)}
                  className="flex-row items-center active:opacity-70"
                >
                  <Text className="font-bold text-[#286B53]">
                    {mealLabels[mealType]}
                  </Text>
                  <Text className="ml-1 text-[#286B53]">⌄</Text>
                </Pressable>
              </View>
              {hasWarning ? (
                <View className="mt-4 rounded-2xl border border-[#F1C7A9] bg-[#FFF6EF] p-4">
                  <View className="flex-row items-center">
                    <Info size={19} color="#B45309" />
                    <Text className="ml-2 font-bold text-[#9A3412]">
                      Cần kiểm tra trước khi dùng
                    </Text>
                  </View>
                  <Text className="mt-2 text-[13px] leading-5 text-[#9A3412]">
                    {warningText}
                  </Text>
                  <Text className="mt-2 text-[12px] leading-5 text-[#7C2D12]">
                    AI không thể xác nhận tuyệt đối thành phần ẩn trong món ăn.
                    Nếu bạn dị ứng, hãy hỏi người bán hoặc bỏ qua món này.
                  </Text>
                </View>
              ) : (
                <View className="mt-4 flex-row items-center rounded-2xl bg-[#EAF4EE] px-4 py-3">
                  <CircleCheck size={18} color={colors.primary} />
                  <Text className="ml-2 flex-1 text-[13px] font-semibold text-[#286B53]">
                    Chưa phát hiện cảnh báo từ hồ sơ hiện tại
                  </Text>
                </View>
              )}
              {result.ingredients.length ? (
                <View className="mt-5">
                  <Text className="mb-2 text-[15px] font-bold text-[#24312B]">
                    Nguyên liệu nhận diện
                  </Text>
                  <Text className="text-[13px] leading-6 text-[#52605A]">
                    {result.ingredients
                      .map(
                        item => `${item.is_allergen ? '⚠ ' : ''}${item.name}`,
                      )
                      .join('  ·  ')}
                  </Text>
                </View>
              ) : null}
              {error ? (
                <Text className="mt-4 text-[13px] text-[#B4232D]">{error}</Text>
              ) : null}
              {saved ? (
                <View className="mt-5 items-center rounded-2xl bg-[#EAF4EE] p-4">
                  <CircleCheck size={23} color={colors.primary} />
                  <Text className="mt-2 font-bold text-[#286B53]">
                    Đã thêm vào nhật ký
                  </Text>
                  <Text className="mt-1 text-[12px] text-[#52605A]">
                    Tổng hôm nay: {Math.round(dailySummary?.total_kcal ?? 0)}{' '}
                    kcal{dailySummary?.warnings?.length ? ' · cần lưu ý' : ''}
                  </Text>
                  <Pressable onPress={reset} className="mt-3">
                    <Text className="font-bold text-[#286B53]">
                      Quét món khác
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  onPress={saveMeal}
                  className={`mt-5 h-14 flex-row items-center justify-center rounded-2xl ${
                    hasWarning ? 'bg-[#B45309]' : 'bg-[#348568]'
                  } active:opacity-80`}
                >
                  <Text className="text-[16px] font-bold text-white">
                    {hasWarning
                      ? 'Tôi hiểu cảnh báo, vẫn thêm'
                      : 'Xác nhận thêm vào nhật ký'}
                  </Text>
                </Pressable>
              )}
            </View>
          ) : null}
          {error && !result ? (
            <Text className="mt-4 text-[13px] text-[#B4232D]">{error}</Text>
          ) : null}
        </>
      )}
      <View className="mt-5 flex-row items-start rounded-2xl bg-[#FFF9ED] px-4 py-3">
        <Info size={18} color="#C58B15" />
        <Text className="ml-2 flex-1 text-[12px] leading-5 text-[#80651A]">
          Kết quả là ước tính. Luôn kiểm tra nhãn thành phần khi có dị ứng hoặc
          bệnh nền.
        </Text>
      </View>
      <Modal
        visible={loading}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => undefined}
      >
        <View className="flex-1 items-center justify-center bg-black/45 px-8">
          <View className="w-full items-center rounded-3xl bg-white px-6 py-8">
            <ActivityIndicator size="large" color={colors.primary} />
            <Text className="mt-4 text-[17px] font-bold text-[#24312B]">
              Đang phân tích món ăn…
            </Text>
            <Text className="mt-2 text-center text-[13px] leading-5 text-[#717873]">
              Đang ước tính dinh dưỡng và kiểm tra dị ứng
            </Text>
          </View>
        </View>
      </Modal>
      <Modal
        visible={showMealPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowMealPicker(false)}
      >
        <Pressable
          onPress={() => setShowMealPicker(false)}
          className="flex-1 justify-end bg-black/35"
        >
          <View className="rounded-t-3xl bg-white px-5 pb-8 pt-5">
            <Text className="mb-4 text-[19px] font-bold text-[#24312B]">
              Chọn loại bữa ăn
            </Text>
            {(
              [
                'BREAKFAST',
                'LUNCH',
                'DINNER',
                'SNACK',
                'PRE_WORKOUT',
                'POST_WORKOUT',
              ] as MealType[]
            ).map(type => (
              <Pressable
                key={type}
                onPress={() => {
                  setMealType(type);
                  setShowMealPicker(false);
                }}
                className={`mb-2 rounded-xl px-4 py-3 ${
                  type === mealType ? 'bg-[#EAF4EE]' : 'bg-[#F6F8F6]'
                }`}
              >
                <Text
                  className={`font-semibold ${
                    type === mealType ? 'text-[#286B53]' : 'text-[#52605A]'
                  }`}
                >
                  {mealLabels[type]}
                </Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}
