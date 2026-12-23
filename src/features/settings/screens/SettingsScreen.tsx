import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { ChevronRight, Settings } from 'lucide-react-native';
import {
  Alert,
  Button,
  Card,
  TextField,
  colors,
  radii,
  spacing,
} from '../../../components';
import { usersService, type UserSettings } from '../../../core/services';
import {
  useTranslation,
} from '../../../core/i18n/I18nProvider';

const defaults: UserSettings = {
  show_water: true,
  show_calories: true,
  show_workout: true,
  water_start_time: '11:00',
  water_end_time: '20:30',
  remind_water: true,
  water_interval_mins: 120,
  remind_meals: true,
  meal_times: { breakfast: '07:30', lunch: '12:00', dinner: '18:30' },
  locale: 'vi',
};

function ToggleRow({
  label,
  description,
  value,
  disabled,
  onChange,
}: {
  label: string;
  description?: string;
  value: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.toggleRow}>
      <View style={styles.toggleCopy}>
        <Text style={styles.itemTitle}>{label}</Text>
        {description ? (
          <Text style={styles.itemDescription}>{description}</Text>
        ) : null}
      </View>
      <Switch
        accessibilityLabel={label}
        disabled={disabled}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.primaryTint }}
        thumbColor={value ? colors.primary : colors.mutedText}
      />
    </View>
  );
}

function TimeInput({
  label,
  value,
  onChangeText,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
}) {
  return (
    <TextField
      containerStyle={styles.timeInput}
      label={label}
      maxLength={5}
      placeholder="HH:mm"
      value={value}
      onChangeText={onChangeText}
    />
  );
}

export function SettingsScreen({ onOpenChangePassword }: { onOpenChangePassword?: () => void } = {}) {
  const { locale, setLocale, t } = useTranslation();
  const [settings, setSettings] = useState<UserSettings>(defaults);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savingTimes, setSavingTimes] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [waterStart, setWaterStart] = useState(defaults.water_start_time ?? '');
  const [waterEnd, setWaterEnd] = useState(defaults.water_end_time ?? '');
  const [mealTimes, setMealTimes] = useState({
    breakfast: '07:30',
    lunch: '12:00',
    dinner: '18:30',
  });

  useEffect(() => {
    let active = true;
    usersService
      .getSettings()
      .then(response => {
        if (!active) return;
        const loaded = { ...defaults, ...response };
        setSettings(loaded);
        setWaterStart(
          loaded.water_start_time ?? defaults.water_start_time ?? '',
        );
        setWaterEnd(loaded.water_end_time ?? defaults.water_end_time ?? '');
        setMealTimes({
          breakfast: loaded.meal_times?.breakfast ?? '07:30',
          lunch: loaded.meal_times?.lunch ?? '12:00',
          dinner: loaded.meal_times?.dinner ?? '18:30',
        });
        setError(null);
      })
      .catch(reason => {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : 'Không thể tải cài đặt. Vui lòng thử lại.',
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

  const updateSettings = async (patch: Partial<UserSettings>, key: string) => {
    setSavingKey(key);
    setError(null);
    try {
      const saved = await usersService.updateSettings(patch);
      setSettings(current => ({ ...current, ...saved, ...patch }));
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : t('Không thể lưu cài đặt. Vui lòng thử lại.'),
      );
    } finally {
      setSavingKey(null);
    }
  };

  const updateLocale = async (nextLocale: 'vi' | 'en') => {
    if (nextLocale === locale) return;
    setSavingKey('locale');
    setError(null);
    try {
      const saved = await usersService.updateLocale(nextLocale);
      setSettings(current => ({ ...current, ...saved, locale: nextLocale }));
      setLocale(nextLocale);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : t('Không thể đổi ngôn ngữ. Vui lòng thử lại.'),
      );
    } finally {
      setSavingKey(null);
    }
  };

  const saveTimes = async () => {
    const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (
      !timePattern.test(waterStart) ||
      !timePattern.test(waterEnd) ||
      waterStart >= waterEnd ||
      !Object.values(mealTimes).every(value => timePattern.test(value))
    ) {
      setError(t('Giờ bắt đầu phải trước giờ kết thúc.'));
      return;
    }
    setSavingTimes(true);
    setError(null);
    try {
      const patch: Partial<UserSettings> = {
        water_start_time: waterStart,
        water_end_time: waterEnd,
        meal_times: mealTimes,
      };
      const saved = await usersService.updateSettings(patch);
      setSettings(current => ({ ...current, ...saved, ...patch }));
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : t('Không thể lưu cài đặt. Vui lòng thử lại.'),
      );
    } finally {
      setSavingTimes(false);
    }
  };

  const setMealTime = (meal: keyof typeof mealTimes, value: string) =>
    setMealTimes(current => ({ ...current, [meal]: value }));

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : null}
        {error ? (
          <Alert
            accessibilityLabel={t('Lỗi')}
            message={t(error)}
            onDismiss={() => setError(null)}
            tone="error"
          />
        ) : null}

        <Card style={styles.introCard}>
          <Text style={styles.sectionTitle}>{t('Cài đặt cá nhân hóa')}</Text>
          <Text style={styles.itemDescription}>
            {t('Tùy chỉnh thông tin hiển thị và lời nhắc sức khỏe.')}
          </Text>
        </Card>
        <Card padding="none">
          <View style={styles.cardHeading}>
            <Text style={styles.groupTitle}>
              {t('Hiển thị trên trang chủ')}
            </Text>
          </View>
          <ToggleRow
            label={t('Dinh dưỡng')}
            description={t('Năng lượng và nhật ký ăn uống')}
            value={settings.show_calories ?? true}
            disabled={Boolean(savingKey)}
            onChange={value =>
              void updateSettings({ show_calories: value }, 'show_calories')
            }
          />
          <ToggleRow
            label={t('Nước uống')}
            description={t('Lượng nước và nhắc nhở uống nước')}
            value={settings.show_water ?? true}
            disabled={Boolean(savingKey)}
            onChange={value =>
              void updateSettings({ show_water: value }, 'show_water')
            }
          />
          <ToggleRow
            label={t('Vận động')}
            description={t('Thời gian tập và danh sách bài tập')}
            value={settings.show_workout ?? true}
            disabled={Boolean(savingKey)}
            onChange={value =>
              void updateSettings({ show_workout: value }, 'show_workout')
            }
          />
        </Card>

        <Card padding="none">
          <View style={styles.cardHeading}>
            <Text style={styles.groupTitle}>{t('Nhắc nhở')}</Text>
          </View>
          <ToggleRow
            label={t('Nhắc uống nước')}
            value={settings.remind_water ?? true}
            disabled={Boolean(savingKey)}
            onChange={value =>
              void updateSettings({ remind_water: value }, 'remind_water')
            }
          />
          <View style={styles.inlineSection}>
            <Text style={styles.itemTitle}>
              {t('Khoảng cách nhắc uống nước')}
            </Text>
            <View style={styles.chipRow}>
              {[30, 60, 90, 120].map(interval => (
                <Pressable
                  key={interval}
                  accessibilityRole="radio"
                  accessibilityState={{
                    selected: settings.water_interval_mins === interval,
                  }}
                  disabled={Boolean(savingKey)}
                  onPress={() =>
                    void updateSettings(
                      { water_interval_mins: interval },
                      'water_interval_mins',
                    )
                  }
                  style={[
                    styles.chip,
                    settings.water_interval_mins === interval &&
                      styles.chipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      settings.water_interval_mins === interval &&
                        styles.chipTextSelected,
                    ]}
                  >
                    {interval} {t('Phút')}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          <ToggleRow
            label={t('Nhắc bữa ăn')}
            value={settings.remind_meals ?? true}
            disabled={Boolean(savingKey)}
            onChange={value =>
              void updateSettings({ remind_meals: value }, 'remind_meals')
            }
          />
        </Card>

        <Card style={styles.timeCard}>
          <Text style={styles.groupTitle}>{t('Giờ nhắc nước')}</Text>
          <View style={styles.timeRow}>
            <TimeInput
              label={t('Bắt đầu')}
              value={waterStart}
              onChangeText={setWaterStart}
            />
            <TimeInput
              label={t('Kết thúc')}
              value={waterEnd}
              onChangeText={setWaterEnd}
            />
          </View>
          <Text style={styles.groupTitle}>{t('Giờ ăn')}</Text>
          <View style={styles.timeRow}>
            <TimeInput
              label={t('Bữa sáng')}
              value={mealTimes.breakfast}
              onChangeText={value => setMealTime('breakfast', value)}
            />
            <TimeInput
              label={t('Bữa trưa')}
              value={mealTimes.lunch}
              onChangeText={value => setMealTime('lunch', value)}
            />
          </View>
          <TimeInput
            label={t('Bữa tối')}
            value={mealTimes.dinner}
            onChangeText={value => setMealTime('dinner', value)}
          />
          <Button fullWidth loading={savingTimes} onPress={saveTimes}>
            {t('Lưu cài đặt')}
          </Button>
        </Card>

        <Card style={styles.languageCard}>
          <Text style={styles.groupTitle}>{t('Ngôn ngữ ứng dụng')}</Text>
          <Text style={styles.itemDescription}>
            {t('Thay đổi ngôn ngữ cho toàn bộ ứng dụng.')}
          </Text>
          <View style={styles.languageOptions}>
            {(
              [
                ['vi', t('Tiếng Việt')],
                ['en', t('Tiếng Anh')],
              ] as const
            ).map(([value, label]) => (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityLabel={label}
                accessibilityState={{ selected: locale === value }}
                disabled={Boolean(savingKey)}
                onPress={() => void updateLocale(value)}
                style={[
                  styles.languageOption,
                  locale === value && styles.languageOptionSelected,
                ]}
              >
                <Text
                  style={[
                    styles.languageLabel,
                    locale === value && styles.languageLabelSelected,
                  ]}
                >
                  {label}
                </Text>
                {savingKey === 'locale' && locale !== value ? (
                  <ActivityIndicator color={colors.primary} size="small" />
                ) : null}
              </Pressable>
            ))}
          </View>
        </Card>
        {onOpenChangePassword ? <Pressable accessibilityRole="button" onPress={onOpenChangePassword} className="min-h-14 flex-row items-center gap-3 rounded-[14px] bg-white px-4 active:opacity-75"><View className="h-9 w-9 items-center justify-center rounded-full bg-[#F2F3F0]"><Settings size={18} color={colors.primary} /></View><View className="flex-1"><Text className="text-[15px] font-semibold text-[#24312B]">{t('Đổi mật khẩu')}</Text><Text className="text-xs text-[#718096]">{t('Cập nhật mật khẩu đăng nhập')}</Text></View><ChevronRight size={19} color={colors.mutedText} /></Pressable> : null}
      </ScrollView>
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
  loader: { marginVertical: spacing.sm },
  introCard: { gap: spacing.xs },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  groupTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  itemTitle: { color: colors.text, fontSize: 14, fontWeight: '600' },
  itemDescription: { color: colors.mutedText, fontSize: 12, lineHeight: 18 },
  cardHeading: { paddingHorizontal: spacing.md, paddingTop: spacing.md },
  toggleRow: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  toggleCopy: { flex: 1, gap: 2 },
  inlineSection: { gap: spacing.sm, padding: spacing.md },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.round,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
  },
  chipText: { color: colors.mutedText, fontSize: 12, fontWeight: '600' },
  chipTextSelected: { color: colors.primary },
  timeCard: { gap: spacing.md },
  timeRow: { flexDirection: 'row', gap: spacing.md },
  timeInput: { flex: 1 },
  languageCard: { display: 'none' },
  languageOptions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  languageOption: {
    minHeight: 48,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
  },
  languageOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
  },
  languageLabel: { color: colors.mutedText, fontSize: 14, fontWeight: '600' },
  languageLabelSelected: { color: colors.primary },
});
