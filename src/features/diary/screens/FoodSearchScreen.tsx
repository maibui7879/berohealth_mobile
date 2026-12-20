import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ChevronLeft, ChevronRight, X } from 'lucide-react-native';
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
import {
  MEAL_FULL_LABELS,
  STITCH_COLORS,
  formatDateFullVN,
  formatMacroValue,
  normalizeCatalogFood,
  normalizeFavoriteFood,
  resolveSourceMeta,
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
          reason instanceof Error
            ? reason.message
            : 'Vui lòng kiểm tra kết nối mạng và thử lại.',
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
          reason instanceof Error
            ? reason.message
            : 'Vui lòng kiểm tra kết nối mạng và thử lại.',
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
    if (tab === 'catalog') return catalogItems;
    const needle = query.trim().toLowerCase();
    if (!needle) return favoriteItems;
    return favoriteItems.filter(
      item =>
        item.nameVi.toLowerCase().includes(needle) ||
        (item.nameEn?.toLowerCase().includes(needle) ?? false),
    );
  }, [tab, catalogItems, favoriteItems, query]);

  return (
    <Screen
      edges={['top', 'bottom']}
      style={{ backgroundColor: STITCH_COLORS.background }}
    >
      {/* Header toàn màn hình giữ ngữ cảnh ngày & loại bữa */}
      <View className="flex-row items-center gap-2 border-b border-[#E3E7E3] bg-[#F8FAF8] px-4 pb-2 pt-4">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại Nhật ký"
          onPress={onBack}
          className="h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[14px] border border-[#E3E7E3] bg-white active:bg-[#EEF6F0]"
        >
          <ChevronLeft size={20} color={STITCH_COLORS.text} />
        </Pressable>
        <View className="flex-1">
          <Text className="text-[18px] font-semibold leading-[24px] text-[#24312B]">
            Tìm món
          </Text>
          <Text className="text-[13px] leading-[18px] text-[#667085]">
            {formatDateFullVN(date)} · {MEAL_FULL_LABELS[mealType]}
          </Text>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="p-4 pb-8 gap-4"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Thanh tìm kiếm */}
        <View
          className={`min-h-[44px] flex-row items-center rounded-[14px] border bg-white px-3 ${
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
            className="ml-2 min-h-[44px] flex-1 py-2 text-[14px] leading-[20px] text-[#24312B]"
          />
          {query.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Xóa từ khóa"
              hitSlop={8}
              onPress={() => setQuery('')}
              className="h-8 w-8 items-center justify-center rounded-full"
            >
              <X size={16} color={STITCH_COLORS.mutedText} />
            </Pressable>
          ) : null}
        </View>

        {/* Lối vào Nhập thủ công & AI gợi ý */}
        <View className="flex-row gap-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Nhập thủ công"
            onPress={onOpenManual}
            className="min-h-[44px] flex-1 flex-row items-center justify-center gap-1 rounded-[14px] border border-[#E3E7E3] bg-white px-2 py-2 active:bg-[#EEF6F0]"
          >
            <PenLine size={16} color={STITCH_COLORS.primary} />
            <Text className="text-[12px] font-medium leading-[16px] text-[#24312B]">
              Nhập thủ công
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="AI gợi ý"
            onPress={onOpenAiSuggest}
            className="min-h-[44px] flex-1 flex-row items-center justify-center gap-1 rounded-[14px] bg-[#EEF6F0] px-2 py-2 active:opacity-80"
          >
            <Sparkles size={16} color={STITCH_COLORS.primary} />
            <Text className="text-[12px] font-medium leading-[16px] text-[#226B4D]">
              AI gợi ý
            </Text>
          </Pressable>
        </View>

        {/* Hai mục Danh mục / Yêu thích */}
        <View className="flex-row gap-1 rounded-[14px] border border-[#E3E7E3] bg-white p-1">
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === 'catalog' }}
            onPress={() => setTab('catalog')}
            className={`min-h-[44px] flex-1 items-center justify-center rounded-[8px] px-2 ${
              tab === 'catalog' ? 'bg-[#226B4D]' : 'bg-white'
            }`}
          >
            <Text
              className={`text-[12px] font-medium leading-[16px] ${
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
            className={`min-h-[44px] flex-1 items-center justify-center rounded-[8px] px-2 ${
              tab === 'favorites' ? 'bg-[#226B4D]' : 'bg-white'
            }`}
          >
            <Text
              className={`text-[12px] font-medium leading-[16px] ${
                tab === 'favorites' ? 'text-white' : 'text-[#667085]'
              }`}
            >
              Yêu thích
            </Text>
          </Pressable>
        </View>

        {/* Trạng thái Đang tìm */}
        {loading ? (
          <View className="items-center gap-2 rounded-[18px] border border-[#E3E7E3] bg-white p-6">
            <ActivityIndicator color={STITCH_COLORS.primary} />
            <Text className="text-center text-[14px] leading-[20px] text-[#667085]">
              Đang tìm món ăn phù hợp...
            </Text>
          </View>
        ) : error ? (
          /* Trạng thái Lỗi */
          <View className="gap-2 rounded-[18px] border border-[#B42318]/25 bg-[#FDECEC] p-4">
            <View className="flex-row items-center gap-2">
              <AlertTriangle size={20} color={STITCH_COLORS.danger} />
              <Text className="flex-1 text-[16px] font-semibold leading-[22px] text-[#B42318]">
                Không tải được danh sách món
              </Text>
            </View>
            <Text className="text-[13px] leading-[18px] text-[#B42318]">
              {error}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setRetrySeed(value => value + 1)}
              className="mt-1 min-h-[44px] self-start justify-center rounded-[14px] border border-[#B42318]/30 bg-white px-4 active:opacity-80"
            >
              <Text className="text-[12px] font-medium text-[#B42318]">
                Thử lại
              </Text>
            </Pressable>
          </View>
        ) : visibleItems.length === 0 ? (
          /* Trạng thái Không có kết quả */
          <View className="items-center gap-2 rounded-[18px] border border-[#E3E7E3] bg-white p-6">
            <SearchX size={28} color={STITCH_COLORS.mutedText} />
            <Text className="text-center text-[16px] font-semibold leading-[22px] text-[#24312B]">
              {tab === 'favorites' && query.trim().length === 0
                ? 'Chưa có món yêu thích nào'
                : 'Không tìm thấy món phù hợp'}
            </Text>
            <Text className="text-center text-[13px] leading-[18px] text-[#667085]">
              Bạn có thể thử từ khóa khác hoặc nhập thủ công món ăn này.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={onOpenManual}
              className="mt-1 min-h-[44px] flex-row items-center justify-center rounded-[14px] bg-[#226B4D] px-4 active:bg-[#18573D]"
            >
              <Text className="text-[12px] font-medium leading-[16px] text-white">
                Nhập thủ công
              </Text>
            </Pressable>
          </View>
        ) : (
          /* Danh sách kết quả */
          <View className="gap-2">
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
                  key={`${food.id ?? food.nameVi}-${index}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Chọn món ${food.nameVi}`}
                  onPress={() => onSelectFood(food)}
                  className="flex-row items-center gap-2 rounded-[18px] border border-[#E3E7E3] bg-white p-4 active:border-[#226B4D]"
                >
                  <View
                    className={`h-12 w-12 shrink-0 items-center justify-center rounded-[14px] ${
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

                  <View className="min-w-0 flex-1 gap-1">
                    <View className="flex-row items-center justify-between gap-1">
                      <Text
                        numberOfLines={1}
                        className="flex-1 text-[16px] font-semibold leading-[22px] text-[#24312B]"
                      >
                        {food.nameVi}
                      </Text>
                      <View
                        className={`shrink-0 rounded-full px-2 py-1 ${
                          badge.official
                            ? 'bg-[#EEF6F0]'
                            : 'border border-[#E3E7E3] bg-[#F8FAF8]'
                        }`}
                      >
                        <Text
                          className={`text-[12px] font-medium leading-[16px] ${
                            badge.official
                              ? 'text-[#226B4D]'
                              : 'text-[#667085]'
                          }`}
                        >
                          {badge.label}
                        </Text>
                      </View>
                    </View>
                    <Text className="text-[13px] leading-[18px] text-[#667085]">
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
