import { AppModal, Button, TextField, colors, spacing } from '../../../components';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { LocalProfile } from '../services/local-profile.service';

type Translate = (source: string) => string;

export function EditProfileModal({
  visible,
  draft,
  onClose,
  onSave,
  onChange,
  profileLabel,
  t,
}: {
  visible: boolean;
  draft: LocalProfile;
  onClose: () => void;
  onSave: () => void;
  onChange: <K extends keyof LocalProfile>(key: K, value: LocalProfile[K]) => void;
  profileLabel: (value: string | undefined, t: Translate) => string;
  t: Translate;
}) {
  return (
    <AppModal
      description={t('Thông tin chỉ được lưu trên thiết bị và không cập nhật lên hồ sơ máy chủ.')}
      footer={
        <View style={styles.actions}>
          <Button onPress={onClose} style={styles.action} variant="outline">
            {t('Hủy')}
          </Button>
          <Button onPress={onSave} style={styles.action}>
            {t('Lưu thay đổi')}
          </Button>
        </View>
      }
      onRequestClose={onClose}
      title={t('Chỉnh sửa hồ sơ')}
      visible={visible}
    >
      <TextField
        label={t('Tên hiển thị')}
        value={draft.full_name ?? ''}
        onChangeText={value => onChange('full_name', value)}
      />
      <TextField
        label={t('Ngày sinh')}
        placeholder="YYYY-MM-DD"
        value={draft.date_of_birth ?? ''}
        onChangeText={value => onChange('date_of_birth', value)}
      />
      <Text style={styles.formLabel}>{t('Giới tính')}</Text>
      <View style={styles.choiceRow}>
        {(['FEMALE', 'MALE', 'OTHER'] as const).map(value => (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityState={{ selected: draft.gender === value }}
            onPress={() => onChange('gender', value)}
            style={[styles.choice, draft.gender === value && styles.choiceSelected]}
          >
            <Text style={[styles.choiceText, draft.gender === value && styles.choiceTextSelected]}>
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
            onChange('height_cm', value === '' ? undefined : Number(value.replace(',', '.')))
          }
        />
        <TextField
          containerStyle={styles.flexInput}
          keyboardType="decimal-pad"
          label={t('Cân nặng')}
          placeholder="kg"
          value={draft.current_weight_kg == null ? '' : String(draft.current_weight_kg)}
          onChangeText={value =>
            onChange('current_weight_kg', value === '' ? undefined : Number(value.replace(',', '.')))
          }
        />
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
  formLabel: { color: colors.text, fontSize: 14, fontWeight: '500' },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  choice: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.primaryTint,
  },
  choiceSelected: { backgroundColor: colors.primary },
  choiceText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  choiceTextSelected: { color: colors.surface },
  inputRow: { flexDirection: 'row', gap: spacing.sm },
  flexInput: { flex: 1 },
});
