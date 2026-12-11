import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ChevronRight,
  LogOut,
  Settings,
  UserRound,
} from 'lucide-react-native';
import {
  Alert,
  Button,
  Card,
  ConfirmDialog,
  colors,
  radii,
  spacing,
} from '../../../components';
import {
  nutritionService,
  usersService,
  type CurrentUser,
  type FoodPreferenceInput,
  type UserFoodPreference,
} from '../../../core/services';
import { useAuth } from '../../../core/auth';
import { useTranslation } from '../../../core/i18n/I18nProvider';
import {
  localProfileService,
  type LocalProfile,
} from '../services/local-profile.service';
import { EditProfileModal } from '../components/EditProfileModal';
import { FoodPreferenceModal } from '../components/FoodPreferenceModal';

const localProfileFrom = (user: CurrentUser | null): LocalProfile => ({
  full_name: user?.profile?.full_name ?? '',
  date_of_birth: user?.profile?.date_of_birth ?? '',
  gender: user?.profile?.gender ?? '',
  height_cm: user?.profile?.height_cm,
  current_weight_kg: user?.profile?.current_weight_kg,
});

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
  return value || t('Chưa cập nhật');
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.profileRow}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function PreferenceSummary({ label, items }: { label: string; items: string[] }) {
  return (
    <View style={styles.preferenceSummary}>
      <Text style={styles.preferenceLabel}>{label}</Text>
      <Text style={styles.preferenceValue}>{items.length ? items.join(', ') : '—'}</Text>
    </View>
  );
}

export function ProfileScreen({
  onOpenSettings,
  onLogout,
}: {
  onOpenSettings: () => void;
  onLogout: () => void;
}) {
  const { user: authUser } = useAuth();
  const { t } = useTranslation();
  const [user, setUser] = useState<CurrentUser | null>(authUser);
  const [loading, setLoading] = useState(!authUser);
  const [error, setError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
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
  const profile = user?.profile;

  useEffect(() => {
    let active = true;
    usersService
      .getMe()
      .then(fetched => {
        if (!active) return;
        setUser(fetched);
        setFoodPreferences(fetched.food_preferences ?? []);
        setLocalProfile(localProfileFrom(fetched));
        return fetched.id
          ? localProfileService.get(fetched.id).then(local => {
              if (active && local) setLocalProfile(local);
            })
          : undefined;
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

  const startEditing = () => {
    setDraft({ ...localProfile });
    setEditOpen(true);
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
      await localProfileService.set(user.id, updatedProfile);
      setLocalProfile(updatedProfile);
      setError(null);
      setEditOpen(false);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : t('Không thể lưu thông tin. Vui lòng thử lại.'),
      );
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
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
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
        <Card style={styles.identityCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(localProfile.full_name?.trim() || user?.email || 'B')
                .charAt(0)
                .toUpperCase()}
            </Text>
          </View>
          <View style={styles.identityCopy}>
            <Text style={styles.name}>
              {localProfile.full_name?.trim() ||
                profile?.full_name ||
                t('Người dùng Bero')}
            </Text>
            <Text style={styles.email}>{user?.email ?? ''}</Text>
          </View>
          <UserRound size={20} color={colors.primary} />
        </Card>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t('Thông tin cá nhân')}</Text>
          {loading ? <ActivityIndicator color={colors.primary} /> : null}
        </View>
        <Card padding="none" style={styles.detailCard}>
          <ProfileRow
            label={t('Ngày sinh')}
            value={displayValue(localProfile.date_of_birth?.slice(0, 10), t)}
          />
          <ProfileRow
            label={t('Giới tính')}
            value={profileLabel(localProfile.gender, t)}
          />
          <ProfileRow
            label={t('Chiều cao')}
            value={
              localProfile.height_cm
                ? `${localProfile.height_cm} cm`
                : t('Chưa cập nhật')
            }
          />
          <ProfileRow
            label={t('Cân nặng')}
            value={
              localProfile.current_weight_kg
                ? `${localProfile.current_weight_kg} kg`
                : t('Chưa cập nhật')
            }
          />
          <ProfileRow
            label={t('Mục tiêu')}
            value={profileLabel(profile?.goal_type, t)}
          />
          <ProfileRow
            label={t('Chế độ ăn')}
            value={profileLabel(profile?.diet_type, t)}
          />
          <ProfileRow
            label={t('Dị ứng')}
            value={allergies.length ? allergies.join(', ') : t('Không có')}
          />
        </Card>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t('Sở thích món ăn')}</Text>
        </View>
        <Card style={styles.foodPreferenceCard}>
          {foodPreferences.length ? (
            <>
              <PreferenceSummary
                label={t('Thích')}
                items={foodPreferences
                  .filter(item => item.preference === 'LIKE')
                  .map(item => item.food_name_vi)}
              />
              <PreferenceSummary
                label={t('Không thích')}
                items={foodPreferences
                  .filter(item => item.preference === 'DISLIKE')
                  .map(item => item.food_name_vi)}
              />
            </>
          ) : (
            <Text style={styles.emptyText}>
              {t('Chưa có tùy chọn cá nhân hóa.')}
            </Text>
          )}
          <Button
            accessibilityLabel={t('Chỉnh sửa sở thích món ăn')}
            onPress={() => setFoodPreferenceOpen(true)}
            variant="secondary"
          >
            {t('Chỉnh sửa sở thích món ăn')}
          </Button>
        </Card>

        <Button
          accessibilityLabel={t('Chỉnh sửa thông tin')}
          fullWidth
          onPress={startEditing}
        >
          {t('Chỉnh sửa thông tin')}
        </Button>

        <Pressable
          accessibilityRole="button"
          onPress={onOpenSettings}
          style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}
        >
          <View style={styles.menuIcon}>
            <Settings size={19} color={colors.primary} />
          </View>
          <Text style={styles.menuLabel}>{t('Cài đặt')}</Text>
          <ChevronRight size={20} color={colors.mutedText} />
        </Pressable>

        <Button
          accessibilityLabel={t('Đăng xuất')}
          fullWidth
          onPress={() => setLogoutOpen(true)}
          variant="outline"
        >
          <View style={styles.logoutLabel}>
            <LogOut size={17} color={colors.primary} />
            <Text style={styles.logoutText}>{t('Đăng xuất')}</Text>
          </View>
        </Button>
      </ScrollView>

      <EditProfileModal
        draft={draft}
        onChange={updateDraft}
        onClose={() => setEditOpen(false)}
        onSave={saveLocalProfile}
        profileLabel={profileLabel}
        t={t}
        visible={editOpen}
      />

      <FoodPreferenceModal
        error={foodSearchError}
        onAddCustom={addCustomFoodPreference}
        onClose={() => setFoodPreferenceOpen(false)}
        onQueryChange={setFoodQuery}
        onSave={saveFoodPreferences}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  avatar: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.round,
    backgroundColor: colors.primary,
  },
  avatarText: { color: colors.surface, fontSize: 24, fontWeight: '800' },
  identityCopy: { flex: 1, gap: spacing.xs },
  name: { color: colors.text, fontSize: 18, fontWeight: '800' },
  email: { color: colors.mutedText, fontSize: 13 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  detailCard: { paddingHorizontal: spacing.md },
  foodPreferenceCard: { gap: spacing.md, padding: spacing.md },
  preferenceSummary: { gap: spacing.xs },
  preferenceLabel: { color: colors.mutedText, fontSize: 12, fontWeight: '700' },
  preferenceValue: { color: colors.text, fontSize: 14, lineHeight: 20 },
  emptyText: { color: colors.mutedText, fontSize: 13, lineHeight: 19 },
  searchError: { color: colors.danger, fontSize: 13, lineHeight: 19 },
  profileRow: {
    minHeight: 47,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowLabel: { color: colors.mutedText, fontSize: 14 },
  rowValue: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
  },
  menuRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
  },
  menuIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.round,
    backgroundColor: colors.primaryTint,
  },
  menuLabel: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '600' },
  pressed: { opacity: 0.75 },
  logoutLabel: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  logoutText: { color: colors.primary, fontSize: 16, fontWeight: '600' },
});
