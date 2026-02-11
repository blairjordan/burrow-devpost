import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Image, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { Spinner } from '@/components/ui/Spinner'
import { createErrorContext } from '@/lib/errorContext'
import { qkMealPlan, qkUserRecipes } from '@/lib/queryKeys'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useSupabase } from '@/providers/SupabaseProvider'
import {
  addMealToDate,
  fetchMealPlan,
  fetchUserRecipes,
  formatDateKey,
  getWeekStart,
  MealPlan,
  MealType,
  removeMealFromDate,
  removeMealPlanItem,
} from './mealPlannerApi'
import { RecipePickerModal } from './components/RecipePickerModal'

type PlannerRecipe = Awaited<ReturnType<typeof fetchUserRecipes>>[number]

const buildMealPlanItemFromRecipe = (options: {
  recipe: PlannerRecipe
  mealType: MealType
  dateKey: string
}) => {
  const { recipe, mealType, dateKey } = options
  return {
    id: `optimistic-${mealType}-${recipe.id}-${Date.now()}`,
    date: dateKey,
    mealType,
    recipe: {
      id: recipe.id,
      title: recipe.title,
      cookTime: recipe.cookTime,
      imageUrl: recipe.imageUrl,
      tags: recipe.tags,
    },
  }
}

export const DayDetailScreen = () => {
  const router = useRouter()
  const { date: dateParam } = useLocalSearchParams<{ date?: string }>()
  const { supabase, user } = useSupabase()
  const queryClient = useQueryClient()
  const { reportError } = useErrorReporter()
  const [showRecipePicker, setShowRecipePicker] = useState(false)
  const [selectedMealType, setSelectedMealType] = useState<MealType>('dinner')

  const date = useMemo(() => {
    if (!dateParam) return new Date()
    const [year, month, day] = dateParam.split('-').map(Number)
    return new Date(year, month - 1, day)
  }, [dateParam])

  const weekStart = useMemo(() => getWeekStart(date), [date])
  const weekStartKey = formatDateKey(weekStart)
  const dateKey = formatDateKey(date)
  const mealPlanQueryKey = qkMealPlan(user?.id, weekStartKey)

  const dayName = date.toLocaleDateString('en-US', { weekday: 'long' })
  const formattedDate = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })

  const mealPlanQuery = useQuery<MealPlan | null, Error>({
    queryKey: mealPlanQueryKey,
    queryFn: () => fetchMealPlan(supabase, user!.id, weekStartKey),
    enabled: !!user,
  })

  const userRecipesQuery = useQuery<Awaited<ReturnType<typeof fetchUserRecipes>>, Error>({
    queryKey: qkUserRecipes(user?.id),
    queryFn: () => fetchUserRecipes(supabase, user!.id),
    enabled: !!user,
  })

  const mealPlan = mealPlanQuery.data
  const isLoading = mealPlanQuery.isLoading
  const userRecipes = userRecipesQuery.data

  useEffect(() => {
    if (!mealPlanQuery.error) return
    reportError({
      code: 'meal_plan_load_failed',
      cause: mealPlanQuery.error,
      context: createErrorContext({
        feature: 'meal-planner',
        screen: 'DayDetailScreen',
        action: 'load',
        extras: { date: dateKey, weekStart: weekStartKey },
      }),
    })
  }, [dateKey, mealPlanQuery.error, reportError, weekStartKey])

  useEffect(() => {
    if (!userRecipesQuery.error) return
    reportError({
      code: 'meal_plan_recipes_load_failed',
      cause: userRecipesQuery.error,
      context: createErrorContext({
        feature: 'meal-planner',
        screen: 'DayDetailScreen',
        action: 'load_user_recipes',
        extras: { date: dateKey },
      }),
    })
  }, [dateKey, reportError, userRecipesQuery.error])

  const mealsByType = useMemo(() => {
    const meals = mealPlan?.items.filter((item) => item.date === dateKey) || []
    return {
      breakfast: meals.find((m) => m.mealType === 'breakfast'),
      lunch: meals.find((m) => m.mealType === 'lunch'),
      dinner: meals.find((m) => m.mealType === 'dinner'),
      sides: meals.filter((m) => m.mealType === 'side'),
    }
  }, [mealPlan, dateKey])

  const addMealMutation = useMutation({
    mutationFn: ({ recipeId, mealType }: { recipeId: string; mealType: MealType }) =>
      addMealToDate(supabase, user!.id, weekStartKey, dateKey, recipeId, mealType),
    onMutate: async ({ recipeId, mealType }) => {
      await queryClient.cancelQueries({ queryKey: mealPlanQueryKey })
      const previousMealPlan = queryClient.getQueryData<MealPlan | null>(mealPlanQueryKey)
      const selectedRecipe = (userRecipes || []).find((recipe) => recipe.id === recipeId)
      if (!selectedRecipe) {
        return { previousMealPlan }
      }
      const optimisticItem = buildMealPlanItemFromRecipe({
        recipe: selectedRecipe,
        mealType,
        dateKey,
      })

      queryClient.setQueryData<MealPlan | null>(mealPlanQueryKey, (current) => {
        const basePlan = current ?? {
          id: `optimistic-${weekStartKey}`,
          weekStart: weekStartKey,
          items: [],
        }

        if (mealType === 'side') {
          return {
            ...basePlan,
            items: [...basePlan.items, optimisticItem],
          }
        }

        const nextItems = basePlan.items.filter(
          (item) => !(item.date === dateKey && item.mealType === mealType),
        )

        return {
          ...basePlan,
          items: [...nextItems, optimisticItem],
        }
      })

      return { previousMealPlan }
    },
    onError: (error, _, context) => {
      queryClient.setQueryData(mealPlanQueryKey, context?.previousMealPlan ?? null)
      reportError({
        code: 'meal_plan_add_failed',
        cause: error,
        context: createErrorContext({
          feature: 'meal-planner',
          screen: 'DayDetailScreen',
          action: 'add_meal',
          extras: { date: dateKey, weekStart: weekStartKey },
        }),
      })
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: mealPlanQueryKey })
    },
  })

  const removeMealMutation = useMutation({
    mutationFn: (mealType: MealType) =>
      removeMealFromDate(supabase, mealPlan!.id, dateKey, mealType),
    onMutate: async (mealType) => {
      await queryClient.cancelQueries({ queryKey: mealPlanQueryKey })
      const previousMealPlan = queryClient.getQueryData<MealPlan | null>(mealPlanQueryKey)

      queryClient.setQueryData<MealPlan | null>(mealPlanQueryKey, (current) => {
        if (!current) return current
        return {
          ...current,
          items: current.items.filter(
            (item) => !(item.date === dateKey && item.mealType === mealType),
          ),
        }
      })

      return { previousMealPlan }
    },
    onError: (error, _, context) => {
      queryClient.setQueryData(mealPlanQueryKey, context?.previousMealPlan ?? null)
      reportError({
        code: 'meal_plan_remove_failed',
        cause: error,
        context: createErrorContext({
          feature: 'meal-planner',
          screen: 'DayDetailScreen',
          action: 'remove_meal',
          extras: { date: dateKey, weekStart: weekStartKey },
        }),
      })
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: mealPlanQueryKey })
    },
  })

  const removeSideMutation = useMutation({
    mutationFn: (itemId: string) => removeMealPlanItem(supabase, itemId),
    onMutate: async (itemId) => {
      await queryClient.cancelQueries({ queryKey: mealPlanQueryKey })
      const previousMealPlan = queryClient.getQueryData<MealPlan | null>(mealPlanQueryKey)

      queryClient.setQueryData<MealPlan | null>(mealPlanQueryKey, (current) => {
        if (!current) return current
        return {
          ...current,
          items: current.items.filter((item) => item.id !== itemId),
        }
      })

      return { previousMealPlan }
    },
    onError: (error, _, context) => {
      queryClient.setQueryData(mealPlanQueryKey, context?.previousMealPlan ?? null)
      reportError({
        code: 'meal_plan_remove_failed',
        cause: error,
        context: createErrorContext({
          feature: 'meal-planner',
          screen: 'DayDetailScreen',
          action: 'remove_side',
          extras: { date: dateKey, weekStart: weekStartKey },
        }),
      })
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: mealPlanQueryKey })
    },
  })

  const handleAddMeal = useCallback(
    (recipeId: string) => {
      addMealMutation.mutate({ recipeId, mealType: selectedMealType })
      setShowRecipePicker(false)
    },
    [addMealMutation, selectedMealType],
  )

  const handleRemoveMeal = useCallback(
    (mealType: MealType) => {
      if (!mealPlan) return
      removeMealMutation.mutate(mealType)
    },
    [mealPlan, removeMealMutation],
  )

  const handleOpenMeal = useCallback(
    (recipeId: string) => {
      router.push(`/recipe/${recipeId}`)
    },
    [router],
  )

  return (
    <SafeAreaView className="flex-1 bg-[#F0F0F0]" edges={['top']}>
      <View className="flex-1">
        <View className="px-5 pt-4">
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color="#3B2A26" />
          </Pressable>

          <Text className="mt-4 text-3xl text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
            {dayName}
          </Text>
          <Text className="text-base text-[#9F8B86]">{formattedDate}</Text>
        </View>

        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <Spinner />
          </View>
        ) : (
          <ScrollView className="flex-1 px-5 pt-6" contentContainerStyle={{ paddingBottom: 32 }}>
            {/* Breakfast Card */}
            <View className="mb-4 rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] p-4">
              <Text className="text-base font-semibold text-[#3B2A26]">Breakfast</Text>

              {mealsByType.breakfast ? (
                <View className="mt-3">
                  <Pressable
                    onPress={() => handleOpenMeal(mealsByType.breakfast!.recipe.id)}
                    className="flex-row items-center"
                  >
                    {mealsByType.breakfast.recipe.imageUrl ? (
                      <Image
                        source={{ uri: mealsByType.breakfast.recipe.imageUrl }}
                        className="h-16 w-16 rounded-xl"
                        resizeMode="cover"
                        style={{ width: 64, height: 64 }}
                      />
                    ) : (
                      <View className="h-16 w-16 items-center justify-center rounded-xl bg-[#E6D6C7]">
                        <Ionicons name="restaurant-outline" size={24} color="#9F8B86" />
                      </View>
                    )}
                    <View className="ml-3 flex-1">
                      <Text className="text-base font-semibold text-[#3B2A26]">
                        {mealsByType.breakfast.recipe.title}
                      </Text>
                      {mealsByType.breakfast.recipe.cookTime && (
                        <Text className="mt-0.5 text-sm text-[#9F8B86]">
                          {mealsByType.breakfast.recipe.cookTime}
                        </Text>
                      )}
                      {mealsByType.breakfast.recipe.tags.length > 0 && (
                        <View className="mt-2 flex-row flex-wrap">
                          {mealsByType.breakfast.recipe.tags.slice(0, 3).map((tag) => (
                            <View
                              key={tag}
                              className="mb-1 mr-1 rounded-full bg-[#F0F0F0] px-2 py-0.5"
                            >
                              <Text className="text-xs text-[#9F8B86]">{tag}</Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                  </Pressable>

                  <View className="mt-4 flex-row gap-2">
                    <Pressable
                      onPress={() => handleRemoveMeal('breakfast')}
                      disabled={removeMealMutation.isPending}
                      className="flex-1 flex-row items-center justify-center rounded-xl border border-[#E6D6C7] bg-[#F0F0F0] py-2.5"
                    >
                      <Ionicons name="close" size={14} color="#9F8B86" />
                      <Text className="ml-2 text-sm text-[#9F8B86]">Remove</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable
                  onPress={() => {
                    setSelectedMealType('breakfast')
                    setShowRecipePicker(true)
                  }}
                  className="mt-3 items-center justify-center rounded-xl border border-dashed border-[#E6D6C7] bg-[#F0F0F0] py-8"
                >
                  <Ionicons name="add" size={24} color="#9F8B86" />
                  <Text className="mt-1 text-base text-[#9F8B86]">Add Breakfast</Text>
                </Pressable>
              )}
            </View>

            {/* Lunch Card */}
            <View className="mb-4 rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] p-4">
              <Text className="text-base font-semibold text-[#3B2A26]">Lunch</Text>

              {mealsByType.lunch ? (
                <View className="mt-3">
                  <Pressable
                    onPress={() => handleOpenMeal(mealsByType.lunch!.recipe.id)}
                    className="flex-row items-center"
                  >
                    {mealsByType.lunch.recipe.imageUrl ? (
                      <Image
                        source={{ uri: mealsByType.lunch.recipe.imageUrl }}
                        className="h-16 w-16 rounded-xl"
                        resizeMode="cover"
                        style={{ width: 64, height: 64 }}
                      />
                    ) : (
                      <View className="h-16 w-16 items-center justify-center rounded-xl bg-[#E6D6C7]">
                        <Ionicons name="restaurant-outline" size={24} color="#9F8B86" />
                      </View>
                    )}
                    <View className="ml-3 flex-1">
                      <Text className="text-base font-semibold text-[#3B2A26]">
                        {mealsByType.lunch.recipe.title}
                      </Text>
                      {mealsByType.lunch.recipe.cookTime && (
                        <Text className="mt-0.5 text-sm text-[#9F8B86]">
                          {mealsByType.lunch.recipe.cookTime}
                        </Text>
                      )}
                      {mealsByType.lunch.recipe.tags.length > 0 && (
                        <View className="mt-2 flex-row flex-wrap">
                          {mealsByType.lunch.recipe.tags.slice(0, 3).map((tag) => (
                            <View
                              key={tag}
                              className="mb-1 mr-1 rounded-full bg-[#F0F0F0] px-2 py-0.5"
                            >
                              <Text className="text-xs text-[#9F8B86]">{tag}</Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                  </Pressable>

                  <View className="mt-4 flex-row gap-2">
                    <Pressable
                      onPress={() => handleRemoveMeal('lunch')}
                      disabled={removeMealMutation.isPending}
                      className="flex-1 flex-row items-center justify-center rounded-xl border border-[#E6D6C7] bg-[#F0F0F0] py-2.5"
                    >
                      <Ionicons name="close" size={14} color="#9F8B86" />
                      <Text className="ml-2 text-sm text-[#9F8B86]">Remove</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable
                  onPress={() => {
                    setSelectedMealType('lunch')
                    setShowRecipePicker(true)
                  }}
                  className="mt-3 items-center justify-center rounded-xl border border-dashed border-[#E6D6C7] bg-[#F0F0F0] py-8"
                >
                  <Ionicons name="add" size={24} color="#9F8B86" />
                  <Text className="mt-1 text-base text-[#9F8B86]">Add Lunch</Text>
                </Pressable>
              )}
            </View>

            {/* Dinner Card */}
            <View className="mb-4 rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] p-4">
              <Text className="text-base font-semibold text-[#3B2A26]">Dinner</Text>

              {mealsByType.dinner ? (
                <View className="mt-3">
                  <Pressable
                    onPress={() => handleOpenMeal(mealsByType.dinner!.recipe.id)}
                    className="flex-row items-center"
                  >
                    {mealsByType.dinner.recipe.imageUrl ? (
                      <Image
                        source={{ uri: mealsByType.dinner.recipe.imageUrl }}
                        className="h-16 w-16 rounded-xl"
                        resizeMode="cover"
                        style={{ width: 64, height: 64 }}
                      />
                    ) : (
                      <View className="h-16 w-16 items-center justify-center rounded-xl bg-[#E6D6C7]">
                        <Ionicons name="restaurant-outline" size={24} color="#9F8B86" />
                      </View>
                    )}
                    <View className="ml-3 flex-1">
                      <Text className="text-base font-semibold text-[#3B2A26]">
                        {mealsByType.dinner.recipe.title}
                      </Text>
                      {mealsByType.dinner.recipe.cookTime && (
                        <Text className="mt-0.5 text-sm text-[#9F8B86]">
                          {mealsByType.dinner.recipe.cookTime}
                        </Text>
                      )}
                      {mealsByType.dinner.recipe.tags.length > 0 && (
                        <View className="mt-2 flex-row flex-wrap">
                          {mealsByType.dinner.recipe.tags.slice(0, 3).map((tag) => (
                            <View
                              key={tag}
                              className="mb-1 mr-1 rounded-full bg-[#F0F0F0] px-2 py-0.5"
                            >
                              <Text className="text-xs text-[#9F8B86]">{tag}</Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                  </Pressable>

                  <View className="mt-4 flex-row gap-2">
                    <Pressable
                      onPress={() => handleRemoveMeal('dinner')}
                      disabled={removeMealMutation.isPending}
                      className="flex-1 flex-row items-center justify-center rounded-xl border border-[#E6D6C7] bg-[#F0F0F0] py-2.5"
                    >
                      <Ionicons name="close" size={14} color="#9F8B86" />
                      <Text className="ml-2 text-sm text-[#9F8B86]">Remove</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable
                  onPress={() => {
                    setSelectedMealType('dinner')
                    setShowRecipePicker(true)
                  }}
                  className="mt-3 items-center justify-center rounded-xl border border-dashed border-[#E6D6C7] bg-[#F0F0F0] py-8"
                >
                  <Ionicons name="add" size={24} color="#9F8B86" />
                  <Text className="mt-1 text-base text-[#9F8B86]">Add Dinner</Text>
                </Pressable>
              )}
            </View>

            <View className="rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] p-4">
              <Text className="text-base font-semibold text-[#3B2A26]">Snacks</Text>

              {mealsByType.sides.map((side) => (
                <View key={side.id} className="mt-3">
                  <Pressable
                    onPress={() => handleOpenMeal(side.recipe.id)}
                    className="flex-row items-center"
                  >
                    {side.recipe.imageUrl ? (
                      <Image
                        source={{ uri: side.recipe.imageUrl }}
                        className="h-16 w-16 rounded-xl"
                        resizeMode="cover"
                        style={{ width: 64, height: 64 }}
                      />
                    ) : (
                      <View className="h-16 w-16 items-center justify-center rounded-xl bg-[#E6D6C7]">
                        <Ionicons name="restaurant-outline" size={24} color="#9F8B86" />
                      </View>
                    )}
                    <View className="ml-3 flex-1">
                      <Text className="text-base font-semibold text-[#3B2A26]">
                        {side.recipe.title}
                      </Text>
                      {side.recipe.cookTime && (
                        <Text className="mt-0.5 text-sm text-[#9F8B86]">
                          {side.recipe.cookTime}
                        </Text>
                      )}
                      {side.recipe.tags.length > 0 && (
                        <View className="mt-2 flex-row flex-wrap">
                          {side.recipe.tags.slice(0, 3).map((tag) => (
                            <View
                              key={tag}
                              className="mb-1 mr-1 rounded-full bg-[#F0F0F0] px-2 py-0.5"
                            >
                              <Text className="text-xs text-[#9F8B86]">{tag}</Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                    <Pressable
                      onPress={() => removeSideMutation.mutate(side.id)}
                      disabled={removeSideMutation.isPending}
                      hitSlop={8}
                      className="ml-2 h-8 w-8 items-center justify-center rounded-full bg-[#F0F0F0]"
                    >
                      <Ionicons name="close" size={16} color="#9F8B86" />
                    </Pressable>
                  </Pressable>
                </View>
              ))}

              <Pressable
                onPress={() => {
                  setSelectedMealType('side')
                  setShowRecipePicker(true)
                }}
                className="mt-3 items-center justify-center rounded-xl border border-dashed border-[#E6D6C7] bg-[#F0F0F0] py-8"
              >
                <Ionicons name="add" size={24} color="#9F8B86" />
                <Text className="mt-1 text-base text-[#9F8B86]">Add Snack</Text>
              </Pressable>
            </View>
          </ScrollView>
        )}
      </View>

      <RecipePickerModal
        visible={showRecipePicker}
        onClose={() => setShowRecipePicker(false)}
        onSelect={handleAddMeal}
        recipes={userRecipes || []}
        isLoading={addMealMutation.isPending}
      />
    </SafeAreaView>
  )
}
