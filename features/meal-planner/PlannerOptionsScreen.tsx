import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'

import { ConfirmModal } from '@/components/ui/ConfirmModal'
import { createErrorContext } from '@/lib/errorContext'
import { qkMealPlan } from '@/lib/queryKeys'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useSupabase } from '@/providers/SupabaseProvider'
import { clearMealsForWeek, fetchMealPlan } from './mealPlannerApi'

export const PlannerOptionsScreen = () => {
  const { weekStart } = useLocalSearchParams<{ weekStart?: string }>()
  const router = useRouter()
  const { bottom } = useSafeAreaInsets()
  const { supabase, user } = useSupabase()
  const { reportError } = useErrorReporter()
  const queryClient = useQueryClient()
  const [confirmAction, setConfirmAction] = useState<'clearWeek' | null>(null)

  const weekStartKey = typeof weekStart === 'string' ? weekStart : null

  const mealPlanQuery = useQuery({
    queryKey: qkMealPlan(user?.id, weekStartKey ?? ''),
    queryFn: () => fetchMealPlan(supabase, user!.id, weekStartKey!),
    enabled: Boolean(user?.id && weekStartKey),
  })

  const weekHasMeals = (mealPlanQuery.data?.items.length ?? 0) > 0

  const clearWeekMutation = useMutation({
    mutationFn: () => {
      if (!mealPlanQuery.data?.id) throw new Error('No meal plan to clear')
      return clearMealsForWeek(supabase, mealPlanQuery.data.id)
    },
    onSuccess: () => {
      if (user?.id && weekStartKey) {
        queryClient.invalidateQueries({ queryKey: qkMealPlan(user.id, weekStartKey) })
      }
      setConfirmAction(null)
      router.back()
    },
    onError: (error) => {
      reportError({
        code: 'meal_plan_clear_week_failed',
        cause: error,
        context: createErrorContext({
          feature: 'meal-planner',
          screen: 'PlannerOptionsScreen',
          action: 'clear_week',
        }),
      })
      setConfirmAction(null)
    },
  })

  const isMutating = clearWeekMutation.isPending

  return (
    <View className="flex-1 bg-[#F0F0F0]">
      <View className="border-b border-[#E6D6C7] bg-[#F0F0F0] px-4 pb-3 pt-4">
        <View className="flex-row items-center justify-between">
          <Pressable onPress={() => router.back()} hitSlop={10}>
            <Text className="text-base text-[#B84B30]">Cancel</Text>
          </Pressable>
          <View>
            <Text className="text-lg font-semibold text-[#3B2A26]">Options</Text>
          </View>
          <View className="w-16" />
        </View>
      </View>

      <View className="px-5 pt-6">
        <View className="overflow-hidden rounded-2xl bg-[#FFFAEB]">
          <Pressable
            onPress={() => setConfirmAction('clearWeek')}
            disabled={isMutating || !weekHasMeals}
            className={`border-b border-[#E6D6C7] bg-white px-4 py-3 ${
              isMutating || !weekHasMeals ? 'opacity-50' : ''
            }`}
          >
            <View className="flex-row items-center">
              <Ionicons name="calendar-outline" size={18} color="#B84B30" />
              <Text className="ml-2 text-base font-semibold text-[#B84B30]">Clear This Week</Text>
            </View>
            <Text className="mt-1 text-sm text-[#9F8B86]">
              {weekHasMeals ? 'Remove all meals from the current week' : 'No meals this week'}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={{ height: Math.max(16, bottom) }} />

      <ConfirmModal
        visible={confirmAction === 'clearWeek'}
        title="Clear this week?"
        description="This will remove all planned meals for this week. This cannot be undone."
        confirmText="Clear Week"
        cancelText="Cancel"
        onConfirm={() => clearWeekMutation.mutate()}
        onCancel={() => setConfirmAction(null)}
        isDestructive
      />
    </View>
  )
}
