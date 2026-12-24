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
import { Check, X } from 'lucide-react-native';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Alert, Button, TextField, colors, radii, spacing, typography } from '../../../components';
import type { WaterBeverageType } from '../../../core/services/wellness.service';

export const WATER_BEVERAGE_OPTIONS: { value: WaterBeverageType; label: string }[] = [
  { value: 'WATER', label: 'Nước lọc' },
  { value: 'SOUP', label: 'Canh' },
  { value: 'MILK', label: 'Sữa' },
  { value: 'TEA', label: 'Trà' },
  { value: 'COFFEE', label: 'Cà phê' },
  { value: 'ALCOHOL', label: 'Đồ uống có cồn' },
];

export interface WaterEntryModalProps {
  visible: boolean;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onClearError: () => void;
  onSubmit: (beverageType: WaterBeverageType, volumeMl: number) => void;
}

export function WaterEntryModal({
  visible,
  saving,
  error,
  onClose,
  onClearError,
  onSubmit,
}: WaterEntryModalProps) {
  const [beverageType, setBeverageType] = useState<WaterBeverageType>('WATER');
  const [volumeText, setVolumeText] = useState('');
  const [optionsVisible, setOptionsVisible] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setBeverageType('WATER');
    setVolumeText('');
    setOptionsVisible(false);
    setValidationError(null);
  }, [visible]);

  const submit = () => {
    const volumeMl = Number(volumeText);
    if (!volumeText || !Number.isInteger(volumeMl) || volumeMl < 1 || volumeMl > 10000) {
      setValidationError('Nhập lượng đồ uống từ 1 đến 10.000 ml.');
      return;
    }
    setValidationError(null);
    onSubmit(beverageType, volumeMl);
  };

  const selectedBeverage = WATER_BEVERAGE_OPTIONS.find(option => option.value === beverageType);

  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      transparent
      visible={visible}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.backdrop}
      >
        <ScrollView
          contentContainerStyle={styles.sheetContent}
          keyboardShouldPersistTaps="handled"
          style={styles.sheet}
        >
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <Text style={styles.title}>Thêm đồ uống</Text>
              <Text style={styles.description}>Nhập loại và lượng bạn đã uống.</Text>
            </View>
            <Pressable
              accessibilityLabel="Đóng"
              accessibilityRole="button"
              disabled={saving}
              onPress={onClose}
              style={styles.closeButton}
            >
              <X size={20} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Loại đồ uống</Text>
            <Pressable
              accessibilityLabel={`Loại đồ uống: ${selectedBeverage?.label ?? ''}`}
              accessibilityRole="button"
              accessibilityState={{ expanded: optionsVisible }}
              disabled={saving}
              onPress={() => setOptionsVisible(value => !value)}
              style={styles.dropdown}
            >
              <Text style={styles.dropdownText}>{selectedBeverage?.label}</Text>
              <ChevronDown size={18} color={colors.mutedText} />
            </Pressable>
            {optionsVisible ? (
              <View style={styles.options}>
                {WATER_BEVERAGE_OPTIONS.map(option => {
                  const selected = option.value === beverageType;
                  return (
                    <Pressable
                      accessibilityLabel={option.label}
                      key={option.value}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      onPress={() => {
                        setBeverageType(option.value);
                        setOptionsVisible(false);
                        onClearError();
                      }}
                      style={[styles.option, selected && styles.selectedOption]}
                    >
                      <Text style={[styles.optionLabel, selected && styles.selectedOptionLabel]}>
                        {option.label}
                      </Text>
                      {selected ? <Check size={18} color={colors.primary} /> : null}
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>

          <TextField
            accessibilityLabel="Lượng đã uống tính bằng ml"
            containerStyle={styles.volumeField}
            editable={!saving}
            keyboardType="number-pad"
            label="Lượng đã uống (ml)"
            maxLength={5}
            onChangeText={value => {
              setVolumeText(value.replace(/\D/g, ''));
              setValidationError(null);
              onClearError();
            }}
            placeholder="Ví dụ: 350"
            value={volumeText}
          />

          {validationError || error ? (
            <Alert message={validationError ?? error ?? ''} tone="error" />
          ) : null}

          <View style={styles.actions}>
            <Button
              disabled={saving}
              onPress={onClose}
              size="large"
              style={styles.actionButton}
              variant="outline"
            >
              Hủy
            </Button>
            <Button
              disabled={saving}
              loading={saving}
              onPress={submit}
              size="large"
              style={styles.actionButton}
            >
              Ghi nhận
            </Button>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(20, 30, 25, 0.35)',
  },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    backgroundColor: colors.surface,
  },
  sheetContent: {
    gap: spacing.md,
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  headerCopy: { flex: 1, gap: spacing.xs },
  title: { ...typography.headlineMd, color: colors.text },
  description: { ...typography.bodySm, color: colors.mutedText },
  closeButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  fieldGroup: { gap: spacing.xs },
  fieldLabel: { ...typography.labelLg, color: colors.text },
  dropdown: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
  },
  dropdownText: { ...typography.bodyMd, color: colors.text },
  options: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
  },
  option: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
  },
  selectedOption: { backgroundColor: colors.primaryTint },
  optionLabel: { ...typography.bodyMd, color: colors.text },
  selectedOptionLabel: { color: colors.primary, fontWeight: '700' },
  volumeField: { gap: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  actionButton: { flex: 1 },
});
