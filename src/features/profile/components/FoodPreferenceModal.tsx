import { useRef, useState } from 'react';
import { AppModal, Button, TextField, colors, radii, spacing } from '../../../components';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ThumbsDown, ThumbsUp, X, type LucideIcon } from 'lucide-react-native';
import type { FoodCatalogItem } from '../../../core/services/nutrition.service';
import type { FoodPreferenceInput, UserFoodPreference } from '../../../core/services';

type Translate = (source: string) => string;

function FoodThumbnail({ uri, name }: { uri?: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  const imageUri = uri?.trim();
  if (!imageUri || failed) {
    return (
      <View accessibilityLabel={`${name} placeholder`} style={styles.thumbnailFallback}>
        <Text style={styles.thumbnailLetter}>{name.trim().charAt(0).toUpperCase()}</Text>
      </View>
    );
  }
  return (
    <Image
      accessibilityLabel={name}
      onError={() => setFailed(true)}
      resizeMode="cover"
      source={{ uri: imageUri, headers: { 'User-Agent': 'BeroHealthMobile/1.0' } }}
      style={styles.thumbnail}
    />
  );
}

function PreferenceButton({
  label,
  selected,
  Icon,
  onPress,
}: {
  label: string;
  selected: boolean;
  Icon: LucideIcon;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const animateScale = (toValue: number) => {
    Animated.spring(scale, {
      bounciness: 8,
      speed: 24,
      toValue,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      android_ripple={{ color: colors.primaryTint }}
      onPress={onPress}
      onPressIn={() => animateScale(0.84)}
      onPressOut={() => animateScale(1)}
      style={[styles.iconButton, selected && styles.activeButton]}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Icon
          color={selected ? colors.surface : colors.primary}
          size={19}
          strokeWidth={2.4}
        />
      </Animated.View>
    </Pressable>
  );
}

function SelectedPreferenceGroup({
  title,
  items,
  preference,
  onRemove,
}: {
  title: string;
  items: UserFoodPreference[];
  preference: FoodPreferenceInput['preference'];
  onRemove: (item: UserFoodPreference) => void;
}) {
  if (!items.length) return null;
  const Icon = preference === 'LIKE' ? ThumbsUp : ThumbsDown;
  return (
    <View style={styles.selectedGroup}>
      <View style={styles.selectedGroupHeader}>
        <View style={styles.selectedGroupTitle}>
          <Icon color={preference === 'LIKE' ? colors.primary : colors.danger} size={16} strokeWidth={2.2} />
          <Text style={styles.selectedGroupLabel}>{title}</Text>
        </View>
        <Text style={styles.selectedCount}>{items.length}</Text>
      </View>
      <View style={styles.selectedRows}>
        {items.map(item => (
          <View key={item.id} style={styles.selectedRow}>
            <Text numberOfLines={1} style={styles.selectedName}>{item.food_name_vi}</Text>
            <Pressable
              accessibilityLabel={`Bỏ ${item.food_name_vi}`}
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => onRemove(item)}
              style={styles.removeButton}
            >
              <X color={colors.mutedText} size={16} strokeWidth={2} />
            </Pressable>
          </View>
        ))}
      </View>
    </View>
  );
}

export function FoodPreferenceModal({
  visible,
  query,
  results,
  preferences,
  searching,
  error,
  saving,
  onQueryChange,
  onClose,
  onSave,
  onToggle,
  onRemove,
  onAddCustom,
  t,
}: {
  visible: boolean;
  query: string;
  results: FoodCatalogItem[];
  preferences: UserFoodPreference[];
  searching: boolean;
  error: string | null;
  saving: boolean;
  onQueryChange: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
  onToggle: (food: FoodCatalogItem, preference: FoodPreferenceInput['preference']) => void;
  onRemove: (item: UserFoodPreference) => void;
  onAddCustom: (preference: FoodPreferenceInput['preference']) => void;
  t: Translate;
}) {
  return (
    <AppModal
      description={t('Chọn món bạn thích hoặc không muốn được gợi ý.')}
      footer={
        <View style={styles.actions}>
          <Button onPress={onClose} style={styles.action} variant="outline">
            {t('Hủy')}
          </Button>
          <Button loading={saving} onPress={onSave} style={styles.action}>
            {t('Lưu thay đổi')}
          </Button>
        </View>
      }
      onRequestClose={onClose}
      title={t('Sở thích món ăn')}
      visible={visible}
    >
      <View style={styles.editor}>
        <View style={styles.searchWrap}>
          <TextField
            containerStyle={styles.searchField}
            inputStyle={styles.searchInput}
            label={t('Tìm món trong catalog')}
            value={query}
            onChangeText={onQueryChange}
            placeholder={t('Ví dụ: phở, cá hồi')}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {query ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t('Xóa tìm kiếm món ăn')} hitSlop={8} onPress={() => onQueryChange('')} style={styles.clearButton}>
              <Text style={styles.clearText}>×</Text>
            </Pressable>
          ) : null}
        </View>
        {searching ? <Text style={styles.emptyText}>{t('Đang tìm món...')}</Text> : null}
        {error ? <Text style={styles.searchError}>{t(error)}</Text> : null}
        {preferences.length && query.trim().length < 2 ? (
          <View style={styles.selectedSection}>
            <View style={styles.selectedHeading}>
              <Text style={styles.sectionLabel}>{t('Đã chọn')}</Text>
              <Text style={styles.selectedTotal}>{preferences.length} {t('món')}</Text>
            </View>
            <SelectedPreferenceGroup items={preferences.filter(item => item.preference === 'LIKE')} onRemove={onRemove} preference="LIKE" title={t('Món thích')} />
            <SelectedPreferenceGroup items={preferences.filter(item => item.preference === 'DISLIKE')} onRemove={onRemove} preference="DISLIKE" title={t('Món không thích')} />
          </View>
        ) : null}
        {preferences.length ? (
          <View style={styles.legacySelectedSection}>
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-semibold text-[#24312B]">{t('Đã chọn')}</Text>
              <Text className="text-xs text-[#667085]">{preferences.length} {t('món')}</Text>
            </View>
            <View className="flex-row flex-wrap gap-2">
              {preferences.map(item => (
                <View key={item.id} className={`flex-row items-center gap-1 rounded-lg px-3 py-2 ${item.preference === 'LIKE' ? 'bg-[#EEF6F0]' : 'bg-[#F8EDEC]'}`}>
                  <Text className="max-w-[190px] text-xs font-semibold text-[#24312B]" numberOfLines={1}>{item.food_name_vi}</Text>
                  <Text className={`text-[11px] font-bold ${item.preference === 'LIKE' ? 'text-[#226B4D]' : 'text-[#B42318]'}`}>{item.preference === 'LIKE' ? '♥' : '×'}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}
        {results.map(food => {
          const preference = preferences.find(item => item.food_id === food.id)?.preference;
          const name = food.display_name_vi || food.food_name_vi;
          const liked = preference === 'LIKE';
          const disliked = preference === 'DISLIKE';
          return (
            <View key={food.id} style={styles.result}>
              <FoodThumbnail name={name} uri={food.image_url ?? (food as FoodCatalogItem & { imageUrl?: string }).imageUrl} />
              <View style={styles.resultCopy}>
                <Text style={styles.foodName}>{name}</Text>
                <Text style={styles.foodMeta}>{food.kcal_100g} kcal/100g</Text>
              </View>
              <View style={styles.actionsInline}>
                <PreferenceButton
                  Icon={ThumbsUp}
                  label={`${t('Thích')} ${name}`}
                  selected={liked}
                  onPress={() => onToggle(food, 'LIKE')}
                />
                <PreferenceButton
                  Icon={ThumbsDown}
                  label={`${t('Không thích')} ${name}`}
                  selected={disliked}
                  onPress={() => onToggle(food, 'DISLIKE')}
                />
              </View>
            </View>
          );
        })}
        {query.trim().length >= 2 && results.length === 0 && !searching ? (
          <View style={styles.customRow}>
            <Text style={styles.emptyText}>{t('Chưa có món phù hợp? Thêm:')} “{query.trim()}”</Text>
            <View style={styles.actionsInline}>
              <Button size="small" onPress={() => onAddCustom('LIKE')}>{t('Thích')}</Button>
              <Button size="small" onPress={() => onAddCustom('DISLIKE')} variant="secondary">{t('Không thích')}</Button>
            </View>
          </View>
        ) : null}
        {preferences.slice(0, 0).map(item => (
          <View key={item.id} style={styles.selectedRow}>
            <Text style={styles.foodName}>{item.food_name_vi}</Text>
            <Text style={styles.badge}>{item.preference === 'LIKE' ? t('Thích') : t('Không thích')}</Text>
          </View>
        ))}
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.sm }, action: { flex: 1 },
  editor: { gap: spacing.md, paddingBottom: spacing.sm }, scroll: { maxHeight: 440 }, legacySelectedSection: { display: 'none' },
  selectedSection: { gap: spacing.md, paddingBottom: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, selectedHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, sectionLabel: { color: colors.text, fontSize: 14, fontWeight: '700' }, selectedTotal: { color: colors.mutedText, fontSize: 12 }, selectedGroup: { gap: spacing.xs }, selectedGroupHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, selectedGroupTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs }, selectedGroupLabel: { color: colors.text, fontSize: 13, fontWeight: '600' }, selectedCount: { color: colors.mutedText, fontSize: 12 }, selectedRows: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }, selectedName: { flex: 1, color: colors.text, fontSize: 13 }, removeButton: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  searchWrap: { position: 'relative' }, searchField: { width: '100%' }, searchInput: { paddingRight: spacing.xl },
  clearButton: { position: 'absolute', right: spacing.sm, bottom: 8, width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: radii.round, backgroundColor: colors.primaryTint },
  clearText: { color: colors.primary, fontSize: 22, lineHeight: 24 }, emptyText: { color: colors.mutedText, fontSize: 13, lineHeight: 19 }, searchError: { color: colors.danger, fontSize: 13, lineHeight: 19 },
  result: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }, resultCopy: { flex: 1, gap: spacing.xs },
  thumbnail: { width: 58, height: 58, borderRadius: radii.md, backgroundColor: colors.primaryTint }, thumbnailFallback: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: radii.md, backgroundColor: colors.primaryTint }, thumbnailLetter: { color: colors.primary, fontSize: 22, fontWeight: '800' },
  foodName: { color: colors.text, fontSize: 14, fontWeight: '700' }, foodMeta: { color: colors.mutedText, fontSize: 12 }, actionsInline: { flexDirection: 'row', gap: spacing.xs }, iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radii.sm, backgroundColor: colors.primaryTint }, activeButton: { backgroundColor: colors.primary }, customRow: { gap: spacing.sm, paddingVertical: spacing.sm }, selectedRow: { minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, badge: { color: colors.primary, fontSize: 12, fontWeight: '700' },
});
