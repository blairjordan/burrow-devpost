import { Ionicons } from '@expo/vector-icons'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { ImageBackground as CachedImageBackground } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Animated,
  FlatList,
  ImageBackground,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleProp,
  Text,
  View,
  ViewStyle,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { ProfileAvatarButton } from '@/components/profile/ProfileAvatarButton'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { ScreenHeader } from '@/components/ui/ScreenHeader'
import { getDietaryTags, useFilterStore } from '@/features/filters/useFilterStore'
import {
  fetchCategoryBySlug,
  fetchCategoryRecipeIndex,
  fetchRecipeCategories,
  fetchRecipesByCategory,
} from '@/features/recipes/recipesApi'
import { filterRecipes } from '@/features/recipes/recipeSearch'
import { useSupabase } from '@/providers/SupabaseProvider'

type CategoryGridProps = {
  categories: Awaited<ReturnType<typeof fetchRecipeCategories>>
  categoryCounts: Record<string, number>
  showCategorySkeleton: boolean
  SkeletonBlock: React.ComponentType<{ className?: string; style?: StyleProp<ViewStyle> }>
  onCategoryPress: (slug: string, label: string) => void
}

const CategoryGrid = memo<CategoryGridProps>(
  ({ categories, categoryCounts, showCategorySkeleton, SkeletonBlock, onCategoryPress }) => (
    <View className="mt-4 flex-row flex-wrap justify-between">
      {showCategorySkeleton
        ? Array.from({ length: 4 }, (_, index) => (
            <SkeletonBlock
              key={`category-skeleton-${index}`}
              className="mb-4 h-[150px] w-[48%] rounded-2xl bg-[#E6D6C7]"
            />
          ))
        : categories.map((category) => (
            <Pressable
              key={category.id}
              onPress={() => onCategoryPress(category.slug, category.label)}
              className="mb-4 w-[48%] overflow-hidden rounded-2xl"
            >
              {category.imageUrl ? (
                <CachedImageBackground
                  source={category.imageUrl}
                  style={{ height: 150 }}
                  cachePolicy="disk"
                  contentFit="cover"
                >
                  <LinearGradient
                    colors={['rgba(0,0,0,0.08)', 'rgba(0,0,0,0.78)']}
                    locations={[0.25, 1]}
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: 0,
                      height: '70%',
                    }}
                  />
                  <View className="flex-1 justify-end p-3">
                    <Text className="text-base font-semibold text-white">{category.label}</Text>
                    <Text className="text-sm text-white/80">
                      {categoryCounts[category.id] || 0}{' '}
                      {categoryCounts[category.id] === 1 ? 'recipe' : 'recipes'}
                    </Text>
                  </View>
                </CachedImageBackground>
              ) : (
                <View className="h-[150px] bg-[#E6D6C7] p-3">
                  <View className="flex-1 justify-end">
                    <Text className="text-base font-semibold text-white">{category.label}</Text>
                    <Text className="text-sm text-white/80">
                      {categoryCounts[category.id] || 0}{' '}
                      {categoryCounts[category.id] === 1 ? 'recipe' : 'recipes'}
                    </Text>
                  </View>
                </View>
              )}
            </Pressable>
          ))}
    </View>
  ),
)

CategoryGrid.displayName = 'CategoryGrid'

export const RecipesScreen = () => {
  const router = useRouter()
  const { category: categorySlug, categoryLabel: categoryLabelParam } = useLocalSearchParams<{
    category?: string
    categoryLabel?: string
  }>()
  const { supabase, user, initialized } = useSupabase()
  const { filters, setSearch } = useFilterStore()
  const [categories, setCategories] = useState<Awaited<ReturnType<typeof fetchRecipeCategories>>>(
    [],
  )
  const [categoryRecipeIndex, setCategoryRecipeIndex] = useState<
    Awaited<ReturnType<typeof fetchCategoryRecipeIndex>>
  >([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const hasAnyRecipes = categoryRecipeIndex.length > 0
  const showCategorySkeleton = isLoading && categories.length === 0
  const pulse = useRef(new Animated.Value(0.35)).current
  const inputTextStyle = { fontSize: 14, lineHeight: 18 }
  const [localSearch, setLocalSearch] = useState(filters.search)
  const isCategoryView = Boolean(categorySlug)
  const pageSize = 3
  const hasActiveSheetFilters =
    filters.favoritesOnly ||
    filters.recentlyAddedOnly ||
    filters.tags.length > 0 ||
    Object.values(filters.dietary).some(Boolean)
  const hasActiveRecipeFilters = hasActiveSheetFilters || localSearch.trim().length > 0

  const load = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!initialized) return
      if (!options?.silent) setIsLoading(true)
      try {
        const [categoryData, categoryIndex] = await Promise.all([
          fetchRecipeCategories(supabase),
          fetchCategoryRecipeIndex(supabase, { profileId: user?.id ?? null }),
        ])
        setCategories(categoryData)
        setCategoryRecipeIndex(categoryIndex)
      } finally {
        if (!options?.silent) setIsLoading(false)
      }
    },
    [initialized, supabase, user?.id],
  )

  useEffect(() => {
    if (isCategoryView) return
    void load()
  }, [isCategoryView, load, user?.id])
  const categoryQuery = useQuery({
    queryKey: ['recipe-category', categorySlug],
    queryFn: () => fetchCategoryBySlug(supabase, categorySlug!),
    enabled: !!categorySlug && initialized,
  })

  const categoryRecipesQuery = useInfiniteQuery({
    queryKey: ['recipe-category-recipes', categorySlug, user?.id],
    queryFn: ({ pageParam = 0 }) =>
      fetchRecipesByCategory(supabase, categoryQuery.data!.id, {
        profileId: user?.id ?? null,
        limit: pageSize,
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length < pageSize ? undefined : allPages.length * pageSize,
    enabled: !!categorySlug && initialized && !!categoryQuery.data?.id,
  })

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.7, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.35, duration: 900, useNativeDriver: true }),
      ]),
    )

    animation.start()
    return () => animation.stop()
  }, [pulse])

  useEffect(() => {
    setLocalSearch(filters.search)
  }, [filters.search])

  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearch(localSearch)
    }, 300)

    return () => clearTimeout(timeout)
  }, [localSearch, setSearch])

  const categoryLabel = categoryLabelParam ?? categoryQuery.data?.name ?? 'Recipes'
  const categoryRecipes = useMemo(() => {
    const recipes = categoryRecipesQuery.data?.pages.flat() ?? []
    if (categoryLabel === 'Recipes') return recipes
    return recipes.map((recipe) => ({ ...recipe, category: categoryLabel }))
  }, [categoryLabel, categoryRecipesQuery.data])
  const isCategoryLoading = categoryQuery.isLoading || categoryRecipesQuery.isLoading

  useEffect(() => {
    if (!initialized || !user?.id) return

    const refreshData = () => {
      if (isCategoryView) {
        void categoryQuery.refetch()
        void categoryRecipesQuery.refetch()
        return
      }
      void load({ silent: true })
    }

    const recipesChannel = supabase
      .channel(`recipes-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'recipes',
          filter: `owner_id=eq.${user.id}`,
        },
        refreshData,
      )
      .subscribe()

    const favoritesChannel = supabase
      .channel(`recipe-favorites-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'recipe_favorites',
          filter: `profile_id=eq.${user.id}`,
        },
        refreshData,
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(recipesChannel)
      void supabase.removeChannel(favoritesChannel)
    }
  }, [
    categoryQuery.refetch,
    categoryRecipesQuery.refetch,
    initialized,
    isCategoryView,
    load,
    supabase,
    user?.id,
  ])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    if (isCategoryView) {
      await Promise.all([categoryQuery.refetch(), categoryRecipesQuery.refetch()])
    } else {
      await load({ silent: true })
    }
    setIsRefreshing(false)
  }

  const combinedTags = useMemo(
    () => Array.from(new Set([...filters.tags, ...getDietaryTags(filters.dietary)])),
    [filters.dietary, filters.tags],
  )

  const filteredCategoryRecipes = useMemo(() => {
    const base = filterRecipes({
      recipes: categoryRecipeIndex,
      search: filters.search,
      tags: combinedTags,
      recentOnly: filters.recentlyAddedOnly,
    })
    return filters.favoritesOnly ? base.filter((recipe) => recipe.isFavorite) : base
  }, [
    categoryRecipeIndex,
    combinedTags,
    filters.favoritesOnly,
    filters.recentlyAddedOnly,
    filters.search,
  ])

  const filteredRecipes = useMemo(() => {
    if (!isCategoryView) return []
    const activeCategory =
      !isCategoryLoading && categoryLabel !== 'Recipes' ? categoryLabel : undefined
    const base = filterRecipes({
      recipes: categoryRecipes,
      search: filters.search,
      category: activeCategory,
      tags: combinedTags,
      recentOnly: filters.recentlyAddedOnly,
    })

    return filters.favoritesOnly ? base.filter((recipe) => recipe.isFavorite) : base
  }, [
    categoryLabel,
    categoryRecipes,
    combinedTags,
    filters.favoritesOnly,
    filters.recentlyAddedOnly,
    filters.search,
    isCategoryLoading,
    isCategoryView,
  ])

  const categoryCounts = useMemo(() => {
    const base = categories.reduce<Record<string, number>>((acc, category) => {
      acc[category.id] = 0
      return acc
    }, {})

    filteredCategoryRecipes.forEach((recipe) => {
      if (!recipe.categoryId) return
      base[recipe.categoryId] = (base[recipe.categoryId] ?? 0) + 1
    })

    return base
  }, [categories, filteredCategoryRecipes])

  const SkeletonBlock = useCallback(
    ({ className, style }: { className?: string; style?: StyleProp<ViewStyle> }) => (
      <Animated.View className={className} style={[{ opacity: pulse }, style]} />
    ),
    [pulse],
  )

  const headerElement = useMemo(() => {
    const subheading = null

    return (
      <View className="px-5 pb-4 pt-6">
        <ScreenHeader
          title="Recipes"
          subtitle={subheading}
          rightSlot={
            <>
              <View>
                <Pressable
                  onPress={() => router.push('/filters')}
                  className="rounded-full border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-2"
                >
                  <View className="flex-row items-center">
                    <Ionicons name="options-outline" size={16} color="#B84B30" />
                    <Text className="ml-2 text-sm font-medium text-[#B84B30]">Filters</Text>
                    {hasActiveSheetFilters ? (
                      <View className="ml-2 h-2 w-2 rounded-full bg-[#B84B30]" />
                    ) : null}
                  </View>
                </Pressable>
              </View>
              <ProfileAvatarButton />
            </>
          }
        />

        <View className="mt-3">
          <View className="relative" style={{ position: 'relative' }}>
            <View
              style={{
                position: 'absolute',
                left: 14,
                top: '50%',
                transform: [{ translateY: -7 }],
                zIndex: 1,
              }}
              pointerEvents="none"
            >
              <Ionicons name="search-outline" size={14} color="#9F8B86" />
            </View>
            <Input
              value={localSearch}
              onChangeText={setLocalSearch}
              placeholder="Search by recipe name"
              returnKeyType="search"
              style={inputTextStyle}
              className="pl-10 pr-10"
            />
            {localSearch.trim().length > 0 ? (
              <Pressable
                onPress={() => setLocalSearch('')}
                style={{
                  position: 'absolute',
                  right: 14,
                  top: '50%',
                  transform: [{ translateY: -8 }],
                  zIndex: 1,
                }}
                hitSlop={8}
              >
                <Ionicons name="close" size={16} color="#9F8B86" />
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    )
  }, [hasActiveSheetFilters, inputTextStyle, localSearch, router, setLocalSearch])

  const onCategoryPress = useCallback(
    (slug: string, label: string) => {
      router.setParams({ category: slug, categoryLabel: label })
    },
    [router],
  )

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => (categoryCounts[b.id] ?? 0) - (categoryCounts[a.id] ?? 0)),
    [categories, categoryCounts],
  )

  const showCategories = categories.length > 0 || showCategorySkeleton
  const showNoMatches =
    hasAnyRecipes && hasActiveRecipeFilters && filteredCategoryRecipes.length === 0
  const showCategoryNoMatches =
    isCategoryView && !isCategoryLoading && hasActiveRecipeFilters && filteredRecipes.length === 0
  const showCategoryEmptyState =
    isCategoryView && !isCategoryLoading && !hasActiveRecipeFilters && categoryRecipes.length === 0
  const visibleCategories = useMemo(() => {
    if (!hasActiveRecipeFilters) return sortedCategories
    if (showNoMatches) return sortedCategories
    return sortedCategories.filter((category) => (categoryCounts[category.id] ?? 0) > 0)
  }, [categoryCounts, hasActiveRecipeFilters, showNoMatches, sortedCategories])
  const categoryGridElement = useMemo(
    () => (
      <CategoryGrid
        categories={visibleCategories}
        categoryCounts={categoryCounts}
        showCategorySkeleton={showCategorySkeleton}
        SkeletonBlock={SkeletonBlock}
        onCategoryPress={onCategoryPress}
      />
    ),
    [visibleCategories, categoryCounts, showCategorySkeleton, SkeletonBlock, onCategoryPress],
  )
  const showEmptyState = !isLoading && !hasAnyRecipes

  const renderCategorySkeletons = useCallback(
    (count: number, className?: string) => (
      <View className={className}>
        {Array.from({ length: count }, (_, index) => (
          <View
            key={`recipe-skeleton-${index}`}
            className="mx-5 mb-5 overflow-hidden rounded-3xl border border-[#E6D6C7] bg-[#FFFAEB]"
          >
            <Animated.View className="h-[190px] bg-[#E6D6C7]" style={{ opacity: pulse }} />
            <View className="p-4">
              <Animated.View
                className="h-4 w-2/3 rounded-full bg-[#E6D6C7]"
                style={{ opacity: pulse }}
              />
              <Animated.View
                className="mt-3 h-3 w-full rounded-full bg-[#E6D6C7]"
                style={{ opacity: pulse }}
              />
              <Animated.View
                className="mt-2 h-3 w-4/5 rounded-full bg-[#E6D6C7]"
                style={{ opacity: pulse }}
              />
            </View>
          </View>
        ))}
      </View>
    ),
    [pulse],
  )

  const renderCategoryRecipe = useCallback(
    ({ item }: { item: (typeof filteredRecipes)[number] }) => (
      <Pressable
        onPress={() => router.push(`/recipe/${item.id}`)}
        className="mx-5 mb-5 overflow-hidden rounded-3xl border border-[#E6D6C7] bg-[#FFFAEB]"
      >
        {item.imageUrl ? (
          <ImageBackground source={{ uri: item.imageUrl }} style={{ height: 190 }}>
            <View className="flex-1 justify-between p-4">
              <View className="items-end">
                {item.isFavorite ? (
                  <View className="rounded-full bg-[#FFFAEB] p-1">
                    <Ionicons name="heart" size={18} color="#B84B30" />
                  </View>
                ) : null}
              </View>
              <View className="self-start rounded-full bg-[#B84B30] px-3 py-1">
                <Text className="text-sm font-semibold text-[#FFFAEB]">{item.category}</Text>
              </View>
            </View>
          </ImageBackground>
        ) : (
          <View className="h-[190px] justify-between bg-[#E6D6C7] p-4">
            <View className="items-end">
              {item.isFavorite ? (
                <View className="rounded-full bg-[#FFFAEB] p-1">
                  <Ionicons name="heart" size={18} color="#B84B30" />
                </View>
              ) : null}
            </View>
            <View className="self-start rounded-full bg-[#B84B30] px-3 py-1">
              <Text className="text-sm font-semibold text-[#FFFAEB]">{item.category}</Text>
            </View>
          </View>
        )}

        <View className="p-4">
          <Text className="text-base font-semibold text-[#3B2A26]">{item.title}</Text>
          <Text className="mt-1 text-sm text-[#9F8B86]">{item.description}</Text>
          <View className="mt-3 flex-row items-center">
            <View className="mr-3 flex-row items-center">
              <Ionicons name="time-outline" size={14} color="#B84B30" />
              <Text className="ml-1 text-sm text-[#9F8B86]">{item.cookTime}</Text>
            </View>
            <View className="flex-row items-center">
              <Ionicons name="people-outline" size={14} color="#B84B30" />
              <Text className="ml-1 text-sm text-[#9F8B86]">{item.servings} servings</Text>
            </View>
          </View>
          <View className="mt-3 flex-row flex-wrap">
            {item.tags.map((tag) => (
              <View
                key={`${item.id}-${tag}`}
                className="mb-2 mr-2 rounded-full border border-[#E6D6C7] bg-[#FDF2DA] px-3 py-1"
              >
                <Text className="text-xs font-medium text-[#9F8B86]">{tag}</Text>
              </View>
            ))}
          </View>
        </View>
      </Pressable>
    ),
    [router],
  )

  const renderCategoryEmpty = useCallback(() => {
    if (isCategoryLoading) {
      return renderCategorySkeletons(3, 'pt-6')
    }

    if (showCategoryNoMatches) {
      return (
        <View className="mx-5 rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] p-4">
          <Text className="text-base text-[#3B2A26]">No recipes found in this category.</Text>
          <Text className="mt-1 text-base text-[#9F8B86]">
            <Text className="font-semibold text-[#B84B30]" onPress={() => router.push('/add')}>
              Add recipe now
            </Text>
            .
          </Text>
        </View>
      )
    }

    if (showCategoryEmptyState) {
      return (
        <View className="mx-5 rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] p-4">
          <Text className="text-base text-[#3B2A26]">No recipes found in this category.</Text>
          <Text className="mt-1 text-base text-[#9F8B86]">
            <Text className="font-semibold text-[#B84B30]" onPress={() => router.push('/add')}>
              Add recipe now
            </Text>
            .
          </Text>
        </View>
      )
    }

    return null
  }, [
    isCategoryLoading,
    renderCategorySkeletons,
    router,
    showCategoryEmptyState,
    showCategoryNoMatches,
  ])

  const categorySubheaderElement = useMemo(
    () => (
      <View className="px-5">
        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={() => router.setParams({ category: undefined })}
            className="h-8 w-8 items-center justify-center"
          >
            <Ionicons name="arrow-back" size={18} color="#3B2A26" />
          </Pressable>
          <Text className="text-2xl font-semibold text-[#3B2A26]">{categoryLabel}</Text>
        </View>
        <View>
          {isCategoryLoading ? (
            <Animated.View
              className="mt-2 h-3 w-24 rounded-full bg-[#E6D6C7]"
              style={{ opacity: pulse }}
            />
          ) : filteredRecipes.length > 0 ? (
            <Text className="mt-1 text-base text-[#9F8B86]">
              {filteredRecipes.length} {filteredRecipes.length === 1 ? 'recipe' : 'recipes'}
            </Text>
          ) : null}
        </View>
        <View className="mt-4" />
      </View>
    ),
    [categoryLabel, filteredRecipes.length, isCategoryLoading, pulse, router],
  )

  if (isCategoryView) {
    return (
      <SafeAreaView className="flex-1 bg-[#F0F0F0]" edges={['top']}>
        {headerElement}
        <FlatList
          data={filteredRecipes}
          renderItem={renderCategoryRecipe}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={categorySubheaderElement}
          ListEmptyComponent={renderCategoryEmpty}
          contentContainerStyle={{ paddingBottom: 24 }}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />}
          onEndReached={() => {
            if (!categoryRecipesQuery.hasNextPage || categoryRecipesQuery.isFetchingNextPage) return
            void categoryRecipesQuery.fetchNextPage()
          }}
          onEndReachedThreshold={0.6}
          ListFooterComponent={
            categoryRecipesQuery.isFetchingNextPage ? renderCategorySkeletons(2, 'pt-2 pb-8') : null
          }
          windowSize={5}
          initialNumToRender={10}
          maxToRenderPerBatch={6}
          removeClippedSubviews
        />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F0F0F0]" edges={['top']}>
      {headerElement}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />}
      >
        <View className="px-5">
          <View className="flex-row items-center gap-2">
            <Text className="text-base font-semibold text-[#3B2A26]">Browse by Category</Text>
            {showNoMatches ? (
              <Text className="mt-0.5 text-sm font-medium uppercase text-[#9F8B86]">
                No recipes found
              </Text>
            ) : null}
          </View>
          {showEmptyState ? (
            <View className="mt-4 gap-3 rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] p-5">
              <View>
                <Text className="text-base font-semibold text-[#3B2A26]">Build your burrow</Text>
                <Text className="mt-1 text-base text-[#9F8B86]">
                  Add your first recipe and it will show up here for quick access.
                </Text>
              </View>
              <Button className="w-full" onPress={() => router.push('/add')}>
                Add a recipe
              </Button>
            </View>
          ) : null}
          {showCategories ? categoryGridElement : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
