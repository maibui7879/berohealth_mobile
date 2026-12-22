import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ChevronRight, X } from 'lucide-react-native';
import AlertTriangle from 'lucide-react-native/icons/triangle-alert';
import Drumstick from 'lucide-react-native/icons/drumstick';
import PenLine from 'lucide-react-native/icons/pen-line';
import Search from 'lucide-react-native/icons/search';
import SearchX from 'lucide-react-native/icons/search-x';
import Soup from 'lucide-react-native/icons/soup';
import Sparkles from 'lucide-react-native/icons/sparkles';
import Utensils from 'lucide-react-native/icons/utensils';
import Wheat from 'lucide-react-native/icons/wheat';
import { Screen } from '../../../components';
import {
  nutritionService,
  type MealType,
} from '../../../core/services/nutrition.service';
import { DiaryHeader } from '../components';
import {
  MEAL_FULL_LABELS,
  STITCH_COLORS,
  formatDateFullVN,
  formatMacroValue,
  normalizeCatalogFood,
  normalizeFavoriteFood,
  resolveSourceMeta,
  translateDiaryError,
  type NormalizedFoodOption,
} from '../diary-helpers';

type SourceTab = 'catalog' | 'favorites';

function FoodIcon({
  hint,
  color,
}: {
  hint: NormalizedFoodOption['iconHint'];
  color: string;
}) {
  if (hint === 'drumstick') return <Drumstick size={20} color={color} />;
  if (hint === 'wheat') return <Wheat size={20} color={color} />;
  if (hint === 'soup') return <Soup size={20} color={color} />;
  return <Utensils size={20} color={color} />;
}

export function FoodSearchScreen({
  date,
  mealType,
  onBack,
  onSelectFood,
  onOpenManual,
  onOpenAiSuggest,
}: {
  date: string;
  mealType: MealType;
  onBack: () => void;
  onSelectFood: (food: NormalizedFoodOption) => void;
  onOpenManual: () => void;
  onOpenAiSuggest: () => void;
}) {
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [tab, setTab] = useState<SourceTab>('catalog');
  const [catalogItems, setCatalogItems] = useState<NormalizedFoodOption[]>([]);
  const [favoriteItems, setFavoriteItems] = useState<NormalizedFoodOption[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retrySeed, setRetrySeed] = useState(0);
  const requestSeq = useRef(0);

  // Keep a lookup map of favorites so selecting a catalog item knows its favoriteId.
  const favoriteByFoodId = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of favoriteItems) {
      if (item.id && item.favoriteId) map.set(item.id, item.favoriteId);
    }
    return map;
  }, [favoriteItems]);

  const favoriteByName = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of favoriteItems) {
      if (item.favoriteId) {
        map.set(item.nameVi.trim().toLowerCase(), item.favoriteId);
      }
    }
    return map;
  }, [favoriteItems]);

  // Preload favorites once quietly so heart state in N03 is accurate even when picking from Catalog.
  useEffect(() => {
    const controller = new AbortController();
    nutritionService
      .listFavorites(controller.signal)
      .then(results => {
        if (!controller.signal.aborted && Array.isArray(results)) {
          setFavoriteItems(results.map(normalizeFavoriteFood));
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const loadCatalog = useCallback(
    async (keyword: string, signal: AbortSignal, seq: number) => {
      setLoading(true);
      setError(null);
      try {
        const trimmed = keyword.trim();
        let results = await nutritionService.searchFoods({
          q: trimmed,
          limit: 30,
          signal,
        });
        if (
          (!results || results.length === 0) &&
          trimmed.length >= 3 &&
          !signal.aborted
        ) {
          try {
            results = await nutritionService.semanticSearchFoods({
              q: trimmed,
              limit: 20,
              signal,
            });
          } catch {
            // Keep empty keyword result if semantic search fails
          }
        }
        if (signal.aborted || seq !== requestSeq.current) return;
        const normalized = Array.isArray(results)
          ? results.map(normalizeCatalogFood)
          : [];
        setCatalogItems(normalized);
      } catch (reason) {
        if (signal.aborted || seq !== requestSeq.current) return;
        setError(
          translateDiaryError(
            reason,
            'Vui lòng kiểm tra kết nối mạng và thử lại.',
          ),
        );
        setCatalogItems([]);
      } finally {
        if (!signal.aborted && seq === requestSeq.current) {
          setLoading(false);
        }
      }
    },
    [],
  );

  const loadFavorites = useCallback(
    async (signal: AbortSignal, seq: number) => {
      setLoading(true);
      setError(null);
      try {
        const results = await nutritionService.listFavorites(signal);
        if (signal.aborted || seq !== requestSeq.current) return;
        const normalized = Array.isArray(results)
          ? results.map(normalizeFavoriteFood)
          : [];
        setFavoriteItems(normalized);
      } catch (reason) {
        if (signal.aborted || seq !== requestSeq.current) return;
        setError(
          translateDiaryError(
            reason,
            'Vui lòng kiểm tra kết nối mạng và thử lại.',
          ),
        );
        setFavoriteItems([]);
      } finally {
        if (!signal.aborted && seq === requestSeq.current) {
          setLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    const seq = ++requestSeq.current;

    if (tab === 'favorites') {
      loadFavorites(controller.signal, seq);
      return () => controller.abort();
    }

    const delay = query.trim().length === 0 ? 0 : 280;
    const timer = setTimeout(() => {
      loadCatalog(query, controller.signal, seq);
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [tab, query, retrySeed, loadCatalog, loadFavorites]);

  const visibleItems = useMemo(() => {
    if (tab === 'catalog') {
      return catalogItems.map(item => ({
        ...item,
        favoriteId:
          (item.id ? favoriteByFoodId.get(item.id) : undefined) ??
          favoriteByName.get(item.nameVi.trim().toLowerCase()) ??
          null,
      }));
    }
    const needle = query.trim().toLowerCase();
    if (!needle) return favoriteItems;
    return favoriteItems.filter(
      item =>
        item.nameVi.toLowerCase().includes(needle) ||
        (item.nameEn?.toLowerCase().includes(needle) ?? false),
    );
  }, [tab, catalogItems, favoriteItems, favoriteByFoodId, favoriteByName, query]);

  return (
    <Screen
      edges={['top', 'bottom']}
      style={{ backgroundColor: STITCH_COLORS.background }}
    >
      <DiaryHeader
        title="Tìm món"
        subtitle={`${formatDateFullVN(date)} · ${MEAL_FULL_LABELS[mealType]}`}
        backLabel="Quay lại Nhật ký"
        onBack={onBack}
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="p-ui-md pb-ui-xl gap-ui-md"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Thanh tìm kiếm */}
        <View
          className={`min-h-ui-minTouchTarget flex-row items-center rounded-ui-md border bg-white px-3 ${
            searchFocused ? 'border-[#226B4D]' : 'border-[#E3E7E3]'
          }`}
        >
          <Search size={16} color={STITCH_COLORS.mutedText} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            placeholder="Tìm ức gà, cơm gạo lứt, phở..."
            placeholderTextColor={STITCH_COLORS.mutedText}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="Tìm kiếm món ăn"
            className="ml-ui-sm min-h-ui-minTouchTarget flex-1 py-ui-sm text-ui-bodyMd text-[#24312B]"
          />
          {query.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Xóa từ khóa"
              hitSlop={8}
              onPress={() => setQuery('')}
              className="h-8 w-8 items-center justify-center rounded-ui-round"
            >
              <X size={16} color={STITCH_COLORS.mutedText} />
            </Pressable>
          ) : null}
        </View>

        {/* Lối vào Nhập thủ công & AI gợi ý */}
        <View className="flex-row gap-ui-sm">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Nhập thủ công"
            onPress={onOpenManual}
            className="min-h-ui-minTouchTarget flex-1 flex-row items-center justify-center gap-ui-xs rounded-ui-md border border-[#E3E7E3] bg-white px-ui-sm py-ui-sm active:bg-[#EEF6F0]"
          >
            <PenLine size={16} color={STITCH_COLORS.primary} />
            <Text className="text-ui-labelSm text-[#24312B]">
              Nhập thủ công
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="AI gợi ý"
            onPress={onOpenAiSuggest}
            className="min-h-ui-minTouchTarget flex-1 flex-row items-center justify-center gap-ui-xs rounded-ui-md bg-[#EEF6F0] px-ui-sm py-ui-sm active:opacity-80"
          >
            <Sparkles size={16} color={STITCH_COLORS.primary} />
            <Text className="text-ui-labelSm text-[#226B4D]">AI gợi ý</Text>
          </Pressable>
        </View>

        {/* Hai mục Danh mục / Yêu thích */}
        <View className="flex-row gap-ui-xs rounded-ui-md border border-[#E3E7E3] bg-white p-ui-xs">
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === 'catalog' }}
            onPress={() => setTab('catalog')}
            className={`min-h-ui-minTouchTarget flex-1 items-center justify-center rounded-ui-sm px-ui-sm ${
              tab === 'catalog' ? 'bg-[#226B4D]' : 'bg-white'
            }`}
          >
            <Text
              className={`text-ui-labelSm ${
                tab === 'catalog' ? 'text-white' : 'text-[#667085]'
              }`}
            >
              Danh mục
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === 'favorites' }}
            onPress={() => setTab('favorites')}
            className={`min-h-ui-minTouchTarget flex-1 items-center justify-center rounded-ui-sm px-ui-sm ${
              tab === 'favorites' ? 'bg-[#226B4D]' : 'bg-white'
            }`}
          >
            <Text
              className={`text-ui-labelSm ${
                tab === 'favorites' ? 'text-white' : 'text-[#667085]'
              }`}
            >
              Yêu thích
            </Text>
          </Pressable>
        </View>

        {/* Trạng thái Đang tìm / Lỗi / Trống / Kết quả */}
        {loading ? (
          <View className="items-center gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-lg">
            <ActivityIndicator color={STITCH_COLORS.primary} />
            <Text className="text-center text-ui-bodyMd text-[#667085]">
              Đang tìm món ăn phù hợp...
            </Text>
          </View>
        ) : error ? (
          <View className="gap-ui-sm rounded-ui-lg border border-[#B42318]/25 bg-[#FDECEC] p-ui-md">
            <View className="flex-row items-center gap-ui-sm">
              <AlertTriangle size={20} color={STITCH_COLORS.danger} />
              <Text className="flex-1 text-ui-titleMd text-[#B42318]">
                Không tải được danh sách món
              </Text>
            </View>
            <Text className="text-ui-bodySm text-[#B42318]">{error}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setRetrySeed(value => value + 1)}
              className="mt-ui-xs min-h-ui-minTouchTarget self-start justify-center rounded-ui-md border border-[#B42318]/30 bg-white px-ui-md active:opacity-80"
            >
              <Text className="text-ui-labelSm text-[#B42318]">Thử lại</Text>
            </Pressable>
          </View>
        ) : visibleItems.length === 0 ? (
          <View className="items-center gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-lg">
            <SearchX size={28} color={STITCH_COLORS.mutedText} />
            <Text className="text-center text-ui-titleMd text-[#24312B]">
              {tab === 'favorites' && query.trim().length === 0
                ? 'Chưa có món yêu thích nào'
                : 'Không tìm thấy món phù hợp'}
            </Text>
            <Text className="text-center text-ui-bodySm text-[#667085]">
              {tab === 'favorites' && query.trim().length === 0
                ? 'Chạm biểu tượng trái tim ở màn Khẩu phần món để lưu món hay dùng.'
                : 'Bạn có thể thử từ khóa khác hoặc nhập thủ công món ăn này.'}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={onOpenManual}
              className="mt-ui-xs min-h-ui-minTouchTarget flex-row items-center justify-center rounded-ui-md bg-[#226B4D] px-ui-md active:bg-[#18573D]"
            >
              <Text className="text-ui-labelSm text-white">Nhập thủ công</Text>
            </Pressable>
          </View>
        ) : (
          <View className="gap-ui-sm">
            {visibleItems.map((food, index) => {
              const badge =
                tab === 'favorites'
                  ? { label: 'Yêu thích', official: true }
                  : (() => {
                      const meta = resolveSourceMeta(food.sourceLabel);
                      return {
                        label: meta.shortLabel,
                        official: food.isOfficialSource,
                      };
                    })();

              return (
                <Pressable
                  key={`${food.id ?? food.favoriteId ?? food.nameVi}-${index}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Chọn món ${food.nameVi}`}
                  onPress={() => onSelectFood(food)}
                  className="flex-row items-center gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md active:border-[#226B4D]"
                >
                  <View
                    className={`h-12 w-12 shrink-0 items-center justify-center rounded-ui-md ${
                      badge.official
                        ? 'bg-[#EEF6F0]'
                        : 'border border-[#E3E7E3] bg-[#F8FAF8]'
                    }`}
                  >
                    <FoodIcon
                      hint={food.iconHint}
                      color={
                        badge.official
                          ? STITCH_COLORS.primary
                          : STITCH_COLORS.mutedText
                      }
                    />
                  </View>

                  <View className="min-w-0 flex-1 gap-ui-xs">
                    <View className="flex-row items-center justify-between gap-ui-xs">
                      <Text
                        numberOfLines={1}
                        className="flex-1 text-ui-titleMd text-[#24312B]"
                      >
                        {food.nameVi}
                      </Text>
                      <View
                        className={`shrink-0 rounded-ui-round px-ui-sm py-ui-xs ${
                          badge.official
                            ? 'bg-[#EEF6F0]'
                            : 'border border-[#E3E7E3] bg-[#F8FAF8]'
                        }`}
                      >
                        <Text
                          className={`text-ui-labelSm ${
                            badge.official
                              ? 'text-[#226B4D]'
                              : 'text-[#667085]'
                          }`}
                        >
                          {badge.label}
                        </Text>
                      </View>
                    </View>
                    <Text className="text-ui-bodySm text-[#667085]">
                      {Math.round(food.kcalPer100g)} kcal / 100g · Đạm{' '}
                      {formatMacroValue(food.proteinPer100g)} · Bột{' '}
                      {formatMacroValue(food.carbsPer100g)} · Béo{' '}
                      {formatMacroValue(food.fatPer100g)}
                    </Text>
                  </View>

                  <ChevronRight size={16} color={STITCH_COLORS.mutedText} />
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
