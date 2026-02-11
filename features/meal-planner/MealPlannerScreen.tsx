import { Ionicons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Image, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { ProfileAvatarButton } from '@/components/profile/ProfileAvatarButton'
import { ScreenHeader } from '@/components/ui/ScreenHeader'
import { Spinner } from '@/components/ui/Spinner'
import { createErrorContext } from '@/lib/errorContext'
import { qkMealPlan } from '@/lib/queryKeys'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useSupabase } from '@/providers/SupabaseProvider'
import {
  fetchMealPlan,
  formatDateKey,
  formatWeekRange,
  getWeekDates,
  getWeekStart,
  MealPlan,
  MealPlanItem,
} from './mealPlannerApi'

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const MealPlannerScreen = () => {
  const router = useRouter()
  const { supabase, user } = useSupabase()
  const { reportError } = useErrorReporter()
  const [currentWeekStart, setCurrentWeekStart] = useState(() => getWeekStart(new Date()))
  const [selectedDate, setSelectedDate] = useState(() => new Date())

  const weekStartKey = formatDateKey(currentWeekStart)

  const mealPlanQuery = useQuery<MealPlan | null, Error>({
    queryKey: qkMealPlan(user?.id, weekStartKey),
    queryFn: () => fetchMealPlan(supabase, user!.id, weekStartKey),
    enabled: !!user,
  })

  const mealPlan = mealPlanQuery.data
  const isLoading = mealPlanQuery.isLoading

  useEffect(() => {
    if (!mealPlanQuery.error) return
    reportError({
      code: 'meal_plan_load_failed',
      cause: mealPlanQuery.error,
      context: createErrorContext({
        feature: 'meal-planner',
        screen: 'MealPlannerScreen',
        action: 'load_week',
        extras: { weekStart: weekStartKey },
      }),
    })
  }, [mealPlanQuery.error, reportError, weekStartKey])

  const weekDates = useMemo(() => getWeekDates(currentWeekStart), [currentWeekStart])

  const isPastWeek = useMemo(() => {
    const todayWeekStart = getWeekStart(new Date())
    return currentWeekStart < todayWeekStart
  }, [currentWeekStart])

  const mealsByDate = useMemo(() => {
    const map = new Map<string, MealPlanItem[]>()
    mealPlan?.items.forEach((item) => {
      const existing = map.get(item.date) || []
      map.set(item.date, [...existing, item])
    })
    return map
  }, [mealPlan])

  const navigateWeek = useCallback((direction: 'prev' | 'next') => {
    setCurrentWeekStart((prev) => {
      const d = new Date(prev)
      d.setDate(d.getDate() + (direction === 'next' ? 7 : -7))
      return d
    })
  }, [])

  const isToday = (date: Date) => {
    const today = new Date()
    return (
      date.getFullYear() === today.getFullYear() &&
      date.getMonth() === today.getMonth() &&
      date.getDate() === today.getDate()
    )
  }

  const isSelected = (date: Date) => {
    return (
      date.getFullYear() === selectedDate.getFullYear() &&
      date.getMonth() === selectedDate.getMonth() &&
      date.getDate() === selectedDate.getDate()
    )
  }

  const thisWeekMeals = useMemo(() => {
    return weekDates
      .map((date) => {
        const dateKey = formatDateKey(date)
        const meals = mealsByDate.get(dateKey)
        if (!meals || meals.length === 0) return null
        return { date, meals }
      })
      .filter(Boolean) as { date: Date; meals: MealPlanItem[] }[]
  }, [weekDates, mealsByDate])

  const handleDayPress = (date: Date) => {
    setSelectedDate(date)
    router.push(`/planner/${formatDateKey(date)}`)
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F0F0F0]" edges={['top']}>
      <View className="px-5 pt-6">
        <ScreenHeader
          title="Meal Planner"
          rightSlot={
            <>
              <Pressable
                onPress={() =>
                  router.push({ pathname: '/planner/options', params: { weekStart: weekStartKey } })
                }
                hitSlop={12}
              >
                <Ionicons name="ellipsis-horizontal" size={22} color="#3B2A26" />
              </Pressable>
              <ProfileAvatarButton />
            </>
          }
        />

        <View className="mt-6 flex-row items-center justify-between rounded-xl border border-[#B84B30]/20  bg-[#FFFAEB]/50 px-4 py-2">
          <Pressable onPress={() => navigateWeek('prev')} hitSlop={12}>
            <Ionicons name="chevron-back" size={20} color="#B84B30" />
          </Pressable>
          <Text className="text-base font-semibold text-[#3B2A26]">
            {formatWeekRange(currentWeekStart)}
          </Text>
          <Pressable onPress={() => navigateWeek('next')} hitSlop={12}>
            <Ionicons name="chevron-forward" size={20} color="#B84B30" />
          </Pressable>
        </View>

        <Pressable
          onPress={() =>
            router.push({ pathname: '/planner/ai-fill-week', params: { weekStart: weekStartKey } })
          }
          disabled={isPastWeek}
          className={`mt-4 flex-row items-center justify-center rounded-xl py-3 ${
            isPastWeek ? 'bg-[#9F8B86]/40' : 'bg-[#B84B30]'
          }`}
        >
          <Ionicons name="sparkles" size={16} color={isPastWeek ? '#9F8B86' : 'white'} />
          <Text
            className={`ml-2 text-base font-semibold ${
              isPastWeek ? 'text-[#9F8B86]' : 'text-white'
            }`}
          >
            AI Fill Week
          </Text>
        </Pressable>

        <View className="mt-6 flex-row justify-between">
          {weekDates.map((date, index) => {
            const dateKey = formatDateKey(date)
            const hasMeal = mealsByDate.has(dateKey)
            const selected = isSelected(date)
            const today = isToday(date)

            return (
              <Pressable
                key={dateKey}
                onPress={() => handleDayPress(date)}
                className="items-center"
              >
                <Text className="text-sm text-[#9F8B86]">{DAY_NAMES[index]}</Text>
                <View
                  className={`mt-1 h-10 w-10 items-center justify-center rounded-full ${
                    selected ? 'bg-[#B84B30]' : today ? 'bg-[#E6D6C7]' : ''
                  }`}
                >
                  <Text
                    className={`text-base font-medium ${
                      selected ? 'text-white' : 'text-[#3B2A26]'
                    }`}
                  >
                    {date.getDate()}
                  </Text>
                </View>
                <View className="mt-1 h-2 flex-row items-center justify-center">
                  {hasMeal && (
                    <View
                      className={`h-1.5 w-1.5 rounded-full ${
                        selected ? 'bg-[#B84B30]' : 'bg-[#B84B30]'
                      }`}
                    />
                  )}
                </View>
              </Pressable>
            )
          })}
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
        <View className="px-5">
          <View className="mt-6">
            <Text className="text-lg font-semibold text-[#3B2A26]">This Week&apos;s Meals</Text>

            {isLoading && (
              <View className="mt-8 items-center">
                <Spinner />
              </View>
            )}

            {!isLoading && thisWeekMeals.length === 0 && (
              <View className="mt-4 items-center rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] p-4">
                <Image
                  source={require('../../assets/images/meal-planning.png')}
                  className="h-72 w-72"
                  resizeMode="contain"
                  accessibilityLabel="Meal planning illustration"
                />
                <Text className="mt-2 text-center text-base text-[#3B2A26]">
                  No meals planned this week.
                </Text>
                <Text className="mt-1 text-center text-sm text-[#9F8B86]">
                  Tap a day to add dinner, or use AI Fill Week.
                </Text>
              </View>
            )}

            <View className="mt-4">
              {thisWeekMeals.map(({ date, meals }) => {
                const dateKey = formatDateKey(date)
                const today = isToday(date)
                const dayName = date.toLocaleDateString('en-US', { weekday: 'long' })
                const dayNumber = date.getDate()
                const firstMeal = meals[0]

                return (
                  <Pressable
                    key={dateKey}
                    onPress={() => handleDayPress(date)}
                    className="mb-3 flex-row items-center rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] p-3"
                  >
                    {firstMeal.recipe.imageUrl ? (
                      <Image
                        source={{ uri: firstMeal.recipe.imageUrl }}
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
                      <View className="flex-row items-center">
                        <Text className="text-sm text-[#9F8B86]">
                          {dayName}, {dayNumber}
                        </Text>
                        {today && (
                          <View className="ml-2 rounded-full bg-[#B84B30] px-2 py-0.5">
                            <Text className="text-xs font-semibold text-white">Today</Text>
                          </View>
                        )}
                      </View>
                      {meals.length === 1 ? (
                        <>
                          <Text className="mt-1 text-base font-semibold text-[#3B2A26]">
                            {firstMeal.recipe.title}
                          </Text>
                          {firstMeal.recipe.cookTime && (
                            <Text className="mt-0.5 text-sm text-[#9F8B86]">
                              {firstMeal.recipe.cookTime}
                            </Text>
                          )}
                        </>
                      ) : (
                        <>
                          <Text className="mt-1 text-base font-semibold text-[#3B2A26]">
                            {meals.length} meals planned
                          </Text>
                          <Text className="mt-0.5 text-sm text-[#9F8B86]">
                            {meals.map((m) => m.mealType).join(', ')}
                          </Text>
                        </>
                      )}
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#9F8B86" />
                  </Pressable>
                )
              })}
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
