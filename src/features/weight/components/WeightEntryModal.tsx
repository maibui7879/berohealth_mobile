import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { AppModal, Button, TextField } from '../../../components';
import { validateWeightInput } from '../../../core/services/weight.service';

export interface WeightEntryModalProps {
  visible: boolean;
  title: string;
  description?: string;
  helperText?: string;
  initialValue?: string;
  saveLabel?: string;
  dismissLabel?: string;
  onRequestClose: () => void;
  onSave: (weightKg: number) => Promise<void> | void;
}

export function WeightEntryModal({
  visible,
  title,
  description,
  helperText,
  initialValue = '',
  saveLabel = 'Lưu cân nặng',
  dismissLabel = 'Để sau',
  onRequestClose,
  onSave,
}: WeightEntryModalProps) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setValue(initialValue);
      setError(null);
    }
  }, [initialValue, visible]);

  const handleClose = () => {
    if (saving) return;
    onRequestClose();
  };

  const handleSave = async () => {
    if (saving) return;
    const { weightKg, error: validationError } = validateWeightInput(value);
    if (validationError || weightKg === null) {
      setError(validationError ?? 'Cân nặng không hợp lệ.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(weightKg);
    } catch (reason) {
      setError(
        reason instanceof Error && reason.message
          ? reason.message
          : 'Không thể lưu cân nặng. Vui lòng thử lại.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppModal
      description={description}
      dismissOnBackdrop={!saving}
      footer={
        <View className="flex-row gap-ui-sm">
          <Button
            className="flex-1"
            disabled={saving}
            onPress={handleClose}
            variant="outline"
          >
            {dismissLabel}
          </Button>
          <Button
            accessibilityLabel={saveLabel}
            className="flex-1"
            loading={saving}
            onPress={() => {
              handleSave().catch(() => undefined);
            }}
          >
            {saveLabel}
          </Button>
        </View>
      }
      onRequestClose={handleClose}
      title={title}
      visible={visible}
    >
      <TextField
        accessibilityLabel="Cân nặng hôm nay"
        autoFocus
        error={error ?? undefined}
        helperText={helperText}
        keyboardType="decimal-pad"
        label="Cân nặng hôm nay (kg)"
        maxLength={6}
        onChangeText={text => {
          setValue(text);
          setError(null);
        }}
        onSubmitEditing={() => {
          handleSave().catch(() => undefined);
        }}
        placeholder="Ví dụ: 62,5"
        returnKeyType="done"
        value={value}
      />
    </AppModal>
  );
}
