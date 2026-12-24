import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, X } from 'lucide-react-native';
import {
  Alert,
  AppModal,
  Button,
  TextField,
  colors,
  radii,
  spacing,
  typography,
} from '../../../components';
import { nutritionService, type FoodCatalogItem } from '../../../core/services/nutrition.service';

type Translate = (source: string) => string;

export function AllergySelectionModal({
  visible,
  allergies,
  onClose,
  onApply,
  t,
}: {
  visible: boolean;
  allergies: string[];
  onClose: () => void;
  onApply: (allergies: string[]) => void;
  t: Translate;
}) {
  const [draft, setDraft] = useState<string[]>(allergies);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<FoodCatalogItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setDraft(allergies);
    setQuery('');
    setSearchError(null);
  }, [allergies, visible]);

  useEffect(() => {
    const normalizedQuery = query.trim();
    if (!visible || normalizedQuery.length < 2) {
      setResults([]);
      setSearching(false);
      setSearchError(null);
      return;
    }

    let active = true;
    const controller = new AbortController();
    setSearching(true);
    setResults([]);
    setSearchError(null);
    const timer = setTimeout(() => {
      nutritionService
        .searchFoods({ q: normalizedQuery, limit: 8, signal: controller.signal })
        .then(items => {
          if (active) setResults(items);
        })
        .catch(reason => {
          if (active && !controller.signal.aborted) {
            setResults([]);
            setSearchError(
              reason instanceof Error
                ? reason.message
                : 'Không thể tải danh sách thực phẩm. Vui lòng thử lại.',
            );
          }
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 250);

    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [query, visible]);

  const toggleAllergy = (name: string) => {
    const normalizedName = name.trim();
    if (!normalizedName) return;
    setDraft(current => {
      const existing = current.findIndex(
        item => item.toLocaleLowerCase() === normalizedName.toLocaleLowerCase(),
      );
      return existing >= 0
        ? current.filter((_, index) => index !== existing)
        : [...current, normalizedName];
    });
  };

  const addCustomAllergy = () => {
    const name = query.trim();
    if (
      name &&
      !draft.some(item => item.toLocaleLowerCase() === name.toLocaleLowerCase())
    ) {
      setDraft(current => [...current, name]);
    }
    setQuery('');
    setResults([]);
  };

  return (
    <AppModal
      description={t('Chọn thực phẩm gây dị ứng hoặc tìm và thêm tên tùy chỉnh.')}
      footer={
        <View style={styles.actions}>
          <Button onPress={onClose} style={styles.action} variant="outline">
            {t('Hủy')}
          </Button>
          <Button onPress={() => onApply(draft)} style={styles.action}>
            {t('Lưu lựa chọn')}
          </Button>
        </View>
      }
      onRequestClose={onClose}
      title={t('Dị ứng')}
      visible={visible}
    >
      <View style={styles.content}>
        {draft.length ? (
          <View style={styles.selectedSection}>
            <Text style={styles.sectionTitle}>{t('Đã chọn')}</Text>
            <View style={styles.chips}>
              {draft.map(name => (
                <View key={name.toLocaleLowerCase()} style={styles.chip}>
                  <Text style={styles.chipText}>{name}</Text>
                  <Pressable
                    accessibilityLabel={`${t('Xóa dị ứng')} ${name}`}
                    accessibilityRole="button"
                    hitSlop={6}
                    onPress={() => toggleAllergy(name)}
                    style={styles.removeButton}
                  >
                    <X size={14} color={colors.primary} />
                  </Pressable>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <TextField
          autoCapitalize="none"
          autoCorrect={false}
          label={t('Tìm dị ứng trong danh sách')}
          onChangeText={setQuery}
          placeholder={t('Ví dụ: đậu phộng, sữa, tôm')}
          returnKeyType="search"
          value={query}
        />

        {searching ? <Text style={styles.infoText}>{t('Đang tìm thực phẩm...')}</Text> : null}
        {searchError ? <Alert message={t(searchError)} tone="error" /> : null}

        {results.map(food => {
          const name = food.display_name_vi || food.food_name_vi;
          const selected = draft.some(
            item => item.toLocaleLowerCase() === name.toLocaleLowerCase(),
          );
          return (
            <Pressable
              key={food.id}
              accessibilityLabel={`${name}, ${selected ? t('Đã chọn') : t('Chưa chọn')}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              onPress={() => toggleAllergy(name)}
              style={styles.result}
            >
              <View style={styles.resultCopy}>
                <Text style={styles.resultTitle}>{name}</Text>
                {food.food_name_en ? (
                  <Text style={styles.infoText}>{food.food_name_en}</Text>
                ) : null}
              </View>
              <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
                {selected ? <Check size={16} color={colors.surface} /> : null}
              </View>
            </Pressable>
          );
        })}

        {query.trim().length >= 2 &&
        results.length === 0 &&
        !searching &&
        !searchError &&
        !draft.some(item => item.toLocaleLowerCase() === query.trim().toLocaleLowerCase()) ? (
          <View style={styles.customRow}>
            <Text style={styles.infoText}>{t('Không tìm thấy? Thêm tên dị ứng tùy chỉnh.')}</Text>
            <Button
              accessibilityLabel={`${t('Thêm')} ${query.trim()}`}
              onPress={addCustomAllergy}
              size="small"
              variant="secondary"
            >
              {t('Thêm')} “{query.trim()}”
            </Button>
          </View>
        ) : null}
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
  content: { gap: spacing.md, paddingBottom: spacing.sm },
  selectedSection: { gap: spacing.sm },
  sectionTitle: { ...typography.labelLg, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radii.round,
    backgroundColor: colors.primaryTint,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
  },
  chipText: { ...typography.bodySm, color: colors.text },
  removeButton: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  infoText: { ...typography.bodySm, color: colors.mutedText },
  result: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingVertical: spacing.sm,
  },
  resultCopy: { flex: 1, gap: spacing.xs },
  resultTitle: { ...typography.labelLg, color: colors.text },
  checkbox: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
  },
  checkboxSelected: { borderColor: colors.primary, backgroundColor: colors.primary },
  customRow: { gap: spacing.sm, alignItems: 'flex-start' },
});
