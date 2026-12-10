import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ChevronRight, LogOut, Settings, UserRound } from 'lucide-react-native';
import {
  Alert,
  AppModal,
  Button,
  Card,
  ConfirmDialog,
  TextField,
  colors,
  radii,
  spacing,
} from '../../../components';
import { usersService, type CurrentUser } from '../../../core/services';
import { useAuth } from '../../../core/auth';
import { useTranslation } from '../../../core/i18n/I18nProvider';
import {
  localProfileService,
  type LocalProfile,
} from '../services/local-profile.service';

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

      <AppModal
        description={t(
          'Thông tin chỉ được lưu trên thiết bị và không cập nhật lên hồ sơ máy chủ.',
        )}
        footer={
          <View style={styles.modalActions}>
            <Button
              onPress={() => setEditOpen(false)}
              style={styles.modalAction}
              variant="outline"
            >
              {t('Hủy')}
            </Button>
            <Button onPress={saveLocalProfile} style={styles.modalAction}>
              {t('Lưu thay đổi')}
            </Button>
          </View>
        }
        onRequestClose={() => setEditOpen(false)}
        title={t('Chỉnh sửa hồ sơ')}
        visible={editOpen}
      >
        <TextField
          label={t('Tên hiển thị')}
          value={draft.full_name ?? ''}
          onChangeText={value => updateDraft('full_name', value)}
        />
        <TextField
          label={t('Ngày sinh')}
          placeholder="YYYY-MM-DD"
          value={draft.date_of_birth ?? ''}
          onChangeText={value => updateDraft('date_of_birth', value)}
        />
        <Text style={styles.formLabel}>{t('Giới tính')}</Text>
        <View style={styles.choiceRow}>
          {(['FEMALE', 'MALE', 'OTHER'] as const).map(value => (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ selected: draft.gender === value }}
              onPress={() => updateDraft('gender', value)}
              style={[
                styles.choice,
                draft.gender === value && styles.choiceSelected,
              ]}
            >
              <Text
                style={[
                  styles.choiceText,
                  draft.gender === value && styles.choiceTextSelected,
                ]}
              >
                {profileLabel(value, t)}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.inputRow}>
          <TextField
            containerStyle={styles.flexInput}
            keyboardType="decimal-pad"
            label={t('Chiều cao')}
            placeholder="cm"
            value={draft.height_cm == null ? '' : String(draft.height_cm)}
            onChangeText={value =>
              updateDraft(
                'height_cm',
                value === '' ? undefined : Number(value.replace(',', '.')),
              )
            }
          />
          <TextField
            containerStyle={styles.flexInput}
            keyboardType="decimal-pad"
            label={t('Cân nặng')}
            placeholder="kg"
            value={
              draft.current_weight_kg == null
                ? ''
                : String(draft.current_weight_kg)
            }
            onChangeText={value =>
              updateDraft(
                'current_weight_kg',
                value === '' ? undefined : Number(value.replace(',', '.')),
              )
            }
          />
        </View>
      </AppModal>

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
  modalActions: { flexDirection: 'row', gap: spacing.sm },
  modalAction: { flex: 1 },
  formLabel: { color: colors.text, fontSize: 14, fontWeight: '500' },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  choice: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
  },
  choiceSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
  },
  choiceText: { color: colors.mutedText, fontSize: 13, fontWeight: '600' },
  choiceTextSelected: { color: colors.primary },
  inputRow: { flexDirection: 'row', gap: spacing.md },
  flexInput: { flex: 1 },
});
