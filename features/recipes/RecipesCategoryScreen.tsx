import { Ionicons } from '@expo/vector-icons'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Animated, FlatList, ImageBackground, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { ProfileAvatarButton } from '@/components/profile/ProfileAvatarButton'
import { Input } from '@/components/ui/Input'
import { getDietaryTags, useFilterStore } from '@/features/filters/useFilterStore'
import { fetchCategoryBySlug, fetchRecipesByCategory } from '@/features/recipes/recipesApi'
import { filterRecipes } from '@/features/recipes/recipeSearch'
import { useSupabase } from '@/providers/SupabaseProvider'

export const RecipesCategoryScreen = () => {
  const router = useRouter()
  const { category, categoryLabel: categoryLabelParam } = useLocalSearchParams<{
    category?: string
    categoryLabel?: string
  }>()
  const { supabase, user, initialized } = useSupabase()
  const { filters, setSearch } = useFilterStore()
  const pulse = useRef(new Animated.Value(0.35)).current
  const [localSearch, setLocalSearch] = useState(filters.search)
  const inputTextStyle = { fontSize: 14, lineHeight: 18 }
  const pageSize = 3

  const categoryQuery = useQuery({
    queryKey: ['recipe-category', category],
    queryFn: () => fetchCategoryBySlug(supabase, category!),
    enabled: !!category && initialized,
  })

  const recipesQuery = useInfiniteQuery({
    queryKey: ['recipe-category-recipes', category, user?.id],
    queryFn: ({ pageParam = 0 }) =>
      fetchRecipesByCategory(supabase, categoryQuery.data!.id, {
        profileId: user?.id ?? null,
        limit: pageSize,
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length < pageSize ? undefined : allPages.length * pageSize,
    enabled: !!category && initialized && !!categoryQuery.data?.id,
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

  const isLoading = categoryQuery.isLoading || recipesQuery.isLoading
  const categoryLabel = categoryLabelParam ?? categoryQuery.data?.name ?? 'Recipes'

  const filteredRecipes = useMemo(() => {
    const activeTags = Array.from(new Set([...filters.tags, ...getDietaryTags(filters.dietary)]))
    const activeCategory = !isLoading && categoryLabel !== 'Recipes' ? categoryLabel : undefined
    const recipes = recipesQuery.data?.pages.flat() ?? []
    const categorizedRecipes =
      categoryLabel === 'Recipes'
        ? recipes
        : recipes.map((recipe) => ({ ...recipe, category: categoryLabel }))
    const base = filterRecipes({
      recipes: categorizedRecipes,
      search: filters.search,
      category: activeCategory,
      tags: activeTags,
      recentOnly: filters.recentlyAddedOnly,
    })

    return filters.favoritesOnly ? base.filter((recipe) => recipe.isFavorite) : base
  }, [
    categoryLabel,
    filters.dietary,
    filters.favoritesOnly,
    filters.search,
    filters.tags,
    isLoading,
    recipesQuery.data,
  ])

  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.tags.length > 0 ||
    filters.favoritesOnly ||
    filters.recentlyAddedOnly ||
    Object.values(filters.dietary).some(Boolean)
  const hasActiveSheetFilters =
    filters.tags.length > 0 ||
    filters.favoritesOnly ||
    filters.recentlyAddedOnly ||
    Object.values(filters.dietary).some(Boolean)
  const showNoMatches = hasActiveFilters && filteredRecipes.length === 0
  const showEmptyState = !hasActiveFilters && filteredRecipes.length === 0

  const stickyHeaderElement = useMemo(
    () => (
      <View className="px-5 pb-4 pt-6">
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={() => router.back()}
            className="h-10 w-10 items-center justify-center"
          >
            <Ionicons name="arrow-back" size={22} color="#3B2A26" />
          </Pressable>
          <View className="flex-row items-center gap-3">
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
            <ProfileAvatarButton />
          </View>
        </View>

        <Text className="mt-3 text-4xl text-[#2F3D34]" style={{ fontFamily: 'Bebas Neue' }}>
          Recipes
        </Text>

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
    ),
    [hasActiveSheetFilters, inputTextStyle, localSearch, router, setLocalSearch],
  )

  const listHeaderElement = useMemo(
    () => (
      <View className="px-5">
        <Text className="text-2xl font-semibold text-[#3B2A26]">{categoryLabel}</Text>
        {isLoading ? (
          <Animated.View
            className="mt-2 h-3 w-24 rounded-full bg-[#E6D6C7]"
            style={{ opacity: pulse }}
          />
        ) : filteredRecipes.length > 0 ? (
          <Text className="mt-1 text-base text-[#9F8B86]">
            {filteredRecipes.length} {filteredRecipes.length === 1 ? 'recipe' : 'recipes'}
          </Text>
        ) : null}
        <View className="mt-4" />
      </View>
    ),
    [categoryLabel, filteredRecipes.length, isLoading, pulse],
  )

  const renderRecipe = useCallback(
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

  const renderEmpty = useCallback(() => {
    if (isLoading) {
      return renderCategorySkeletons(3, 'pt-6')
    }

    if (showNoMatches) {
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

    if (showEmptyState) {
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
  }, [isLoading, renderCategorySkeletons, router, showEmptyState, showNoMatches])

  return (
    <SafeAreaView className="flex-1 bg-[#F0F0F0]" edges={['top']}>
      {stickyHeaderElement}
      <FlatList
        data={filteredRecipes}
        renderItem={renderRecipe}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={listHeaderElement}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={{ paddingBottom: 32 }}
        onEndReached={() => {
          if (!recipesQuery.hasNextPage || recipesQuery.isFetchingNextPage) return
          void recipesQuery.fetchNextPage()
        }}
        onEndReachedThreshold={0.6}
        ListFooterComponent={
          recipesQuery.isFetchingNextPage ? renderCategorySkeletons(2, 'pt-2 pb-8') : null
        }
        windowSize={5}
        initialNumToRender={10}
        maxToRenderPerBatch={6}
        removeClippedSubviews
      />
    </SafeAreaView>
  )
}
