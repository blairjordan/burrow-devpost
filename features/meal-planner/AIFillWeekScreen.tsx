import { Ionicons } from '@expo/vector-icons'
import { useQueryClient } from '@tanstack/react-query'
import { LinearGradient } from 'expo-linear-gradient'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { qkMealPlan } from '@/lib/queryKeys'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useSupabase } from '@/providers/SupabaseProvider'

type QuickPreference = {
  id: string
  label: string
}

const QUICK_PREFERENCES: QuickPreference[] = [
  { id: 'quick-weeknights', label: 'Quick meals on weeknights' },
  { id: 'easy-friday', label: 'Friday needs to be easy' },
  { id: 'high-protein', label: 'High-protein meals' },
  { id: 'vegetarian-friendly', label: 'Vegetarian friendly' },
  { id: 'kid-friendly', label: 'Kid-friendly meals' },
]

const QUICK_PREFERENCE_LABELS = new Map(
  QUICK_PREFERENCES.map((preference) => [preference.id, preference.label]),
)

type MealTypeOption = {
  id: 'breakfast' | 'lunch' | 'dinner'
  label: string
}

const MEAL_TYPE_OPTIONS: MealTypeOption[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
]

const MIN_DINNER_RECIPES_FOR_FILL = 3

export const AIFillWeekScreen = () => {
  const { weekStart } = useLocalSearchParams<{ weekStart?: string }>()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const queryClient = useQueryClient()
  const { supabase, user } = useSupabase()
  const { reportWarning } = useErrorReporter()

  const weekStartKey = typeof weekStart === 'string' ? weekStart : null

  const [selectedPreferences, setSelectedPreferences] = useState<Set<string>>(new Set())
  const [selectedMealTypes, setSelectedMealTypes] = useState<Set<'breakfast' | 'lunch' | 'dinner'>>(
    new Set(['dinner']),
  )
  const [includeSides, setIncludeSides] = useState(false)
  const [showCustomInstructions, setShowCustomInstructions] = useState(false)
  const [customInstructions, setCustomInstructions] = useState('')
  const [jobId, setJobId] = useState<string | null>(null)
  const [jobStatus, setJobStatus] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [inlineErrorMessage, setInlineErrorMessage] = useState<string | null>(null)
  const [generateButtonWidth, setGenerateButtonWidth] = useState(0)
  const lastStatus = useRef<string | null>(null)
  const shimmerTranslate = useRef(new Animated.Value(0)).current

  const isRunning = jobStatus === 'pending' || jobStatus === 'processing'
  const isBusy = isSubmitting || isRunning
  const selectedPreferenceIds = useMemo(
    () => Array.from(selectedPreferences.values()),
    [selectedPreferences],
  )

  const buildInstructionText = useCallback(
    (options: { customInstructions: string; quickPreferenceIds: string[] }) => {
      const { customInstructions, quickPreferenceIds } = options
      const quickPreferenceLines = quickPreferenceIds
        .map((id) => QUICK_PREFERENCE_LABELS.get(id))
        .filter((label): label is string => Boolean(label))

      const segments = [
        customInstructions.trim(),
        quickPreferenceLines.length
          ? ['Quick preferences:', ...quickPreferenceLines.map((label) => `- ${label}`)].join('\n')
          : '',
      ].filter(Boolean)

      return segments.join('\n\n')
    },
    [],
  )

  const togglePreference = (id: string) => {
    setSelectedPreferences((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const toggleMealType = (id: 'breakfast' | 'lunch' | 'dinner') => {
    setSelectedMealTypes((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        if (next.size > 1) {
          next.delete(id)
        }
      } else {
        next.add(id)
      }
      return next
    })
  }

  const toggleCustomInstructions = () => {
    setShowCustomInstructions((prev) => {
      const next = !prev
      if (!next) setCustomInstructions('')
      return next
    })
  }

  const applyJobUpdate = useCallback(
    (updated: { status?: string; status_message?: string | null }) => {
      const nextStatus = updated?.status ?? null
      const nextMessage = updated?.status_message ?? null
      if (!nextStatus) return

      if (lastStatus.current === nextStatus) return
      lastStatus.current = nextStatus

      if (nextStatus === 'complete') {
        setInlineErrorMessage(null)
        if (weekStartKey) {
          queryClient.invalidateQueries({ queryKey: qkMealPlan(user?.id, weekStartKey) })
        }
        router.back()
        return
      }

      setJobStatus(nextStatus)
      if (nextStatus !== 'failed') {
        setInlineErrorMessage(null)
      }

      if (nextStatus === 'failed') {
        const isActionLimitReached = (nextMessage ?? '')
          .toLowerCase()
          .includes('action limit reached')

        if (isActionLimitReached) {
          setInlineErrorMessage('You have reached your AI limit right now. Please try again later.')
          return
        }

        setInlineErrorMessage("We couldn't finish planning your week.")
        reportWarning({
          code: 'meal_plan_fill_job_failed',
          cause: null,
          context: {
            feature: 'meal-planner',
            screen: 'AIFillWeekScreen',
            action: 'job_failed',
            jobId,
          },
        })
      }
    },
    [jobId, queryClient, reportWarning, router, user?.id, weekStartKey],
  )

  useEffect(() => {
    if (!jobId) return undefined

    const channel = supabase
      .channel(`meal-plan-fill-job-${jobId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'meal_plan_fill_jobs',
          filter: `id=eq.${jobId}`,
        },
        (payload) => {
          applyJobUpdate(payload.new as { status?: string; status_message?: string | null })
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [applyJobUpdate, jobId, supabase])

  useEffect(() => {
    if (!isBusy || generateButtonWidth === 0) return
    shimmerTranslate.setValue(-generateButtonWidth)
    const animation = Animated.loop(
      Animated.timing(shimmerTranslate, {
        toValue: generateButtonWidth,
        duration: 1400,
        useNativeDriver: true,
      }),
    )
    animation.start()
    return () => animation.stop()
  }, [generateButtonWidth, isBusy, shimmerTranslate])

  const handleGenerate = useCallback(async () => {
    if (!user || isBusy || !weekStartKey) {
      if (!user) {
        setInlineErrorMessage('Please sign in again to continue.')
      }
      return
    }

    try {
      setIsSubmitting(true)
      setInlineErrorMessage(null)
      setJobId(null)
      setJobStatus(null)
      lastStatus.current = null

      if (selectedMealTypes.has('dinner')) {
        const { count: dinnerCount, error: dinnerCountError } = await supabase
          .from('recipes')
          .select('id, recipe_categories!inner(slug)', { count: 'exact', head: true })
          .eq('owner_id', user.id)
          .eq('recipe_categories.slug', 'dinner')
          .is('deleted_at', null)

        if (dinnerCountError) throw dinnerCountError

        if ((dinnerCount ?? 0) < MIN_DINNER_RECIPES_FOR_FILL) {
          setInlineErrorMessage(
            `You need at least ${MIN_DINNER_RECIPES_FOR_FILL} dinner recipes to use AI Fill Week.`,
          )
          return
        }
      }

      const instructions = buildInstructionText({
        customInstructions: showCustomInstructions ? customInstructions : '',
        quickPreferenceIds: selectedPreferenceIds,
      })

      const payload = {
        profile_id: user.id,
        week_start: weekStartKey,
        custom_instructions: instructions,
        meal_types: Array.from(selectedMealTypes),
        include_sides: includeSides,
      }

      const { data, error } = await supabase
        .from('meal_plan_fill_jobs')
        .insert(payload)
        .select('id, status, status_message')
        .single()

      if (error) throw error
      if (!data?.id) throw new Error('Fill week job failed.')

      setJobId(data.id)
      setJobStatus(data.status ?? 'pending')
      lastStatus.current = data.status ?? 'pending'
    } catch (error) {
      setInlineErrorMessage('We could not start planning your week right now.')
      reportWarning({
        code: 'meal_plan_fill_job_failed',
        cause: error,
        context: {
          feature: 'meal-planner',
          screen: 'AIFillWeekScreen',
          action: 'start_fill_week',
          weekStart: weekStartKey,
        },
      })
    } finally {
      setIsSubmitting(false)
    }
  }, [
    buildInstructionText,
    customInstructions,
    includeSides,
    isBusy,
    reportWarning,
    selectedMealTypes,
    selectedPreferenceIds,
    showCustomInstructions,
    supabase,
    user,
    weekStartKey,
  ])

  return (
    <ScrollView
      className="flex-1 bg-[#F0F0F0]"
      keyboardShouldPersistTaps="handled"
      stickyHeaderIndices={[0]}
      contentInsetAdjustmentBehavior="automatic"
      bounces={false}
      alwaysBounceVertical={false}
      contentContainerStyle={{
        paddingBottom: 16 + insets.bottom,
      }}
    >
      <View className="border-b border-[#E6D6C7] bg-[#F0F0F0] pb-5 pt-4">
        <View className="flex-row items-center justify-between px-4">
          <Pressable onPress={() => router.back()} hitSlop={10}>
            <Text className="text-base text-[#B84B30]">Cancel</Text>
          </Pressable>
          <Text className="text-lg font-semibold text-[#3B2A26]">AI Fill Week</Text>
          <View className="w-16" />
        </View>
      </View>

      <View className="gap-4 px-4 pt-4">
        <View className="rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-3">
          <Text className="text-sm font-semibold text-[#3B2A26]">What should I plan?</Text>

          <View className="mt-3">
            {MEAL_TYPE_OPTIONS.map((option) => {
              const isSelected = selectedMealTypes.has(option.id)

              return (
                <Pressable
                  key={option.id}
                  onPress={() => toggleMealType(option.id)}
                  className={`mb-2 flex-row items-center rounded-xl border px-3 py-3 ${
                    isSelected ? 'border-[#B84B30] bg-white' : 'border-[#E6D6C7] bg-white'
                  }`}
                >
                  <View
                    className={`h-5 w-5 items-center justify-center rounded border ${
                      isSelected ? 'border-[#B84B30] bg-[#B84B30]' : 'border-[#E6D6C7] bg-[#F0F0F0]'
                    }`}
                  >
                    {isSelected && <Ionicons name="checkmark" size={14} color="white" />}
                  </View>
                  <Text className="ml-3 text-base text-[#3B2A26]">{option.label}</Text>
                </Pressable>
              )
            })}

            <Pressable
              onPress={() => setIncludeSides((prev) => !prev)}
              className={`flex-row items-center rounded-xl border px-3 py-3 ${
                includeSides ? 'border-[#B84B30] bg-white' : 'border-[#E6D6C7] bg-white'
              }`}
            >
              <View
                className={`h-5 w-5 items-center justify-center rounded border ${
                  includeSides ? 'border-[#B84B30] bg-[#B84B30]' : 'border-[#E6D6C7] bg-[#F0F0F0]'
                }`}
              >
                {includeSides && <Ionicons name="checkmark" size={14} color="white" />}
              </View>
              <Text className="ml-3 text-base text-[#3B2A26]">Include snacks</Text>
            </Pressable>
          </View>
        </View>

        <View className="rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-3">
          <Text className="text-sm font-semibold text-[#3B2A26]">Any preferences?</Text>

          <View className="mt-3 flex-row flex-wrap">
            {QUICK_PREFERENCES.map((preference) => {
              const isSelected = selectedPreferences.has(preference.id)

              return (
                <Pressable
                  key={preference.id}
                  onPress={() => togglePreference(preference.id)}
                  className={`mb-2 mr-2 rounded-full border px-3 py-1.5 ${
                    isSelected ? 'border-[#B84B30] bg-[#B84B30]' : 'border-[#E6D6C7] bg-white'
                  }`}
                >
                  <Text
                    className={`text-sm ${isSelected ? 'font-medium text-white' : 'text-[#3B2A26]'}`}
                  >
                    {preference.label}
                  </Text>
                </Pressable>
              )
            })}

            <Pressable
              onPress={toggleCustomInstructions}
              className={`mb-2 mr-2 rounded-full border px-3 py-1.5 ${
                showCustomInstructions
                  ? 'border-[#B84B30] bg-[#B84B30]'
                  : 'border-[#E6D6C7] bg-white'
              }`}
            >
              <Text
                className={`text-sm ${showCustomInstructions ? 'font-medium text-white' : 'text-[#9F8B86]'}`}
              >
                + Custom
              </Text>
            </Pressable>
          </View>

          {showCustomInstructions ? (
            <TextInput
              className="mt-1 min-h-[88px] rounded-xl border border-[#E6D6C7] bg-white px-4 py-3 text-base text-[#3B2A26]"
              placeholder="e.g., Make Friday dinner a quick meal because I don't have much time on those evenings"
              placeholderTextColor="#9F8B86"
              multiline
              textAlignVertical="top"
              value={customInstructions}
              onChangeText={setCustomInstructions}
            />
          ) : null}
        </View>

        {inlineErrorMessage ? (
          <View className="flex-row items-start rounded-xl border border-[#B84B30]/40 bg-[#FFF0EA] px-3 py-2">
            <Text className="flex-1 text-sm text-[#3B2A26]">{inlineErrorMessage}</Text>
            <Pressable onPress={() => setInlineErrorMessage(null)} hitSlop={10}>
              <Ionicons name="close" size={16} color="#9F8B86" />
            </Pressable>
          </View>
        ) : null}

        <Pressable
          onPress={handleGenerate}
          disabled={isBusy || !weekStartKey}
          onLayout={(event) => setGenerateButtonWidth(event.nativeEvent.layout.width)}
          className={`h-12 flex-row items-center justify-center overflow-hidden rounded-xl px-5 shadow-[0_10px_30px_rgba(59,42,38,0.08)] ${
            weekStartKey ? 'bg-[#B84B30] active:bg-[#A1402A]' : 'bg-[#D4C4BC]'
          }`}
        >
          <Ionicons name="sparkles" size={18} color="white" />
          <Text className="ml-2 text-base font-medium text-white">
            {isBusy ? 'Generating plan …' : 'Generate Plan'}
          </Text>
          {isBusy && generateButtonWidth ? (
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                width: Math.max(80, generateButtonWidth * 0.45),
                transform: [{ translateX: shimmerTranslate }],
              }}
            >
              <LinearGradient
                colors={['rgba(184,75,48,0)', 'rgba(255,255,255,0.7)', 'rgba(184,75,48,0)']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={{ flex: 1 }}
              />
            </Animated.View>
          ) : null}
        </Pressable>
      </View>
    </ScrollView>
  )
}
