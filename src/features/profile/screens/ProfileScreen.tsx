import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import {
  ChevronRight,
  Activity,
  BarChart3,
  BookOpen,
  HeartPulse,
  LogOut,
  Settings,
  ThumbsDown,
  ThumbsUp,
  UserRound,
} from 'lucide-react-native';
import {
  Alert,
  Button,
  Card,
  ConfirmDialog,
  colors,
} from '../../../components';
import {
  nutritionService,
  usersService,
  type CurrentUser,
  type FoodPreferenceInput,
  type UserFoodPreference,
  type BmrFormula,
} from '../../../core/services';
import { useAuth } from '../../../core/auth';
import { API_BASE_URL } from '../../../core/config';
import { useTranslation } from '../../../core/i18n/I18nProvider';
import type { LocalProfile } from '../services/local-profile.service';
import { EditProfileModal, type ProfileEditSection } from '../components/EditProfileModal';
import { AllergySelectionModal } from '../components/AllergySelectionModal';
import { FoodPreferenceModal } from '../components/FoodPreferenceModal';
import { ProfileInfoGrid } from '../components/ProfileInfoGrid';
import { MetricInfoModal } from '../components/MetricInfoModal';

const localProfileFrom = (user: CurrentUser | null): LocalProfile => ({
  full_name: user?.profile?.full_name ?? '',
  date_of_birth: user?.profile?.date_of_birth ?? '',
  gender: user?.profile?.gender ?? '',
  height_cm: user?.profile?.height_cm,
  current_weight_kg: user?.profile?.current_weight_kg,
  goal_type: user?.profile?.goal_type,
  diet_type: user?.profile?.diet_type,
  activity_level: user?.profile?.activity_level,
  occupation: user?.profile?.occupation,
  activity_habits: user?.profile?.activity_habits,
  medical_conditions: user?.profile?.medical_conditions,
  blood_type: user?.profile?.blood_type,
});

function resolveAvatarUrl(avatarUrl?: string | null) {
  if (!avatarUrl) return null;
  if (/^https?:\/\//i.test(avatarUrl)) return avatarUrl;
  return `${API_BASE_URL.replace(/\/+$/, '')}/${avatarUrl.replace(/^\/+/, '')}`;
}

function displayValue(
  value: string | number | undefined,
  t: (source: string) => string,
) {
  return value === undefined || value === ''
    ? t('Chưa cập nhật')
    : String(value);
}

function profileLabel(
  value: string | undefined,
  t: (source: string) => string,
) {
  if (value === 'FEMALE') return t('Nữ');
  if (value === 'MALE') return t('Nam');
  if (value === 'OTHER') return t('Khác');
  if (value === 'LOSE_WEIGHT') return t('Giảm cân');
  if (value === 'MAINTAIN') return t('Duy trì');
  if (value === 'GAIN_MUSCLE') return t('Tăng cơ');
  if (value === 'STANDARD') return t('Cân bằng');
  if (value === 'VEGAN') return t('Thuần chay');
  if (value === 'VEGETARIAN') return t('Ăn chay');
  if (value === 'KETO' || value === 'PALEO' || value === 'HALAL') return value;
  if (value === 'SEDENTARY') return t('Ít vận động');
  if (value === 'LIGHT') return t('Vận động nhẹ');
  if (value === 'MODERATE') return t('Vận động vừa');
  if (value === 'ACTIVE') return t('Vận động nhiều');
  return value || t('Chưa cập nhật');
}

function SectionHeading({
  title,
  icon: Icon,
  onEdit,
  editLabel,
}: {
  title: string;
  icon: typeof UserRound;
  onEdit?: () => void;
  editLabel?: string;
}) {
  return (
    <View className="flex-row items-center justify-between">
      <View className="flex-row items-center gap-3">
        <Icon size={21} color={colors.mutedText} strokeWidth={2} />
        <Text className="text-[17px] font-semibold text-[#24312B]">{title}</Text>
      </View>
      {onEdit ? <Button accessibilityLabel={editLabel} onPress={onEdit} size="small" variant="text">{tStaticEdit}</Button> : null}
    </View>
  );
}

const tStaticEdit = 'Chỉnh sửa';

function PreferenceSummary({ label, items, preference }: { label: string; items: string[]; preference: 'LIKE' | 'DISLIKE' }) {
  const PreferenceIcon = preference === 'LIKE' ? ThumbsUp : ThumbsDown;
  return <View className="gap-2">
    <View className="flex-row items-center justify-between">
      <View className="flex-row items-center gap-2"><PreferenceIcon size={17} color={preference === 'LIKE' ? colors.primary : colors.danger} strokeWidth={2} /><Text className="text-sm font-semibold text-[#24312B]">{label}</Text></View>
      <Text className="text-xs font-semibold text-[#667085]">{items.length}</Text>
    </View>
    {items.length ? <View className="flex-row flex-wrap gap-2">{items.map(item => <View key={item} className={`rounded-lg px-3 py-2 ${preference === 'LIKE' ? 'bg-[#F1F3F0]' : 'bg-[#F8EDEC]'}`}><Text className="text-xs font-medium text-[#24312B]">{item}</Text></View>)}</View> : <Text className="text-xs text-[#667085]">{preference === 'LIKE' ? 'Chưa có món yêu thích' : 'Chưa có món không thích'}</Text>}
  </View>;
}

function MetricCard({ label, value, unit, note, onInfo }: { label: string; value: string; unit: string; note: string; onInfo: () => void }) {
  return <View className="min-h-16 flex-row items-center gap-3 py-2">
    <View className="flex-1 gap-0.5"><Text className="text-sm font-semibold text-[#24312B]">{label}</Text><Text className="text-xs text-[#667085]">{note}</Text></View>
    <View className="items-end"><Text className="text-lg font-bold text-[#226B4D]">{value}</Text><Text className="text-[11px] text-[#667085]">{unit}</Text></View>
    <Pressable accessibilityLabel={`Giải thích ${label}`} accessibilityRole="button" hitSlop={8} onPress={onInfo} className="h-11 w-11 items-center justify-center rounded-full bg-[#F1F3F0]"><Text className="text-base font-semibold text-[#226B4D]">i</Text></Pressable>
  </View>;
}

function TargetMetric({ icon: Icon, label, value, unit }: { icon: typeof Activity; label: string; value: string; unit: string }) {
  return <View className="flex-1 rounded-xl bg-[#F1F3F0] p-3"><View className="flex-row items-center gap-2"><Icon size={15} color={colors.primary} strokeWidth={1.8} /><Text className="text-xs text-[#718096]">{label}</Text></View><Text className="mt-1 text-base font-semibold text-[#226B4D]">{value}</Text><Text className="text-[11px] text-[#718096]">{unit}</Text></View>;
}

export function ProfileScreen({
  onOpenSettings,
  onOpenStats,
  onChangePassword,
  onLogout,
}: {
  onOpenSettings: () => void;
  onOpenStats: () => void;
  onChangePassword: () => void;
  onLogout: () => void;
}) {
  const { user: authUser, restoreSession } = useAuth();
  const { t } = useTranslation();
  const [user, setUser] = useState<CurrentUser | null>(authUser);
  const [loading, setLoading] = useState(!authUser);
  const [error, setError] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);
  const [editSection, setEditSection] = useState<ProfileEditSection | null>(null);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [metricInfo, setMetricInfo] = useState<'BMI' | 'BMR' | 'TDEE' | null>(null);
  const [savingFormula, setSavingFormula] = useState<BmrFormula | null>(null);
  const [foodPreferenceOpen, setFoodPreferenceOpen] = useState(false);
  const [foodPreferences, setFoodPreferences] = useState<UserFoodPreference[]>(
    authUser?.food_preferences ?? [],
  );
  const [foodQuery, setFoodQuery] = useState('');
  const [foodResults, setFoodResults] = useState<
    Awaited<ReturnType<typeof nutritionService.searchFoods>>
  >([]);
  const [foodSearching, setFoodSearching] = useState(false);
  const [foodSearchError, setFoodSearchError] = useState<string | null>(null);
  const foodSearchSequence = useRef(0);
  const [foodSaving, setFoodSaving] = useState(false);
  const [localProfile, setLocalProfile] = useState<LocalProfile>(() =>
    localProfileFrom(authUser),
  );
  const [draft, setDraft] = useState<LocalProfile>(() =>
    localProfileFrom(authUser),
  );
  const [allergyDraft, setAllergyDraft] = useState<string[]>([]);
  const [allergyPickerOpen, setAllergyPickerOpen] = useState(false);
  const profile = user?.profile;
  const avatarUrl = resolveAvatarUrl(profile?.avatar_url);

  const chooseAvatar = async () => {
    if (avatarUploading) return;
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
      presentationStyle: 'pageSheet',
    });
    if (result.didCancel || result.errorCode) {
      if (result.errorMessage) setError(result.errorMessage);
      return;
    }

    const asset = result.assets?.[0];
    if (!asset?.uri) {
      setError('Không tìm thấy ảnh đã chọn. Vui lòng thử lại.');
      return;
    }

    setAvatarUploading(true);
    setError(null);
    try {
      await usersService.uploadAvatar({
        uri: asset.uri,
        name: asset.fileName ?? `avatar-${Date.now()}.jpg`,
        type: asset.type ?? 'image/jpeg',
      });
      const refreshedUser = await restoreSession(true);
      if (refreshedUser) {
        setUser(refreshedUser);
        setLocalProfile(localProfileFrom(refreshedUser));
        setAvatarLoadFailed(false);
      }
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : 'Không thể tải ảnh đại diện lên. Vui lòng thử lại.',
      );
    } finally {
      setAvatarUploading(false);
    }
  };

  useEffect(() => {
    let active = true;
    usersService
      .getMe()
      .then(fetched => {
        if (!active) return;
        setUser(fetched);
        setFoodPreferences(fetched.food_preferences ?? []);
        setLocalProfile(localProfileFrom(fetched));
        setAllergyDraft(
          (fetched.allergies ?? [])
            .map(item => (typeof item === 'string' ? item : item.allergen_name))
            .filter(Boolean),
        );
        return undefined;
      })
      .then(() => {
        if (active) setError(null);
      })
      .catch(reason => {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : 'Không thể tải hồ sơ. Vui lòng thử lại.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const normalizedQuery = foodQuery.trim();
    if (!foodPreferenceOpen || normalizedQuery.length < 2) {
      setFoodResults([]);
      setFoodSearchError(null);
      setFoodSearching(false);
      return;
    }
    let active = true;
    const controller = new AbortController();
    const sequence = ++foodSearchSequence.current;
    const timer = setTimeout(() => {
      setFoodSearching(true);
      setFoodSearchError(null);
      nutritionService
        .searchFoods({ q: normalizedQuery, limit: 8, signal: controller.signal })
        .then(results => {
          if (active && sequence === foodSearchSequence.current) {
            setFoodResults(results);
          }
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          if (active && sequence === foodSearchSequence.current) {
            setFoodResults([]);
            setFoodSearchError('Không thể tải danh sách món. Vui lòng thử lại.');
          }
        })
        .finally(() => {
          if (active && sequence === foodSearchSequence.current) {
            setFoodSearching(false);
          }
        });
    }, 250);
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [foodPreferenceOpen, foodQuery]);

  const allergies = useMemo(
    () =>
      (user?.allergies ?? []).map(item =>
        typeof item === 'string' ? item : item.allergen_name,
      ),
    [user?.allergies],
  );

  const profileProgress = useMemo(() => {
    const sections: Array<{ section: ProfileEditSection; fields: Array<string | number | boolean | null | undefined> }> = [
      {
        section: 'personal',
        fields: [localProfile.full_name, localProfile.date_of_birth, localProfile.gender, localProfile.height_cm, localProfile.current_weight_kg],
      },
      {
        section: 'goals',
        fields: [profile?.goal_type, profile?.diet_type, profile?.activity_level],
      },
      {
        section: 'health',
        fields: [profile?.blood_type, allergies.length > 0, profile?.medical_conditions?.length ? true : undefined],
      },
    ];
    const total = sections.reduce((sum, item) => sum + item.fields.length, 0);
    const completed = sections.reduce((sum, item) => sum + item.fields.filter(Boolean).length, 0);
    return {
      percent: Math.round((completed / total) * 100),
      firstIncompleteSection: sections.find(item => item.fields.some(field => !field))?.section ?? 'personal',
    };
  }, [allergies.length, localProfile, profile]);
  const profileCompletion = profileProgress.percent;

  const startEditing = (section: ProfileEditSection) => {
    setDraft({ ...localProfile });
    if (section === 'health') setAllergyDraft(allergies);
    setEditSection(section);
  };

  const saveLocalProfile = async () => {
    if (!draft.full_name?.trim()) {
      setError(t('Tên hiển thị không được để trống.'));
      return;
    }
    if (
      draft.height_cm !== undefined &&
      (!Number.isFinite(draft.height_cm) ||
        draft.height_cm < 30 ||
        draft.height_cm > 300)
    ) {
      setError(t('Chiều cao phải trong khoảng 30–300 cm.'));
      return;
    }
    if (
      draft.current_weight_kg !== undefined &&
      (!Number.isFinite(draft.current_weight_kg) ||
        draft.current_weight_kg < 1 ||
        draft.current_weight_kg > 500)
    ) {
      setError(t('Cân nặng phải trong khoảng 1–500 kg.'));
      return;
    }
    if (
      draft.date_of_birth &&
      !/^\d{4}-\d{2}-\d{2}$/.test(draft.date_of_birth)
    ) {
      setError(t('Vui lòng nhập ngày sinh hợp lệ.'));
      return;
    }
    const updatedProfile: LocalProfile = {
      ...draft,
      full_name: draft.full_name.trim(),
      date_of_birth: draft.date_of_birth?.trim(),
      height_cm: draft.height_cm ? Number(draft.height_cm) : undefined,
      current_weight_kg: draft.current_weight_kg
        ? Number(draft.current_weight_kg)
        : undefined,
    };
    if (!user?.id) {
      setError(t('Không thể lưu thông tin. Vui lòng thử lại.'));
      return;
    }
    try {
      const normalizedAllergies = allergyDraft
        .map(item => item.trim())
        .filter(Boolean);
      await Promise.all([
        usersService.updateProfile(updatedProfile),
        usersService.updateAllergies(normalizedAllergies),
      ]);
      setLocalProfile(updatedProfile);
      setUser(current => current ? {
        ...current,
        profile: { ...current.profile, ...updatedProfile },
        allergies: normalizedAllergies,
      } : current);
      setError(null);
      setEditSection(null);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : t('Không thể lưu thông tin. Vui lòng thử lại.'),
      );
    }
  };

  const selectBmrFormula = async (formula: BmrFormula) => {
    if (formula === (profile?.bmr_formula ?? 'MIFFLIN_ST_JEOR') || savingFormula) return;
    setSavingFormula(formula);
    setError(null);
    try {
      await usersService.updateProfile({ bmr_formula: formula });
      const refreshedUser = await restoreSession(true);
      if (refreshedUser) {
        setUser(refreshedUser);
        setLocalProfile(localProfileFrom(refreshedUser));
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('Không thể cập nhật công thức BMR.'));
    } finally {
      setSavingFormula(null);
    }
  };

  const updateDraft = <K extends keyof LocalProfile>(
    key: K,
    value: LocalProfile[K],
  ) => setDraft(current => ({ ...current, [key]: value }));

  const toggleFoodPreference = (
    food: Awaited<ReturnType<typeof nutritionService.searchFoods>>[number],
    preference: FoodPreferenceInput['preference'],
  ) => {
    setFoodPreferences(current => {
      const existing = current.find(item => item.food_id === food.id);
      if (existing?.preference === preference) {
        return current.filter(item => item.id !== existing.id);
      }
      return [
        ...current.filter(item => item.food_id !== food.id),
        {
          id: existing?.id ?? `draft-${food.id}`,
          food_id: food.id,
          food_name_vi: food.display_name_vi || food.food_name_vi,
          food_name_en: food.food_name_en,
          preference,
        },
      ];
    });
  };

  const addCustomFoodPreference = (
    preference: FoodPreferenceInput['preference'],
  ) => {
    const name = foodQuery.trim();
    if (!name) return;
    setFoodPreferences(current => {
      const key = name.toLocaleLowerCase();
      const existing = current.find(
        item => item.food_id === null && item.food_name_vi.toLocaleLowerCase() === key,
      );
      if (existing?.preference === preference) {
        return current.filter(item => item.id !== existing.id);
      }
      return [
        ...current.filter(
          item => item.food_id !== null || item.food_name_vi.toLocaleLowerCase() !== key,
        ),
        {
          id: existing?.id ?? `draft-custom-${Date.now()}`,
          food_id: null,
          food_name_vi: name,
          food_name_en: null,
          preference,
        },
      ];
    });
    setFoodQuery('');
    setFoodResults([]);
  };

  const saveFoodPreferences = async () => {
    setFoodSaving(true);
    setError(null);
    try {
      const saved = await usersService.updateFoodPreferences(
        foodPreferences.map(item => ({
          ...(item.food_id
            ? { food_id: item.food_id }
            : { food_name_vi: item.food_name_vi }),
          preference: item.preference,
        })),
      );
      setFoodPreferences(saved);
      setUser(current => (current ? { ...current, food_preferences: saved } : current));
      setFoodPreferenceOpen(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('Không thể lưu sở thích món ăn.'));
    } finally {
      setFoodSaving(false);
    }
  };

  return (
    <View className="flex-1 bg-[#FAFAF8]">
      <ScrollView
        contentContainerClassName="gap-4 px-6 pb-6"
        showsVerticalScrollIndicator={false}
      >
        {error ? (
          <Alert
            accessibilityLabel={t('Lỗi')}
            message={t(error)}
            onDismiss={() => setError(null)}
            tone="error"
          />
        ) : null}
        <Card className="gap-5 bg-white p-5">
          <View className="flex-row items-center gap-4">
          <Pressable
            accessibilityLabel="Đổi ảnh đại diện"
            accessibilityRole="button"
            disabled={avatarUploading}
            onPress={chooseAvatar}
            className="h-[58px] w-[58px] overflow-hidden rounded-full bg-[#226B4D] active:opacity-75"
          >
            {avatarUrl && !avatarLoadFailed ? (
              <Image
                accessibilityLabel="Ảnh đại diện"
                source={{ uri: avatarUrl }}
                className="h-full w-full"
                resizeMode="cover"
                onError={() => {
                  setAvatarLoadFailed(true);
                  setError('Không thể tải ảnh đại diện. Vui lòng thử lại.');
                }}
              />
            ) : (
              <View className="h-full w-full items-center justify-center">
                <Text className="text-2xl font-extrabold text-white">
                  {(localProfile.full_name?.trim() || user?.email || 'B')
                    .charAt(0)
                    .toUpperCase()}
                </Text>
              </View>
            )}
            {avatarUploading ? (
              <View className="absolute inset-0 items-center justify-center bg-black/35">
                <ActivityIndicator color={colors.surface} />
              </View>
            ) : null}
          </Pressable>
          <View className="flex-1 gap-1">
            <Text className="text-lg font-bold text-[#24312B]">
              {localProfile.full_name?.trim() ||
                profile?.full_name ||
                t('Người dùng Bero')}
            </Text>
            <Text className="text-[13px] text-[#667085]">{user?.email ?? ''}</Text>
          </View>
            <UserRound size={20} color={colors.primary} />
          </View>
          <View className="gap-2">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-semibold text-[#24312B]">{t('Mức độ hoàn thiện hồ sơ')}</Text>
              <Text className="text-sm font-bold text-[#226B4D]">{profileCompletion}%</Text>
            </View>
            <View className="h-2 overflow-hidden rounded-full bg-[#E3E7E2]">
              <View className="h-2 rounded-full bg-[#226B4D]" style={{ width: `${profileCompletion}%` }} />
            </View>
            <Text className="text-xs leading-4 text-[#667085]">{profileCompletion < 100 ? t('Bổ sung thông tin để nhận gợi ý phù hợp hơn.') : t('Hồ sơ của bạn đã đầy đủ.')}</Text>
          </View>
          {profileCompletion < 100 ? <Button fullWidth onPress={() => startEditing(profileProgress.firstIncompleteSection)} variant="outline">{t('Hoàn thiện hồ sơ')}</Button> : null}
        </Card>

        <Card className="gap-2 bg-white p-4">
          <View className="flex-row items-center gap-2"><Activity size={18} color={colors.primary} strokeWidth={1.9} /><Text className="text-base font-semibold text-[#24312B]">{t('Chỉ số & mục tiêu ngày')}</Text></View>
          <View className="divide-y divide-[#E4E6E2]">
            <MetricCard label="BMI" value={profile?.bmi == null ? '—' : String(profile.bmi)} unit={profile?.bmi == null ? t('Chưa đủ dữ liệu') : t('tham khảo')} note={profile?.bmi == null ? t('Cần chiều cao và cân nặng') : t('Chỉ số khối cơ thể')} onInfo={() => setMetricInfo('BMI')} />
            <MetricCard label="BMR" value={profile?.bmr == null ? '—' : Math.round(profile.bmr).toLocaleString('vi-VN')} unit={t('kcal/ngày')} note={t('Năng lượng khi nghỉ ngơi')} onInfo={() => setMetricInfo('BMR')} />
            <MetricCard label="TDEE" value={profile?.tdee == null ? '—' : Math.round(profile.tdee).toLocaleString('vi-VN')} unit={t('kcal/ngày')} note={t('Năng lượng theo mức vận động')} onInfo={() => setMetricInfo('TDEE')} />
          </View>
          <View className="flex-row gap-2"><TargetMetric icon={Activity} label={t('Mục tiêu calo')} value={profile?.daily_kcal_target == null ? '—' : Math.round(profile.daily_kcal_target).toLocaleString('vi-VN')} unit="kcal/ngày" /><TargetMetric icon={Activity} label={t('Mục tiêu nước')} value={profile?.daily_water_target == null ? '—' : Math.round(profile.daily_water_target).toLocaleString('vi-VN')} unit="ml/ngày" /></View>
        </Card>

        <SectionHeading icon={UserRound} title={t('Thông tin cá nhân')} editLabel={t('Chỉnh sửa thông tin cá nhân')} onEdit={!loading ? () => startEditing('personal') : undefined} />
        <View><ProfileInfoGrid items={[
          { label: t('Ngày sinh'), value: displayValue(localProfile.date_of_birth?.slice(0, 10), t), icon: BookOpen },
          { label: t('Giới tính'), value: profileLabel(localProfile.gender, t), icon: UserRound },
          { label: t('Chiều cao'), value: localProfile.height_cm ? `${localProfile.height_cm} cm` : t('Chưa cập nhật'), icon: BarChart3 },
          { label: t('Cân nặng'), value: localProfile.current_weight_kg ? `${localProfile.current_weight_kg} kg` : t('Chưa cập nhật'), icon: HeartPulse },
        ]} /></View>

        <SectionHeading icon={BookOpen} title={t('Sở thích món ăn')} editLabel={t('Chỉnh sửa sở thích món ăn')} onEdit={() => setFoodPreferenceOpen(true)} />
        <Card className="gap-4 p-4">
          {foodPreferences.length ? (
            <>
              <PreferenceSummary
                label={t('Thích')}
                preference="LIKE"
                items={foodPreferences
                  .filter(item => item.preference === 'LIKE')
                  .map(item => item.food_name_vi)}
              />
              <PreferenceSummary
                label={t('Không thích')}
                preference="DISLIKE"
                items={foodPreferences
                  .filter(item => item.preference === 'DISLIKE')
                  .map(item => item.food_name_vi)}
              />
            </>
          ) : (
            <Text className="text-[13px] leading-[19px] text-[#667085]">
              {t('Chưa có tùy chọn cá nhân hóa.')}
            </Text>
          )}
        </Card>

        <View className="mt-2 gap-3">
          <SectionHeading icon={BarChart3} title={t('Mục tiêu & lối sống')} />
          <View className="gap-3">
            <ProfileInfoGrid items={[
              { label: t('Mục tiêu'), value: profileLabel(profile?.goal_type, t), icon: BarChart3 },
              { label: t('Chế độ ăn'), value: profileLabel(profile?.diet_type, t), icon: BookOpen },
              { label: t('Mức độ vận động'), value: profileLabel(profile?.activity_level, t), icon: HeartPulse },
            ]} />
            <Button accessibilityLabel={t('Chỉnh sửa mục tiêu và lối sống')} fullWidth onPress={() => startEditing('goals')} variant="secondary">{t('Chỉnh sửa mục tiêu')}</Button>
          </View>
          <SectionHeading icon={HeartPulse} title={t('Sức khỏe')} />
          <View className="gap-3">
            <ProfileInfoGrid items={[
              { label: t('Dị ứng'), value: allergies.length ? allergies.join(', ') : t('Không có'), icon: HeartPulse },
              { label: t('Nhóm máu'), value: profile?.blood_type || t('Chưa cập nhật'), icon: UserRound },
              { label: t('Tình trạng sức khỏe'), value: profile?.medical_conditions?.length ? profile.medical_conditions.join(', ') : t('Chưa cập nhật'), icon: BookOpen },
            ]} />
            <Button accessibilityLabel={t('Chỉnh sửa thông tin sức khỏe')} fullWidth onPress={() => startEditing('health')} variant="secondary">{t('Chỉnh sửa sức khỏe')}</Button>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={onOpenSettings}
          className="min-h-14 flex-row items-center gap-4 rounded-[14px] bg-white px-4 active:opacity-75"
        >
          <View className="h-[34px] w-[34px] items-center justify-center rounded-full bg-[#F2F3F0]">
            <Settings size={19} color={colors.primary} />
          </View>
          <Text className="flex-1 text-[15px] font-semibold text-[#24312B]">{t('Cài đặt')}</Text>
          <ChevronRight size={20} color={colors.mutedText} />
        </Pressable>

        <Pressable accessibilityRole="button" accessibilityLabel={t('Thống kê sức khỏe')} onPress={onOpenStats} className="min-h-[72px] flex-row items-center gap-3 rounded-[18px] border-ui-hairline border-brand-borderSubtle bg-white px-4 py-3 active:opacity-75">
          <View className="h-11 w-11 items-center justify-center rounded-full bg-[#F1F3F0]"><BarChart3 size={21} color={colors.primary} /></View>
          <View className="flex-1 gap-0.5"><Text className="text-[15px] font-semibold text-[#24312B]">{t('Thống kê sức khỏe')}</Text><Text className="text-xs text-[#667085]">{t('Xem xu hướng 7 ngày, 30 ngày và BMI')}</Text></View>
          <ChevronRight size={19} color={colors.primary} />
        </Pressable>

        <Pressable accessibilityRole="button" onPress={onChangePassword} className="min-h-14 flex-row items-center gap-3 rounded-[14px] border-ui-hairline border-brand-borderSubtle bg-white px-4 active:opacity-75">
          <View className="h-9 w-9 items-center justify-center rounded-full bg-[#F1F3F0]"><Settings size={18} color={colors.primary} /></View>
          <View className="flex-1"><Text className="text-[15px] font-semibold text-[#24312B]">{t('Đổi mật khẩu')}</Text><Text className="text-xs text-[#667085]">{t('Cập nhật mật khẩu đăng nhập')}</Text></View>
          <ChevronRight size={19} color={colors.mutedText} />
        </Pressable>

        <Button
          accessibilityLabel={t('Đăng xuất')}
          fullWidth
          onPress={() => setLogoutOpen(true)}
          variant="outline"
        >
          <View className="flex-row items-center gap-2">
            <LogOut size={17} color={colors.primary} />
            <Text className="text-base font-semibold text-[#226B4D]">{t('Đăng xuất')}</Text>
          </View>
        </Button>
      </ScrollView>

      <EditProfileModal
        allergies={allergyDraft}
        draft={draft}
        onEditAllergies={() => setAllergyPickerOpen(true)}
        onChange={updateDraft}
        onClose={() => setEditSection(null)}
        onSave={saveLocalProfile}
        profileLabel={profileLabel}
        section={editSection ?? 'personal'}
        t={t}
        visible={editSection !== null}
      />

      <AllergySelectionModal
        allergies={allergyDraft}
        onApply={selected => {
          setAllergyDraft(selected);
          setAllergyPickerOpen(false);
        }}
        onClose={() => setAllergyPickerOpen(false)}
        t={t}
        visible={allergyPickerOpen}
      />

      <FoodPreferenceModal
        error={foodSearchError}
        onAddCustom={addCustomFoodPreference}
        onClose={() => setFoodPreferenceOpen(false)}
        onQueryChange={setFoodQuery}
        onSave={saveFoodPreferences}
        onRemove={item => setFoodPreferences(current => current.filter(candidate => candidate.id !== item.id))}
        onToggle={toggleFoodPreference}
        preferences={foodPreferences}
        query={foodQuery}
        results={foodResults}
        saving={foodSaving}
        searching={foodSearching}
        t={t}
        visible={foodPreferenceOpen}
      />

      <ConfirmDialog
        cancelLabel={t('Hủy')}
        confirmLabel={t('Đăng xuất')}
        confirmVariant="danger"
        description={t('Bạn có chắc muốn đăng xuất?')}
        onCancel={() => setLogoutOpen(false)}
        onConfirm={() => {
          setLogoutOpen(false);
          onLogout();
        }}
        title={t('Đăng xuất')}
        visible={logoutOpen}
      />

      <MetricInfoModal
        metric={metricInfo}
        onClose={() => setMetricInfo(null)}
        onSelectFormula={selectBmrFormula}
        profile={profile}
        savingFormula={savingFormula}
      />
    </View>
  );
}

