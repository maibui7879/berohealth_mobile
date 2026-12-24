import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CalendarDays, ChevronLeft, CircleHelp } from 'lucide-react-native';
import {
  Button,
  Card,
  ProgressBar,
  TextField,
  colors,
  radii,
  spacing,
} from '../../../components';
import {
  sessionService,
  usersService,
  wellnessService,
  type CurrentUser,
  type LegalDocuments,
  type OnboardingContext,
  type OnboardingStatus,
  type UserProfile,
  type FoodPreferenceInput,
  type UserFoodPreference,
  type WellnessModule,
} from '../../../core/services';
import { nutritionService, type FoodCatalogItem } from '../../../core/services';
import { useTranslation } from '../../../core/i18n/I18nProvider';
import { OnboardingLayout } from '../../../layouts';
import { AllergySelectionModal } from '../../profile/components/AllergySelectionModal';
import { FoodPreferenceModal } from '../../profile/components/FoodPreferenceModal';

const MODULES: Array<{
  value: WellnessModule;
  title: string;
  description: string;
}> = [
  {
    value: 'nutrition',
    title: 'Dinh dưỡng',
    description: 'Nhật ký bữa ăn, calo và gợi ý dinh dưỡng.',
  },
  {
    value: 'water',
    title: 'Nước uống',
    description: 'Theo dõi lượng nước và nhận nhắc nhở.',
  },
  {
    value: 'workout',
    title: 'Vận động',
    description: 'Theo dõi bài tập và mục tiêu vận động.',
  },
  {
    value: 'community',
    title: 'Cộng đồng',
    description: 'Bật các tính năng cộng đồng khi khả dụng.',
  },
];

const GENDERS = [
  { value: 'FEMALE', label: 'Nữ' },
  { value: 'MALE', label: 'Nam' },
  { value: 'OTHER', label: 'Khác' },
] as const;
const ACTIVITIES = [
  { value: 'SEDENTARY', label: 'Ít vận động' },
  { value: 'LIGHT', label: 'Vận động nhẹ' },
  { value: 'MODERATE', label: 'Vận động vừa' },
  { value: 'ACTIVE', label: 'Rất năng động' },
] as const;
const GOALS = [
  { value: 'LOSE_WEIGHT', label: 'Giảm cân' },
  { value: 'MAINTAIN', label: 'Duy trì' },
  { value: 'GAIN_MUSCLE', label: 'Tăng cơ' },
] as const;
const DIETS = [
  { value: 'STANDARD', label: 'Cân bằng' },
  { value: 'VEGAN', label: 'Thuần chay' },
  { value: 'VEGETARIAN', label: 'Ăn chay' },
  { value: 'KETO', label: 'Keto' },
  { value: 'PALEO', label: 'Paleo' },
  { value: 'HALAL', label: 'Halal' },
] as const;
type DietType = (typeof DIETS)[number]['value'];

type Stage =
  | 'consent'
  | 'modules'
  | 'profile'
  | 'goals'
  | 'personalization'
  | 'complete';

interface OnboardingScreenProps {
  initialUser: CurrentUser;
  initialContext: OnboardingContext;
  onComplete: () => void;
  onDecline: () => void;
}

function isOneOf<T extends string>(
  value: string | null | undefined,
  options: readonly { value: T }[],
): value is T {
  return options.some(option => option.value === value);
}

function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null;
}

function formatDate(date: Date | null): string {
  if (!date) return '';
  return `${String(date.getDate()).padStart(2, '0')} / ${String(
    date.getMonth() + 1,
  ).padStart(2, '0')} / ${date.getFullYear()}`;
}

function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(date.getDate()).padStart(2, '0')}`;
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function missingFields(status: OnboardingStatus): Set<string> {
  return new Set(
    Object.values(status.missing_fields).flatMap(fields => fields ?? []),
  );
}

function hasMissingFields(status: OnboardingStatus): boolean {
  return missingFields(status).size > 0;
}

function getErrorMessage(reason: unknown): string {
  return reason instanceof Error
    ? reason.message
    : 'Không thể lưu thông tin. Vui lòng thử lại.';
}

function DateColumn({
  label,
  values,
  selected,
  onSelect,
}: {
  label: string;
  values: number[];
  selected: number;
  onSelect: (value: number) => void;
}) {
  return (
    <View style={styles.dateColumn}>
      <Text style={styles.dateColumnLabel}>{label}</Text>
      <ScrollView
        style={styles.dateScroll}
        showsVerticalScrollIndicator={false}
      >
        {values.map(value => (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityLabel={`${label} ${value}`}
            accessibilityState={{ selected: selected === value }}
            onPress={() => onSelect(value)}
            style={[
              styles.dateOption,
              selected === value && styles.dateOptionSelected,
            ]}
          >
            <Text
              style={[
                styles.dateOptionText,
                selected === value && styles.dateOptionTextSelected,
              ]}
            >
              {String(value).padStart(2, '0')}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

function BirthDatePicker({
  value,
  onChange,
}: {
  value: Date | null;
  onChange: (date: Date) => void;
}) {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value ?? new Date(currentYear - 30, 0, 1));
  const years = Array.from({ length: 121 }, (_, index) => currentYear - index);
  const days = Array.from(
    { length: daysInMonth(draft.getFullYear(), draft.getMonth() + 1) },
    (_, index) => index + 1,
  );
  const months = Array.from({ length: 12 }, (_, index) => index + 1);

  const updateDraft = (year: number, month: number, day: number) => {
    setDraft(
      new Date(year, month - 1, Math.min(day, daysInMonth(year, month))),
    );
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          value ? `${t('Ngày sinh')} ${formatDate(value)}` : t('Chọn ngày sinh')
        }
        onPress={() => {
          setDraft(value ?? new Date(currentYear - 30, 0, 1));
          setOpen(true);
        }}
        style={styles.dateButton}
      >
        <CalendarDays size={20} color={colors.mutedText} />
        <Text style={[styles.dateButtonText, !value && styles.placeholder]}>
          {value ? formatDate(value) : t('Chọn ngày sinh')}
        </Text>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('Đóng bộ chọn ngày')}
            onPress={() => setOpen(false)}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('Chọn ngày sinh')}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('Đóng')}
                onPress={() => setOpen(false)}
                hitSlop={8}
              >
                <Text style={styles.modalClose}>{t('Đóng')}</Text>
              </Pressable>
            </View>
            <View style={styles.dateColumns}>
              <DateColumn
                label={t('Ngày')}
                values={days}
                selected={draft.getDate()}
                onSelect={day =>
                  updateDraft(draft.getFullYear(), draft.getMonth() + 1, day)
                }
              />
              <DateColumn
                label={t('Tháng')}
                values={months}
                selected={draft.getMonth() + 1}
                onSelect={month =>
                  updateDraft(draft.getFullYear(), month, draft.getDate())
                }
              />
              <DateColumn
                label={t('Năm')}
                values={years}
                selected={draft.getFullYear()}
                onSelect={year =>
                  updateDraft(year, draft.getMonth() + 1, draft.getDate())
                }
              />
            </View>
            <Button
              fullWidth
              size="large"
              onPress={() => {
                onChange(draft);
                setOpen(false);
              }}
            >
              {t('Xác nhận')}
            </Button>
          </View>
        </View>
      </Modal>
    </>
  );
}

function OptionCard({
  title,
  description,
  selected,
  onPress,
}: {
  title: string;
  description?: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={title}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.optionCard, selected && styles.optionCardSelected]}
    >
      <View style={styles.optionCopy}>
        <Text style={styles.optionTitle}>{title}</Text>
        {description ? (
          <Text style={styles.optionDescription}>{description}</Text>
        ) : null}
      </View>
      <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
        {selected ? <Text style={styles.checkmark}>✓</Text> : null}
      </View>
    </Pressable>
  );
}

function ChoiceRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{t(label)}</Text>
      <View style={styles.choiceRow}>
        {options.map(option => {
          const selected = value === option.value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={t(option.label)}
              accessibilityState={{ selected }}
              onPress={() => onChange(option.value)}
              style={[styles.choice, selected && styles.choiceSelected]}
            >
              <Text
                style={[
                  styles.choiceText,
                  selected && styles.choiceTextSelected,
                ]}
              >
                {t(option.label)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function LegalContent({
  legal,
  accepted,
  onAcceptChange,
}: {
  legal: LegalDocuments;
  accepted: boolean;
  onAcceptChange: () => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <Text style={styles.paragraph}>
        {t('Phiên bản điều khoản:')} {legal.version}
      </Text>
      <Card style={styles.legalCard}>
        <Text style={styles.cardTitle}>{t('Điều khoản sử dụng')}</Text>
        <Text style={styles.paragraph}>{legal.terms}</Text>
      </Card>
      <Card style={styles.legalCard}>
        <Text style={styles.cardTitle}>{t('Quyền riêng tư')}</Text>
        <Text style={styles.paragraph}>{legal.privacy}</Text>
      </Card>
      <Card style={styles.legalCard}>
        <Text style={styles.cardTitle}>{t('Lưu ý y tế')}</Text>
        <Text style={styles.paragraph}>{legal.medical_disclaimer}</Text>
      </Card>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={t(
          'Đồng ý điều khoản, quyền riêng tư và lưu ý y tế',
        )}
        accessibilityState={{ checked: accepted }}
        onPress={onAcceptChange}
        style={styles.consentOption}
      >
        <View style={[styles.checkbox, accepted && styles.checkboxSelected]}>
          {accepted ? <Text style={styles.checkmark}>✓</Text> : null}
        </View>
        <Text style={styles.consentText}>
          {t('Tôi đã đọc và đồng ý với các nội dung trên.')}
        </Text>
      </Pressable>
    </>
  );
}

type MetricKey = 'bmr' | 'tdee' | 'calories' | 'water';

const METRIC_DETAILS: Record<
  MetricKey,
  { title: string; unit: string; description: string; guidance: string }
> = {
  bmr: {
    title: 'Năng lượng cơ bản (BMR)',
    unit: 'kcal/ngày',
    description:
      'Lượng năng lượng cơ thể cần để duy trì các hoạt động sống cơ bản khi nghỉ ngơi, như hô hấp và tuần hoàn.',
    guidance:
      'Đây là ước tính nền tảng, không phải lượng calo bạn nên ăn mỗi ngày.',
  },
  tdee: {
    title: 'Nhu cầu năng lượng (TDEE)',
    unit: 'kcal/ngày',
    description:
      'Tổng năng lượng cơ thể ước tính tiêu hao mỗi ngày, bao gồm BMR và mức độ vận động của bạn.',
    guidance:
      'TDEE có thể thay đổi khi cân nặng, thói quen hoặc mức độ vận động thay đổi.',
  },
  calories: {
    title: 'Mục tiêu calo mỗi ngày',
    unit: 'kcal/ngày',
    description:
      'Mức năng lượng tham khảo mỗi ngày dựa trên hồ sơ và mục tiêu sức khỏe bạn đã chọn.',
    guidance:
      'Hãy xem đây là mục tiêu tham khảo; nhu cầu thực tế có thể khác nhau giữa mỗi người.',
  },
  water: {
    title: 'Mục tiêu nước mỗi ngày',
    unit: 'ml/ngày',
    description:
      'Lượng chất lỏng tham khảo cần bổ sung trong ngày, được ước tính từ hồ sơ và mục tiêu của bạn.',
    guidance:
      'Thời tiết, mồ hôi, bệnh lý và chỉ định chuyên môn có thể làm thay đổi nhu cầu nước.',
  },
};

function Metric({
  label,
  value,
  metricKey,
  onInfo,
}: {
  label: string;
  value: number | null;
  metricKey: MetricKey;
  onInfo: (metricKey: MetricKey) => void;
}) {
  const { t, locale } = useTranslation();
  return (
    <Card
      accessibilityLabel={`${t(label)}: ${
        value === null ? t('Chưa thể tính') : value
      }`}
      style={styles.metricCard}
    >
      <View style={styles.metricHeader}>
        <Text style={styles.metricLabel}>{t(label)}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(`Giải thích ${label}`)}
          hitSlop={8}
          onPress={() => onInfo(metricKey)}
          style={({ pressed }) => [
            styles.metricHelpButton,
            pressed && styles.metricHelpButtonPressed,
          ]}
        >
          <CircleHelp
            accessibilityElementsHidden
            importantForAccessibility="no"
            size={19}
            color={colors.primary}
            strokeWidth={2}
          />
        </Pressable>
      </View>
      <Text style={styles.metricValue}>
        {value === null
          ? t('Chưa thể tính')
          : value.toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US')}
      </Text>
    </Card>
  );
}

export function OnboardingScreen({
  initialUser,
  initialContext,
  onComplete,
  onDecline,
}: OnboardingScreenProps) {
  const { t } = useTranslation();
  const profile = initialUser.profile;
  const [context, setContext] = useState(initialContext);
  const [stage, setStage] = useState<Stage>(
    initialContext.consent.accepted ? 'modules' : 'consent',
  );
  const [selectedModules, setSelectedModules] = useState<WellnessModule[]>(
    initialContext.onboarding.enabled_modules,
  );
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedMetric, setSelectedMetric] = useState<MetricKey | null>(null);

  const [height, setHeight] = useState(
    profile?.height_cm == null ? '' : String(profile.height_cm),
  );
  const [weight, setWeight] = useState(
    profile?.current_weight_kg == null ? '' : String(profile.current_weight_kg),
  );
  const [birthDate, setBirthDate] = useState(() =>
    parseDate(profile?.date_of_birth),
  );
  const [gender, setGender] = useState<string | null>(profile?.gender ?? null);
  const [activity, setActivity] = useState<string | null>(
    profile?.activity_level ?? null,
  );
  const [goal, setGoal] = useState<string | null>(profile?.goal_type ?? null);
  const [diet, setDiet] = useState<DietType>(() =>
    isOneOf(profile?.diet_type, DIETS) ? profile.diet_type : 'STANDARD',
  );
  const [hydrationRestricted, setHydrationRestricted] = useState(
    profile?.hydration_restricted ?? false,
  );
  const [foodPreferences, setFoodPreferences] = useState<
    UserFoodPreference[]
  >(initialUser.food_preferences ?? []);
  const [foodQuery, setFoodQuery] = useState('');
  const [foodResults, setFoodResults] = useState<FoodCatalogItem[]>([]);
  const [foodSearching, setFoodSearching] = useState(false);
  const [foodSearchError, setFoodSearchError] = useState<string | null>(null);
  const [foodPickerOpen, setFoodPickerOpen] = useState(false);
  const [allergies, setAllergies] = useState<string[]>(() =>
    (initialUser.allergies ?? []).map(item =>
      typeof item === 'string' ? item : item.allergen_name,
    ),
  );
  const [allergyPickerOpen, setAllergyPickerOpen] = useState(false);

  const missing = missingFields(context.onboarding);
  const supportedFields = new Set([
    'date_of_birth',
    'gender',
    'height_cm',
    'current_weight_kg',
    'activity_level',
    'goal_type',
  ]);
  const unsupportedFields = [...missing].filter(
    field => !supportedFields.has(field),
  );
  const needsDate = missing.has('date_of_birth');
  const needsGender = missing.has('gender');
  const needsHeight = missing.has('height_cm');
  const needsWeight = missing.has('current_weight_kg');
  const needsActivity = missing.has('activity_level');
  const needsGoal = missing.has('goal_type');

  useEffect(() => {
    if (stage !== 'personalization' || foodQuery.trim().length < 2) {
      setFoodResults([]);
      setFoodSearchError(null);
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      setFoodSearching(true);
      setFoodSearchError(null);
      nutritionService
        .searchFoods({ q: foodQuery.trim(), limit: 8 })
        .then(results => {
          if (active) setFoodResults(results);
        })
        .catch(() => {
          if (active) setFoodResults([]);
          if (active) setFoodSearchError('Không thể tải danh sách món. Vui lòng thử lại.');
        })
        .finally(() => {
          if (active) setFoodSearching(false);
        });
    }, 350);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [foodQuery, stage]);

  const refreshContext = async () => {
    const refreshed = await sessionService.loadOnboardingContext();
    setContext(refreshed);
    setSelectedModules(refreshed.onboarding.enabled_modules);
    return refreshed;
  };

  const withSaving = async (action: () => Promise<void>) => {
    setSaving(true);
    setError(null);
    try {
      await action();
    } catch (reason) {
      setError(t(getErrorMessage(reason)));
    } finally {
      setSaving(false);
    }
  };

  const acceptLegal = () =>
    withSaving(async () => {
      const legal = context.legal;
      if (!legal) throw new Error(t('Không tải được điều khoản hiện hành.'));
      await wellnessService.acceptConsent(legal.version);
      const refreshed = await refreshContext();
      if (!refreshed.consent.accepted) {
        throw new Error(t('Máy chủ chưa ghi nhận đồng ý điều khoản.'));
      }
      setStage('modules');
    });

  const saveModules = () =>
    withSaving(async () => {
      const profileUpdate: Partial<UserProfile> = {
        enabled_modules: selectedModules,
      };
      if (selectedModules.includes('water')) {
        profileUpdate.hydration_restricted = hydrationRestricted;
      }
      if (selectedModules.includes('nutrition')) {
        profileUpdate.diet_type = diet;
      }
      await usersService.updateProfile(profileUpdate);
      const refreshed = await refreshContext();
      setStage(
        !refreshed.consent.accepted
          ? 'consent'
          : hasMissingFields(refreshed.onboarding)
          ? 'profile'
          : selectedModules.includes('nutrition')
          ? 'personalization'
          : 'complete',
      );
    });

  const saveProfile = () =>
    withSaving(async () => {
      if (unsupportedFields.length) {
        throw new Error(
          `Backend yêu cầu trường chưa được ứng dụng hỗ trợ: ${unsupportedFields.join(
            ', ',
          )}.`,
        );
      }
      const update: Partial<UserProfile> = {};
      if (needsDate) {
        if (!birthDate || birthDate.getTime() > Date.now()) {
          throw new Error(t('Vui lòng nhập ngày sinh hợp lệ.'));
        }
        update.date_of_birth = toIsoDate(birthDate);
      }
      if (needsGender) {
        if (!isOneOf(gender, GENDERS)) {
          throw new Error(t('Vui lòng chọn giới tính.'));
        }
        update.gender = gender;
      }
      if (needsHeight) {
        const value = Number(height.replace(',', '.'));
        if (!Number.isFinite(value) || value < 30 || value > 300) {
          throw new Error(t('Chiều cao phải trong khoảng 30–300 cm.'));
        }
        update.height_cm = value;
      }
      if (needsWeight) {
        const value = Number(weight.replace(',', '.'));
        if (!Number.isFinite(value) || value < 1 || value > 500) {
          throw new Error(t('Cân nặng phải trong khoảng 1–500 kg.'));
        }
        update.current_weight_kg = value;
      }
      if (needsActivity) {
        if (!isOneOf(activity, ACTIVITIES)) {
          throw new Error(t('Vui lòng chọn mức độ vận động.'));
        }
        update.activity_level = activity as UserProfile['activity_level'];
      }
      if (needsGoal) {
        if (!isOneOf(goal, GOALS)) {
          throw new Error(t('Vui lòng chọn mục tiêu.'));
        }
        update.goal_type = goal as UserProfile['goal_type'];
      }
      await usersService.updateProfile(update);
      const refreshed = await refreshContext();
      setStage(
        !refreshed.consent.accepted
          ? 'consent'
          : hasMissingFields(refreshed.onboarding)
          ? 'profile'
          : 'complete',
      );
    });

  const savePersonal = () =>
    withSaving(async () => {
      if (unsupportedFields.length) {
        throw new Error(
          `Backend yêu cầu trường chưa được ứng dụng hỗ trợ: ${unsupportedFields.join(
            ', ',
          )}.`,
        );
      }
      const update: Partial<UserProfile> = {};
      if (needsDate) {
        if (!birthDate || birthDate.getTime() > Date.now()) {
          throw new Error(t('Vui lòng nhập ngày sinh hợp lệ.'));
        }
        update.date_of_birth = toIsoDate(birthDate);
      }
      if (needsGender) {
        if (!isOneOf(gender, GENDERS)) {
          throw new Error(t('Vui lòng chọn giới tính.'));
        }
        update.gender = gender;
      }
      if (needsHeight) {
        const value = Number(height.replace(',', '.'));
        if (!Number.isFinite(value) || value < 30 || value > 300) {
          throw new Error(t('Chiều cao phải trong khoảng 30–300 cm.'));
        }
        update.height_cm = value;
      }
      if (needsWeight) {
        const value = Number(weight.replace(',', '.'));
        if (!Number.isFinite(value) || value < 1 || value > 500) {
          throw new Error(t('Cân nặng phải trong khoảng 1–500 kg.'));
        }
        update.current_weight_kg = value;
      }
      if (Object.keys(update).length > 0) {
        await usersService.updateProfile(update);
      }
      await refreshContext();
      setStage('goals');
    });

  const saveGoals = () =>
    withSaving(async () => {
      if (needsActivity && !isOneOf(activity, ACTIVITIES)) {
        throw new Error(t('Vui lòng chọn mức độ vận động.'));
      }
      if (needsGoal && !isOneOf(goal, GOALS)) {
        throw new Error(t('Vui lòng chọn mục tiêu.'));
      }
      const update: Partial<UserProfile> = {};
      if (needsActivity) {
        update.activity_level = activity as UserProfile['activity_level'];
      }
      if (needsGoal) {
        update.goal_type = goal as UserProfile['goal_type'];
      }
      if (Object.keys(update).length > 0) {
        await usersService.updateProfile(update);
      }
      await refreshContext();
      setStage(selectedModules.includes('nutrition') ? 'personalization' : 'complete');
    });

  const toggleFoodPreference = (
    food: FoodCatalogItem,
    preference: FoodPreferenceInput['preference'],
  ) => {
    setFoodPreferences(current => {
      const existing = current.find(item => item.food_id === food.id);
      if (existing?.preference === preference) {
        return current.filter(item => item.id !== existing.id);
      }
      const next: UserFoodPreference = {
        id: existing?.id ?? `draft-${food.id}`,
        food_id: food.id,
        food_name_vi: food.display_name_vi || food.food_name_vi,
        food_name_en: food.food_name_en,
        preference,
      };
      return [...current.filter(item => item.food_id !== food.id), next];
    });
  };

  const addCustomFoodPreference = (
    preference: FoodPreferenceInput['preference'],
  ) => {
    const name = foodQuery.trim();
    if (!name) return;
    setFoodPreferences(current => {
      const existing = current.find(
        item =>
          item.food_id === null &&
          item.food_name_vi.toLocaleLowerCase() === name.toLocaleLowerCase(),
      );
      if (existing?.preference === preference) {
        return current.filter(item => item.id !== existing.id);
      }
      return [
        ...current.filter(
          item =>
            item.food_id !== null ||
            item.food_name_vi.toLocaleLowerCase() !== name.toLocaleLowerCase(),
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

  const savePersonalization = () =>
    withSaving(async () => {
      await Promise.all([
        usersService.updateFoodPreferences(
          foodPreferences.map(item => ({
            ...(item.food_id
              ? { food_id: item.food_id }
              : { food_name_vi: item.food_name_vi }),
            preference: item.preference,
          })),
        ),
        usersService.updateAllergies(allergies),
      ]);
      setStage('complete');
    });

  const toggleModule = (module: WellnessModule) => {
    setSelectedModules(current =>
      current.includes(module)
        ? current.filter(value => value !== module)
        : [...current, module],
    );
  };

  const stageIndex =
    stage === 'consent'
      ? 1
      : stage === 'modules'
      ? context.consent.accepted
        ? 1
        : 2
      : stage === 'profile'
      ? context.consent.accepted
        ? 2
        : 3
      : stage === 'goals'
      ? context.consent.accepted
        ? 3
        : 4
      : stage === 'personalization'
      ? context.consent.accepted
        ? 4
        : 5
      : context.consent.accepted
      ? 5
      : 6;
  const stageTotal = context.consent.accepted ? 5 : 6;

  return (
    <KeyboardAvoidingView
      style={styles.keyboardAvoiding}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <OnboardingLayout>
        <View style={styles.container}>
          <View style={styles.header}>
            {stage !== 'consent' && stage !== 'modules' ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  stage === 'profile'
                    ? t('Quay lại chọn tính năng')
                    : t('Điều chỉnh tính năng')
                }
                disabled={saving}
                onPress={() => {
                  setError(null);
                  setStage(
                    stage === 'profile'
                      ? 'modules'
                      : stage === 'goals'
                      ? 'profile'
                      : stage === 'personalization'
                      ? 'goals'
                      : 'personalization',
                  );
                }}
                hitSlop={8}
                style={styles.headerButton}
              >
                <ChevronLeft size={25} color={colors.text} />
              </Pressable>
            ) : (
              <View style={styles.headerButton} />
            )}
            <Text style={styles.stepLabel}>
              {t('Thiết lập').toLocaleUpperCase()} {stageIndex}/{stageTotal}
            </Text>
            <View style={styles.headerButton} />
          </View>

          <ProgressBar
            value={stageIndex}
            max={stageTotal}
            height={5}
            trackColor={colors.border}
            accessibilityLabel={`${t('Tiến độ thiết lập')} ${stageIndex} ${t(
              'trên',
            )} ${stageTotal}`}
            style={styles.progress}
          />

          <Text style={styles.title}>
            {stage === 'consent'
              ? t('Thông tin và quyền riêng tư')
              : stage === 'modules'
              ? t('Chọn tính năng bạn cần')
              : stage === 'profile'
              ? t('Thông tin cá nhân')
              : stage === 'goals'
              ? t('Mục tiêu và lối sống')
              : stage === 'personalization'
              ? t('Cá nhân hóa khẩu vị')
              : t('Thiết lập đã sẵn sàng')}
          </Text>
          <Text style={styles.subtitle}>
            {stage === 'consent'
              ? t(
                  'Vui lòng xem các thông tin do máy chủ cung cấp trước khi tiếp tục.',
                )
              : stage === 'modules'
              ? t('Lựa chọn này quyết định những thông tin hồ sơ cần thiết.')
              : stage === 'profile'
              ? t(
                  'Nhập các thông tin cơ bản để tính chỉ số phù hợp.',
                )
              : stage === 'goals'
              ? t('Cho biết mục tiêu và mức độ vận động của bạn.')
              : stage === 'personalization'
              ? t('Chọn món bạn thích hoặc không muốn được gợi ý.')
              : t('Các chỉ số dưới đây được máy chủ tính từ hồ sơ của bạn.')}
          </Text>

          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}

          {stage === 'consent' ? (
            <ScrollView
              style={styles.content}
              contentContainerStyle={styles.contentInner}
              showsVerticalScrollIndicator={false}
            >
              {context.legal ? (
                <LegalContent
                  legal={context.legal}
                  accepted={acceptedLegal}
                  onAcceptChange={() => setAcceptedLegal(value => !value)}
                />
              ) : (
                <Text style={styles.error}>
                  {t('Chưa tải được nội dung pháp lý hiện hành.')}
                </Text>
              )}
            </ScrollView>
          ) : stage === 'modules' ? (
            <ScrollView
              style={styles.content}
              contentContainerStyle={styles.contentInner}
              showsVerticalScrollIndicator={false}
            >
              {MODULES.map(module => (
                <OptionCard
                  key={module.value}
                  title={t(module.title)}
                  description={t(module.description)}
                  selected={selectedModules.includes(module.value)}
                  onPress={() => toggleModule(module.value)}
                />
              ))}
              {selectedModules.includes('nutrition') ? (
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>
                    {t('Chế độ ăn (không bắt buộc)')}
                  </Text>
                  <View style={styles.chipRow}>
                    {DIETS.map(option => {
                      const selected = diet === option.value;
                      return (
                        <Pressable
                          key={option.value}
                          accessibilityRole="radio"
                          accessibilityLabel={t(option.label)}
                          accessibilityState={{ selected }}
                          onPress={() => setDiet(option.value)}
                          style={[styles.chip, selected && styles.chipSelected]}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              selected && styles.chipTextSelected,
                            ]}
                          >
                            {t(option.label)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}
              {selectedModules.includes('water') ? (
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityLabel={t(
                    'Tôi có hạn chế nước theo chỉ định chuyên môn',
                  )}
                  accessibilityState={{ checked: hydrationRestricted }}
                  onPress={() => setHydrationRestricted(value => !value)}
                  style={styles.restrictionOption}
                >
                  <View
                    style={[
                      styles.checkbox,
                      hydrationRestricted && styles.checkboxSelected,
                    ]}
                  >
                    {hydrationRestricted ? (
                      <Text style={styles.checkmark}>✓</Text>
                    ) : null}
                  </View>
                  <Text style={styles.consentText}>
                    {t(
                      'Tôi có hạn chế nước theo chỉ định chuyên môn hoặc tình trạng sức khỏe cần tư vấn riêng.',
                    )}
                  </Text>
                </Pressable>
              ) : null}
              <Text style={styles.disclaimer}>
                {context.onboarding.disclaimer}
              </Text>
            </ScrollView>
          ) : stage === 'profile' || stage === 'goals' ? (
            <ScrollView
              style={styles.content}
              contentContainerStyle={styles.contentInner}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {unsupportedFields.length ? (
                <Text style={styles.error}>
                  {t(
                    'Backend yêu cầu các trường chưa được phiên bản ứng dụng này hỗ trợ:',
                  )}{' '}
                  {unsupportedFields.join(', ')}.
                </Text>
              ) : null}
              {stage === 'profile' &&
              (needsDate || needsGender || needsHeight || needsWeight) ? (
                <Card style={styles.fieldCard}>
                  <Text style={styles.cardTitle}>{t('Thông tin cá nhân')}</Text>
                  {needsHeight || needsWeight ? (
                    <View style={styles.inputRow}>
                      {needsHeight ? (
                        <TextField
                          containerStyle={styles.halfInput}
                          label={t('Chiều cao (cm)')}
                          value={height}
                          onChangeText={setHeight}
                          placeholder="168"
                          keyboardType="decimal-pad"
                          accessibilityLabel={t('Chiều cao tính bằng centimet')}
                        />
                      ) : null}
                      {needsWeight ? (
                        <TextField
                          containerStyle={styles.halfInput}
                          label={t('Cân nặng (kg)')}
                          value={weight}
                          onChangeText={setWeight}
                          placeholder="62.5"
                          keyboardType="decimal-pad"
                          accessibilityLabel={t('Cân nặng tính bằng kilogram')}
                        />
                      ) : null}
                    </View>
                  ) : null}
                  {needsDate ? (
                    <View style={styles.fieldGroup}>
                      <Text style={styles.fieldLabel}>{t('Ngày sinh')}</Text>
                      <BirthDatePicker
                        value={birthDate}
                        onChange={setBirthDate}
                      />
                    </View>
                  ) : null}
                  {needsGender ? (
                    <ChoiceRow
                      label={t('Giới tính')}
                      options={GENDERS}
                      value={isOneOf(gender, GENDERS) ? gender : null}
                      onChange={setGender}
                    />
                  ) : null}
                </Card>
              ) : null}
              {stage === 'goals' && (needsActivity || needsGoal) ? (
                <Card style={styles.fieldCard}>
                  {needsActivity ? (
                    <ChoiceRow
                      label={t('Mức độ vận động')}
                      options={ACTIVITIES}
                      value={isOneOf(activity, ACTIVITIES) ? activity : null}
                      onChange={setActivity}
                    />
                  ) : null}
                  {needsGoal ? (
                    <ChoiceRow
                      label={t('Mục tiêu')}
                      options={GOALS}
                      value={isOneOf(goal, GOALS) ? goal : null}
                      onChange={setGoal}
                    />
                  ) : null}
                </Card>
              ) : null}
              <Text style={styles.disclaimer}>
                {context.onboarding.disclaimer}
              </Text>
            </ScrollView>
          ) : stage === 'personalization' ? (
            <ScrollView
              style={styles.content}
              contentContainerStyle={styles.contentInner}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Card style={styles.foodPreferenceCard}>
                <Text style={styles.cardTitle}>{t('Sở thích món ăn')}</Text>
                <Text style={styles.paragraph}>
                  {t('Chọn món bạn thích hoặc không muốn được gợi ý. Bạn có thể thay đổi lựa chọn này sau trong hồ sơ.')}
                </Text>
                <Button
                  fullWidth
                  onPress={() => setFoodPickerOpen(true)}
                  variant="secondary"
                >
                  {foodPreferences.length ? t('Chỉnh sửa món đã chọn') : t('Chọn món ăn')}
                </Button>
                {foodPreferences.length ? (
                  <View style={styles.selectedFoodSummary}>
                    <Text style={styles.optionDescription}>
                      {foodPreferences.length} {t('món đã chọn')}
                    </Text>
                    <Text style={styles.selectedFoodNames} numberOfLines={2}>
                      {foodPreferences.map(item => item.food_name_vi).join(', ')}
                    </Text>
                  </View>
                ) : null}
              </Card>
              <Card style={styles.foodPreferenceCard}>
                <Text style={styles.cardTitle}>{t('Dị ứng')}</Text>
                <Text style={styles.paragraph}>
                  {t('Chọn thực phẩm gây dị ứng để hồ sơ của bạn được cá nhân hóa phù hợp hơn.')}
                </Text>
                <Button
                  fullWidth
                  onPress={() => setAllergyPickerOpen(true)}
                  variant="secondary"
                >
                  {allergies.length ? t('Chỉnh sửa dị ứng đã chọn') : t('Chọn dị ứng')}
                </Button>
                {allergies.length ? (
                  <View style={styles.selectedFoodSummary}>
                    <Text style={styles.optionDescription}>
                      {allergies.length} {t('dị ứng đã chọn')}
                    </Text>
                    <Text style={styles.selectedFoodNames} numberOfLines={2}>
                      {allergies.join(', ')}
                    </Text>
                  </View>
                ) : null}
              </Card>
              <View style={styles.hiddenFoodEditor}>
              <Card style={styles.fieldCard}>
                <Text style={styles.cardTitle}>{t('Món ăn của bạn')}</Text>
                <Text style={styles.paragraph}>
                  {t('Tìm trong catalog rồi chọn Thích hoặc Không thích. Bạn cũng có thể nhập món chưa có trong catalog.')}
                </Text>
                <TextField
                  label={t('Tìm món ăn')}
                  value={foodQuery}
                  onChangeText={setFoodQuery}
                  placeholder={t('Ví dụ: phở, cá hồi')}
                  accessibilityLabel={t('Tìm món ăn trong catalog')}
                />
                {foodSearching ? (
                  <Text style={styles.paragraph}>{t('Đang tìm món...')}</Text>
                ) : null}
                {foodResults.map(food => (
                  <View key={food.id} style={styles.foodResult}>
                    <View style={styles.optionCopy}>
                      <Text style={styles.optionTitle}>
                        {food.display_name_vi || food.food_name_vi}
                      </Text>
                      <Text style={styles.optionDescription}>
                        {food.kcal_100g} kcal/100g
                      </Text>
                    </View>
                    <View style={styles.foodActions}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${t('Thích')} ${food.display_name_vi || food.food_name_vi}`}
                        onPress={() => toggleFoodPreference(food, 'LIKE')}
                        style={styles.foodAction}
                      >
                        <Text style={styles.foodActionText}>{t('Thích')}</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${t('Không thích')} ${food.display_name_vi || food.food_name_vi}`}
                        onPress={() => toggleFoodPreference(food, 'DISLIKE')}
                        style={styles.foodAction}
                      >
                        <Text style={styles.foodActionText}>{t('Không thích')}</Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
                {foodQuery.trim().length >= 2 && foodResults.length === 0 && !foodSearching ? (
                  <View style={styles.customFoodRow}>
                    <Text style={styles.paragraph}>
                      {t('Chưa có món phù hợp? Thêm món này:')} “{foodQuery.trim()}”
                    </Text>
                    <View style={styles.foodActions}>
                      <Button size="small" onPress={() => addCustomFoodPreference('LIKE')}>
                        {t('Thích')}
                      </Button>
                      <Button size="small" variant="secondary" onPress={() => addCustomFoodPreference('DISLIKE')}>
                        {t('Không thích')}
                      </Button>
                    </View>
                  </View>
                ) : null}
              </Card>
              </View>
              {foodPreferences.length > 0 ? (
                <Card style={styles.fieldCard}>
                  <Text style={styles.cardTitle}>{t('Đã chọn')}</Text>
                  {foodPreferences.map(item => (
                    <View key={item.id} style={styles.selectedFoodRow}>
                      <Text style={styles.optionTitle}>{item.food_name_vi}</Text>
                      <Text style={styles.preferenceBadge}>
                        {item.preference === 'LIKE' ? t('Thích') : t('Không thích')}
                      </Text>
                    </View>
                  ))}
                </Card>
              ) : null}
              <Text style={styles.disclaimer}>
                {t('Bạn có thể thay đổi các lựa chọn này trong hồ sơ sau này.')}
              </Text>
            </ScrollView>
          ) : (
            <ScrollView
              style={styles.content}
              contentContainerStyle={styles.contentInner}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.metricGrid}>
                <Metric
                  label="Năng lượng cơ bản (BMR)"
                  metricKey="bmr"
                  onInfo={setSelectedMetric}
                  value={context.onboarding.metrics.bmr}
                />
                <Metric
                  label="Nhu cầu năng lượng (TDEE)"
                  metricKey="tdee"
                  onInfo={setSelectedMetric}
                  value={context.onboarding.metrics.tdee}
                />
                <Metric
                  label="Mục tiêu calo mỗi ngày"
                  metricKey="calories"
                  onInfo={setSelectedMetric}
                  value={context.onboarding.metrics.daily_kcal_target}
                />
                <Metric
                  label="Mục tiêu nước mỗi ngày"
                  metricKey="water"
                  onInfo={setSelectedMetric}
                  value={context.onboarding.metrics.daily_water_target}
                />
              </View>
              {context.onboarding.metrics
                .hydration_requires_professional_advice ? (
                <Text style={styles.disclaimer}>
                  {t(
                    'Bạn đã khai báo cần tư vấn chuyên môn về lượng nước. Ứng dụng sẽ không tự tính mục tiêu nước.',
                  )}
                </Text>
              ) : null}
              <Text style={styles.disclaimer}>
                {context.onboarding.disclaimer}
              </Text>
            </ScrollView>
          )}

          <View style={styles.footer}>
            {stage === 'consent' ? (
              <>
                <Button
                  fullWidth
                  size="large"
                  loading={saving}
                  disabled={!acceptedLegal || !context.legal}
                  onPress={acceptLegal}
                >
                  {t('Đồng ý và tiếp tục')}
                </Button>
                <Button
                  variant="text"
                  fullWidth
                  disabled={saving}
                  onPress={onDecline}
                  style={styles.declineButton}
                >
                  {t('Không đồng ý')}
                </Button>
              </>
            ) : stage === 'modules' ? (
              <Button
                fullWidth
                size="large"
                loading={saving}
                onPress={saveModules}
              >
                {t('Tiếp tục')}
              </Button>
            ) : stage === 'profile' ? (
              <Button
                fullWidth
                size="large"
                loading={saving}
                disabled={unsupportedFields.length > 0}
                onPress={savePersonal}
              >
                {t('Lưu hồ sơ')}
              </Button>
            ) : stage === 'goals' ? (
              <Button
                fullWidth
                size="large"
                loading={saving}
                onPress={saveGoals}
              >
                {t('Tiếp tục')}
              </Button>
            ) : stage === 'personalization' ? (
              <Button
                fullWidth
                size="large"
                loading={saving}
                onPress={savePersonalization}
              >
                {t('Lưu cá nhân hóa')}
              </Button>
            ) : (
              <Button fullWidth size="large" onPress={onComplete}>
                {t('Bắt đầu sử dụng')}
              </Button>
            )}
          </View>
        </View>
        <FoodPreferenceModal
          error={foodSearchError}
          onAddCustom={addCustomFoodPreference}
          onClose={() => setFoodPickerOpen(false)}
          onQueryChange={setFoodQuery}
          onSave={() => setFoodPickerOpen(false)}
          onRemove={item => setFoodPreferences(current => current.filter(candidate => candidate.id !== item.id))}
          onToggle={toggleFoodPreference}
          preferences={foodPreferences}
          query={foodQuery}
          results={foodResults}
          saving={saving}
          searching={foodSearching}
          t={t}
          visible={foodPickerOpen}
        />
        <AllergySelectionModal
          allergies={allergies}
          onApply={selected => {
            setAllergies(selected);
            setAllergyPickerOpen(false);
          }}
          onClose={() => setAllergyPickerOpen(false)}
          t={t}
          visible={allergyPickerOpen}
        />
        <Modal
          visible={selectedMetric !== null}
          transparent
          animationType="slide"
          onRequestClose={() => setSelectedMetric(null)}
        >
          <View style={styles.modalBackdrop}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('Đóng giải thích chỉ số')}
              onPress={() => setSelectedMetric(null)}
              style={StyleSheet.absoluteFill}
            />
            {selectedMetric ? (
              <View accessibilityViewIsModal style={styles.metricInfoSheet}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>
                    {t(METRIC_DETAILS[selectedMetric].title)}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('Đóng')}
                    hitSlop={8}
                    onPress={() => setSelectedMetric(null)}
                    style={styles.modalCloseButton}
                  >
                    <Text style={styles.modalClose}>{t('Đóng')}</Text>
                  </Pressable>
                </View>
                <Text style={styles.metricInfoUnit}>
                  {t('Đơn vị')}: {t(METRIC_DETAILS[selectedMetric].unit)}
                </Text>
                <Text style={styles.metricInfoText}>
                  {t(METRIC_DETAILS[selectedMetric].description)}
                </Text>
                <View style={styles.metricInfoNote}>
                  <Text style={styles.metricInfoNoteText}>
                    {t(METRIC_DETAILS[selectedMetric].guidance)}
                  </Text>
                </View>
                <Button
                  fullWidth
                  size="large"
                  onPress={() => setSelectedMetric(null)}
                >
                  {t('Đã hiểu')}
                </Button>
              </View>
            ) : null}
          </View>
        </Modal>
      </OnboardingLayout>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardAvoiding: { flex: 1 },
  screen: { backgroundColor: colors.background },
  container: { flex: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  header: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerButton: { width: 52, height: 44, justifyContent: 'center' },
  stepLabel: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  progress: { marginTop: spacing.sm, marginBottom: spacing.md },
  title: { color: colors.text, fontSize: 25, fontWeight: '800' },
  subtitle: {
    color: colors.mutedText,
    fontSize: 14,
    lineHeight: 21,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  content: { flex: 1 },
  contentInner: { gap: spacing.md, paddingBottom: spacing.md },
  footer: {
    gap: spacing.xs,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  error: {
    color: colors.danger,
    backgroundColor: colors.dangerTint,
    borderRadius: radii.sm,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: spacing.sm,
    padding: spacing.sm,
  },
  optionCard: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
  },
  optionCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
  },
  optionCopy: { flex: 1, gap: spacing.xs },
  optionTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  optionDescription: { color: colors.mutedText, fontSize: 12, lineHeight: 17 },
  foodResult: {
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  foodActions: { flexDirection: 'row', gap: spacing.xs },
  foodAction: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.primaryTint,
  },
  foodActionText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  customFoodRow: { gap: spacing.sm, paddingTop: spacing.sm },
  selectedFoodRow: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  preferenceBadge: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  checkbox: {
    width: 21,
    height: 21,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.mutedText,
    borderRadius: radii.sm,
  },
  checkboxSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  checkmark: { color: colors.surface, fontSize: 14, fontWeight: '800' },
  fieldCard: { gap: spacing.md, padding: spacing.md },
  foodPreferenceCard: { gap: spacing.md, padding: spacing.md },
  selectedFoodSummary: { gap: spacing.xs, paddingTop: spacing.sm },
  selectedFoodNames: { color: colors.text, fontSize: 13, lineHeight: 19 },
  hiddenFoodEditor: { display: 'none' },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  fieldGroup: { gap: spacing.sm },
  fieldLabel: { color: colors.text, fontSize: 14, fontWeight: '600' },
  inputRow: { flexDirection: 'row', gap: spacing.md },
  halfInput: { flex: 1 },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  choice: {
    minHeight: 42,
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
  dateButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  dateButtonText: { color: colors.text, fontSize: 16 },
  placeholder: { color: colors.mutedText },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalSheet: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: { color: colors.text, fontSize: 20, fontWeight: '800' },
  modalClose: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  modalCloseButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  dateColumns: { flexDirection: 'row', gap: spacing.sm },
  dateColumn: { flex: 1, gap: spacing.xs },
  dateColumnLabel: {
    color: colors.mutedText,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  dateScroll: {
    height: 180,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
  },
  dateOption: { alignItems: 'center', paddingVertical: spacing.sm },
  dateOptionSelected: { backgroundColor: colors.primaryTint },
  dateOptionText: { color: colors.text, fontSize: 15 },
  dateOptionTextSelected: { color: colors.primary, fontWeight: '700' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 38,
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
  chipText: { color: colors.mutedText, fontSize: 13, fontWeight: '600' },
  chipTextSelected: { color: colors.primary },
  restrictionOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
  },
  consentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  consentText: { flex: 1, color: colors.text, fontSize: 13, lineHeight: 19 },
  legalCard: { gap: spacing.sm, padding: spacing.md },
  paragraph: { color: colors.mutedText, fontSize: 13, lineHeight: 19 },
  declineButton: { borderWidth: 0 },
  disclaimer: {
    color: colors.mutedText,
    backgroundColor: colors.primaryTint,
    borderRadius: radii.sm,
    fontSize: 12,
    lineHeight: 18,
    padding: spacing.md,
  },
  metricGrid: { gap: spacing.sm },
  metricCard: { gap: spacing.xs, padding: spacing.md },
  metricHeader: {
    minHeight: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  metricLabel: { color: colors.mutedText, fontSize: 12, fontWeight: '600' },
  metricHelpButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: -8,
    marginRight: -8,
    borderRadius: radii.round,
  },
  metricHelpButtonPressed: { backgroundColor: colors.primaryTint },
  metricValue: { color: colors.text, fontSize: 18, fontWeight: '800' },
  metricInfoSheet: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: colors.background,
  },
  metricInfoUnit: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  metricInfoText: { color: colors.text, fontSize: 15, lineHeight: 23 },
  metricInfoNote: {
    padding: spacing.md,
    borderRadius: radii.sm,
    backgroundColor: colors.primaryTint,
  },
  metricInfoNoteText: { color: colors.mutedText, fontSize: 13, lineHeight: 19 },
});
