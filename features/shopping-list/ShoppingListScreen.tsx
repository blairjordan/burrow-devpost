import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Image, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import { useRouter } from 'expo-router'

import { ProfileAvatarButton } from '@/components/profile/ProfileAvatarButton'
import { ScreenHeader } from '@/components/ui/ScreenHeader'
import { createErrorContext } from '@/lib/errorContext'
import { qkRecipeCrc, qkShoppingList } from '@/lib/queryKeys'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useSupabase } from '@/providers/SupabaseProvider'
import { formatDateKey, formatWeekRange, getWeekStart } from '../meal-planner/mealPlannerApi'
import {
  fetchRecipeCrcData,
  fetchShoppingList,
  IngredientItem,
  IngredientCategory,
  CategorizedIngredients,
} from './shoppingListApi'
import { formatIngredientWithEmoji } from './ingredientEmojis'
import {
  CachedShoppingList,
  generateIngredientKey,
  generateRecipeCrc,
  getCachedShoppingList,
  getPurchasedItems,
  saveCachedShoppingList,
  toggleItemPurchased,
  updateCachedListValidation,
} from './shoppingListStorage'
import { useShoppingListPreferences } from './useShoppingListPreferences'

type CacheState = 'loading' | 'none' | 'valid' | 'stale'

export const ShoppingListScreen = () => {
  const router = useRouter()
  const { supabase, user } = useSupabase()
  const { reportError, reportWarning } = useErrorReporter()
  const queryClient = useQueryClient()
  const [currentWeekStart, setCurrentWeekStart] = useState(() => getWeekStart(new Date()))
  const [purchasedItems, setPurchasedItems] = useState<Map<string, string>>(new Map())
  const [collapsedCategories, setCollapsedCategories] = useState<Set<IngredientCategory>>(new Set())
  const [validationJobId, setValidationJobId] = useState<string | null>(null)
  const [isValidating, setIsValidating] = useState(false)
  const [originalItems, setOriginalItems] = useState<IngredientItem[]>([])
  const { hidePurchased } = useShoppingListPreferences()
  const hideDelaysRef = useRef<Map<string, number>>(new Map())
  const hideTimeoutsRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())
  const fadeValuesRef = useRef<Map<string, Animated.Value>>(new Map())
  const fadeAnimationsRef = useRef<Map<string, Animated.CompositeAnimation>>(new Map())
  const refreshSpinValue = useRef(new Animated.Value(0))
  const refreshSpinAnimationRef = useRef<Animated.CompositeAnimation | null>(null)

  // Cache state management
  const [cachedList, setCachedList] = useState<CachedShoppingList | null>(null)
  const [cacheState, setCacheState] = useState<CacheState>('loading')
  const weekKey = formatDateKey(currentWeekStart)

  // CRC query - lightweight fetch to check if recipes have changed
  const crcQuery = useQuery({
    queryKey: qkRecipeCrc(user?.id, weekKey),
    queryFn: async () => {
      const data = await fetchRecipeCrcData(supabase, user!.id, currentWeekStart)
      return generateRecipeCrc(data)
    },
    enabled: !!user,
    staleTime: 0, // Always consider stale to detect meal plan changes
  })

  // Refetch CRC when screen comes into focus (for tab navigation)
  useFocusEffect(
    useCallback(() => {
      if (user) {
        crcQuery.refetch()
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user]),
  )

  // Shopping list query - only runs when manually triggered
  const shoppingListQuery = useQuery({
    queryKey: qkShoppingList(user?.id, weekKey),
    queryFn: async () => {
      const result = await fetchShoppingList(supabase, user!.id, currentWeekStart)
      if (result.jobId) {
        setValidationJobId(result.jobId)
        setIsValidating(true)
        // Store original items for later merging with validated results
        setOriginalItems(result.items)
      }
      return result.items
    },
    enabled: false, // Never auto-fetch - only manual trigger
  })

  // Use cached list if available, otherwise fall back to query data
  const ingredients = useMemo(() => {
    if (cachedList?.items) return cachedList.items
    return shoppingListQuery.data || []
  }, [cachedList, shoppingListQuery.data])

  const isLoading = shoppingListQuery.isFetching
  const isCacheLoading = cacheState === 'loading'
  const isRefreshLoading = isLoading || isValidating
  const isRefreshEnabled = cacheState === 'stale' && !isRefreshLoading

  useEffect(() => {
    if (!isRefreshLoading) {
      refreshSpinAnimationRef.current?.stop()
      refreshSpinAnimationRef.current = null
      refreshSpinValue.current.stopAnimation()
      refreshSpinValue.current.setValue(0)
      return
    }

    const spinAnimation = Animated.loop(
      Animated.timing(refreshSpinValue.current, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
    )
    refreshSpinAnimationRef.current = spinAnimation
    spinAnimation.start()

    return () => {
      spinAnimation.stop()
      refreshSpinAnimationRef.current = null
    }
  }, [isRefreshLoading])

  const refreshIconStyle = {
    transform: [
      {
        rotate: refreshSpinValue.current.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', '360deg'],
        }),
      },
    ],
  }
  const refreshIconColor = isRefreshEnabled ? '#B84B30' : '#9F8B86'

  // Load purchased items on mount and when week changes
  useEffect(() => {
    const loadPurchasedItems = async () => {
      try {
        const items = await getPurchasedItems()
        setPurchasedItems(items)
      } catch (error) {
        reportWarning({
          code: 'shopping_list_storage_failed',
          cause: error,
          context: createErrorContext({
            feature: 'shopping-list',
            screen: 'ShoppingListScreen',
            action: 'load_purchased_items',
            extras: { weekStart: currentWeekStart.toISOString() },
          }),
        })
        setPurchasedItems(new Map())
      }
    }
    loadPurchasedItems()
  }, [currentWeekStart, reportWarning])

  // Reset state when week changes
  useEffect(() => {
    setIsValidating(false)
    setValidationJobId(null)
    setOriginalItems([])
    setCacheState('loading')
    setCachedList(null)
  }, [currentWeekStart])

  const loadCacheState = useCallback(async () => {
    try {
      const cached = await getCachedShoppingList(weekKey)
      setCachedList(cached)

      if (!cached) {
        setCacheState('none')
        return
      }

      if (crcQuery.data) {
        if (cached.recipeCrc === crcQuery.data) {
          setCacheState('valid')
          if (cached.validationJobId && !cached.validationComplete) {
            setValidationJobId(cached.validationJobId)
            setIsValidating(true)
            setOriginalItems(cached.items)
          }
        } else {
          setCacheState('stale')
        }
      } else if (crcQuery.isError) {
        setCacheState('valid')
      }
    } catch {
      setCacheState('none')
      setCachedList(null)
    }
  }, [crcQuery.data, crcQuery.isError, weekKey])

  useEffect(() => {
    if (crcQuery.data !== undefined || crcQuery.isError) {
      loadCacheState()
    }
  }, [crcQuery.data, crcQuery.isError, loadCacheState])

  useEffect(() => {
    if (hidePurchased) return
    hideTimeoutsRef.current.forEach((timeout) => clearTimeout(timeout))
    hideTimeoutsRef.current.clear()
    hideDelaysRef.current.clear()
    fadeAnimationsRef.current.forEach((animation) => animation.stop())
    fadeAnimationsRef.current.clear()
    fadeValuesRef.current.forEach((value) => value.setValue(1))
  }, [hidePurchased])

  useEffect(() => {
    return () => {
      hideTimeoutsRef.current.forEach((timeout) => clearTimeout(timeout))
      hideTimeoutsRef.current.clear()
      hideDelaysRef.current.clear()
      fadeAnimationsRef.current.forEach((animation) => animation.stop())
      fadeAnimationsRef.current.clear()
      fadeValuesRef.current.clear()
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      if (crcQuery.data !== undefined || crcQuery.isError) {
        loadCacheState()
      }
    }, [crcQuery.data, crcQuery.isError, loadCacheState]),
  )

  // Function to manually build/refresh the shopping list
  const buildShoppingList = useCallback(async () => {
    setCacheState('loading')

    const result = await shoppingListQuery.refetch()

    if (result.data && crcQuery.data) {
      // Save to cache
      const newCache: CachedShoppingList = {
        weekKey,
        items: result.data,
        recipeCrc: crcQuery.data,
        cachedAt: new Date().toISOString(),
        validationJobId,
        validationComplete: false,
      }
      await saveCachedShoppingList(newCache)
      setCachedList(newCache)
      setCacheState('valid')
    }
  }, [shoppingListQuery, crcQuery.data, weekKey, validationJobId])

  // Subscribe to validation job updates
  useEffect(() => {
    if (!validationJobId) return

    const channel = supabase
      .channel(`validation-job-${validationJobId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'shopping_list_validation_jobs',
          filter: `id=eq.${validationJobId}`,
        },
        (payload) => {
          const job = payload.new as any

          if (job.status === 'complete' && job.result?.items) {
            // Merge validated items with original data to preserve metadata
            const validatedItems: IngredientItem[] = job.result.items.map(
              (validatedItem: any, index: number) => {
                // Extract source indices from IDs like "item-0", "item-1"
                const sourceIndices = (validatedItem.sourceIds || [])
                  .map((id: string) => {
                    const match = id.match(/^item-(\d+)$/)
                    return match ? parseInt(match[1], 10) : -1
                  })
                  .filter((idx: number) => idx >= 0 && idx < originalItems.length)

                // Merge original ingredients and conversion details from source items
                const mergedOriginalIngredients: string[] = []
                const mergedConversionDetails: any[] = []
                let totalRecipeCount = 0

                sourceIndices.forEach((idx: number) => {
                  const sourceItem = originalItems[idx]
                  if (sourceItem) {
                    mergedOriginalIngredients.push(...sourceItem.originalIngredients)
                    if (sourceItem.conversionDetails) {
                      mergedConversionDetails.push(...sourceItem.conversionDetails)
                    }
                    totalRecipeCount += sourceItem.recipeCount
                  }
                })

                return {
                  name: validatedItem.name,
                  totalAmount: validatedItem.totalAmount,
                  category: validatedItem.category as IngredientCategory,
                  recipeCount: totalRecipeCount || 1,
                  originalIngredients: mergedOriginalIngredients,
                  conversionDetails: mergedConversionDetails,
                }
              },
            )

            queryClient.setQueryData(qkShoppingList(user?.id, weekKey), validatedItems)
            setIsValidating(false)

            // Update cache with validated items
            updateCachedListValidation(weekKey, validatedItems, true).catch(() => {
              // Silently fail cache update
            })
            setCachedList((prev) =>
              prev ? { ...prev, items: validatedItems, validationComplete: true } : null,
            )
          } else if (job.status === 'failed') {
            // Validation failed, keep original list
            setIsValidating(false)
            const statusMessage = typeof job.status_message === 'string' ? job.status_message : null
            reportWarning({
              code: 'shopping_list_load_failed',
              context: createErrorContext({
                feature: 'shopping-list',
                screen: 'ShoppingListScreen',
                action: 'validation_job',
                extras: { jobId: validationJobId, message: statusMessage },
              }),
            })
          }
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [validationJobId, supabase, queryClient, user?.id, weekKey, reportWarning, originalItems])

  // Group ingredients by category
  const categorizedIngredients = useMemo(() => {
    const grouped = new Map<IngredientCategory, IngredientItem[]>()
    ingredients.forEach((item) => {
      const items = grouped.get(item.category) || []
      items.push(item)
      grouped.set(item.category, items)
    })

    const categoryOrder: IngredientCategory[] = [
      'Produce',
      'Meat & Seafood',
      'Dairy & Refrigerated',
      'Bakery',
      'Pantry Staples',
      'Frozen Foods',
      'Snacks',
      'Beverages',
      'Other',
    ]

    const result: CategorizedIngredients[] = []
    categoryOrder.forEach((category) => {
      const items = grouped.get(category)
      if (items && items.length > 0) {
        result.push({ category, items })
      }
    })
    return result
  }, [ingredients])

  useEffect(() => {
    if (!shoppingListQuery.error) return
    reportError({
      code: 'shopping_list_load_failed',
      cause: shoppingListQuery.error,
      context: createErrorContext({
        feature: 'shopping-list',
        screen: 'ShoppingListScreen',
        action: 'load_week',
        extras: { weekStart: currentWeekStart.toISOString() },
      }),
    })
  }, [shoppingListQuery.error, reportError, currentWeekStart])

  const navigateWeek = useCallback((direction: 'prev' | 'next') => {
    setCurrentWeekStart((prev) => {
      const d = new Date(prev)
      d.setDate(d.getDate() + (direction === 'next' ? 7 : -7))
      return d
    })
  }, [])

  const handleTogglePurchased = useCallback(
    async (ingredient: IngredientItem) => {
      const key = generateIngredientKey(ingredient.name, ingredient.totalAmount, currentWeekStart)
      const isPurchased = purchasedItems.has(key)

      // Optimistic update
      const newPurchasedItems = new Map(purchasedItems)
      if (isPurchased) {
        newPurchasedItems.delete(key)
      } else {
        newPurchasedItems.set(key, new Date().toISOString())
      }
      setPurchasedItems(newPurchasedItems)
      const fadeValue = fadeValuesRef.current.get(key) ?? new Animated.Value(1)
      fadeValuesRef.current.set(key, fadeValue)
      const existingAnimation = fadeAnimationsRef.current.get(key)
      if (existingAnimation) {
        existingAnimation.stop()
        fadeAnimationsRef.current.delete(key)
      }
      if (!isPurchased) {
        const hideUntil = Date.now() + 600
        hideDelaysRef.current.set(key, hideUntil)
        fadeValue.setValue(1)
        if (hidePurchased) {
          const animation = Animated.sequence([
            Animated.delay(250),
            Animated.timing(fadeValue, { toValue: 0, duration: 250, useNativeDriver: true }),
          ])
          fadeAnimationsRef.current.set(key, animation)
          animation.start(() => {
            fadeAnimationsRef.current.delete(key)
          })
        }
        const timeout = setTimeout(() => {
          hideDelaysRef.current.delete(key)
          hideTimeoutsRef.current.delete(key)
          setPurchasedItems((prev) => new Map(prev))
        }, 600)
        hideTimeoutsRef.current.set(key, timeout)
      } else {
        const timeout = hideTimeoutsRef.current.get(key)
        if (timeout) clearTimeout(timeout)
        hideTimeoutsRef.current.delete(key)
        hideDelaysRef.current.delete(key)
        fadeValue.setValue(1)
      }

      // Haptic feedback
      Haptics.impactAsync(
        isPurchased ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium,
      ).catch(() => {})

      // Update storage
      try {
        await toggleItemPurchased(key)
      } catch (error) {
        // Revert on error
        setPurchasedItems(purchasedItems)
        reportWarning({
          code: 'shopping_list_storage_failed',
          cause: error,
          context: createErrorContext({
            feature: 'shopping-list',
            screen: 'ShoppingListScreen',
            action: 'toggle_purchased',
            extras: { ingredient: ingredient.name },
          }),
        })
      }
    },
    [purchasedItems, currentWeekStart, hidePurchased, reportWarning],
  )

  const toggleCategory = useCallback((category: IngredientCategory) => {
    setCollapsedCategories((prev) => {
      const next = new Set(prev)
      if (next.has(category)) {
        next.delete(category)
      } else {
        next.add(category)
      }
      return next
    })
  }, [])

  // Count purchased items for the current week only
  const currentWeekPurchasedCount = useMemo(() => {
    let count = 0
    ingredients.forEach((ingredient) => {
      const key = generateIngredientKey(ingredient.name, ingredient.totalAmount, currentWeekStart)
      if (purchasedItems.has(key)) {
        count++
      }
    })
    return count
  }, [ingredients, purchasedItems, currentWeekStart])

  return (
    <SafeAreaView className="flex-1 bg-[#F0F0F0]" edges={['top']}>
      <View className="px-5 pb-4 pt-6">
        <ScreenHeader
          title="Shopping List"
          rightSlot={
            <>
              <Pressable
                onPress={() =>
                  router.push({ pathname: '/shopping-list/options', params: { weekKey } })
                }
                hitSlop={12}
              >
                <Ionicons name="ellipsis-horizontal" size={22} color="#3B2A26" />
              </Pressable>
              <ProfileAvatarButton />
            </>
          }
        />

        <View className="mt-6 flex-row items-center gap-3">
          <View className="flex-1 flex-row items-center justify-between rounded-xl border border-[#B84B30]/20 bg-[#FFFAEB]/50 px-4 py-2">
            <Pressable onPress={() => navigateWeek('prev')} hitSlop={12}>
              <Ionicons name="chevron-back" size={20} color="#B84B30" />
            </Pressable>
            <Text className="text-base font-medium text-[#3B2A26]">
              {formatWeekRange(currentWeekStart)}
            </Text>
            <Pressable onPress={() => navigateWeek('next')} hitSlop={12}>
              <Ionicons name="chevron-forward" size={20} color="#B84B30" />
            </Pressable>
          </View>
          <Pressable
            onPress={async () => {
              await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
              await buildShoppingList()
            }}
            disabled={!isRefreshEnabled}
            className={`h-14 w-14 items-center justify-center ${
              isRefreshEnabled ? 'active:opacity-80' : 'opacity-65'
            }`}
            accessibilityRole="button"
            accessibilityLabel="Refresh shopping list"
            accessibilityState={{ disabled: !isRefreshEnabled, busy: isRefreshLoading }}
          >
            <Animated.View style={refreshIconStyle}>
              <Ionicons name="refresh" size={22} color={refreshIconColor} />
            </Animated.View>
          </Pressable>
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
        <View className="px-5">
          {!isLoading && !isCacheLoading && cacheState === 'none' && (
            <View className="mt-4 items-center rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] p-8">
              <Image
                source={require('../../assets/images/badger-shopping.png')}
                className="h-72 w-72"
                resizeMode="contain"
                accessibilityLabel="Shopping list illustration"
              />
              <Text className="mt-4 text-center text-lg font-medium text-[#3B2A26]">
                Ready to build your shopping list
              </Text>
              <Text className="mt-2 text-center text-base text-[#9F8B86]">
                {`We'll compile ingredients from your meal plan`}
              </Text>
              <Pressable
                onPress={async () => {
                  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
                  await buildShoppingList()
                }}
                className="mt-4 rounded-xl bg-[#B84B30] px-6 py-3"
              >
                <Text className="text-base font-semibold text-white">Build Shopping List</Text>
              </Pressable>
            </View>
          )}

          {!isLoading &&
            !isCacheLoading &&
            (cacheState === 'valid' || cacheState === 'stale') &&
            ingredients.length === 0 && (
              <View className="mt-4 items-center rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] p-8">
                <Image
                  source={require('../../assets/images/badger-shopping.png')}
                  className="h-72 w-72"
                  resizeMode="contain"
                  accessibilityLabel="Shopping list illustration"
                />
                <Text className="mt-4 text-center text-lg font-medium text-[#3B2A26]">
                  No meals planned this week
                </Text>
                <Text className="mt-2 text-center text-base text-[#9F8B86]">
                  Add meals to your planner to generate a shopping list
                </Text>
              </View>
            )}

          {!isLoading && !isCacheLoading && categorizedIngredients.length > 0 && (
            <>
              {categorizedIngredients.map((categoryGroup, groupIndex) => {
                const isCollapsed = collapsedCategories.has(categoryGroup.category)
                const visibleItems = categoryGroup.items.filter((ingredient) => {
                  if (!hidePurchased) return true
                  const key = generateIngredientKey(
                    ingredient.name,
                    ingredient.totalAmount,
                    currentWeekStart,
                  )
                  if (!purchasedItems.has(key)) return true
                  const hideUntil = hideDelaysRef.current.get(key) ?? 0
                  return hideUntil > Date.now()
                })

                if (visibleItems.length === 0) return null

                return (
                  <View key={categoryGroup.category} className={groupIndex > 0 ? 'mt-8' : 'mt-4'}>
                    <Pressable
                      onPress={() => toggleCategory(categoryGroup.category)}
                      className="flex-row items-center justify-between"
                      hitSlop={8}
                    >
                      <Text className="text-lg font-semibold text-[#3B2A26]">
                        {categoryGroup.category}
                      </Text>
                      <Ionicons
                        name={isCollapsed ? 'chevron-forward' : 'chevron-down'}
                        size={20}
                        color="#3B2A26"
                      />
                    </Pressable>

                    {!isCollapsed && (
                      <View className="mt-3">
                        {visibleItems.map((ingredient) => {
                          const ingredientKey = generateIngredientKey(
                            ingredient.name,
                            ingredient.totalAmount,
                            currentWeekStart,
                          )
                          const isPurchased = purchasedItems.has(ingredientKey)

                          return (
                            <Animated.View
                              key={ingredientKey}
                              style={{
                                opacity:
                                  fadeValuesRef.current.get(ingredientKey) ??
                                  (() => {
                                    const value = new Animated.Value(1)
                                    fadeValuesRef.current.set(ingredientKey, value)
                                    return value
                                  })(),
                              }}
                            >
                              <Pressable
                                onPress={() => handleTogglePurchased(ingredient)}
                                className="mb-3 overflow-hidden rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] active:opacity-80"
                                hitSlop={6}
                              >
                                <View className="flex-row items-center px-4 py-3">
                                  <View
                                    className={`mr-3 h-6 w-6 items-center justify-center rounded-lg border-2 ${
                                      isPurchased
                                        ? 'border-[#B84B30] bg-[#B84B30]'
                                        : 'border-[#E6D6C7] bg-white'
                                    }`}
                                  >
                                    {isPurchased && (
                                      <Ionicons name="checkmark" size={16} color="#FFFAEB" />
                                    )}
                                  </View>

                                  <View className="flex-1 flex-row items-center">
                                    <Text
                                      className={`flex-1 text-base ${
                                        isPurchased
                                          ? 'text-[#9F8B86] line-through'
                                          : 'text-[#3B2A26]'
                                      }`}
                                    >
                                      {formatIngredientWithEmoji(ingredient.name)}
                                    </Text>

                                    <View className="flex-row items-center">
                                      <Text
                                        className={`text-base font-semibold ${
                                          isPurchased ? 'text-[#9F8B86]' : 'text-[#3B2A26]'
                                        }`}
                                      >
                                        {ingredient.totalAmount}
                                      </Text>
                                    </View>
                                  </View>
                                </View>
                              </Pressable>
                            </Animated.View>
                          )
                        })}
                      </View>
                    )}
                  </View>
                )
              })}

              <Text className="mt-4 text-center text-sm text-[#9F8B86]">
                {currentWeekPurchasedCount > 0 && (
                  <>
                    {currentWeekPurchasedCount}/{ingredients.length}{' '}
                    {ingredients.length === 1 ? 'item' : 'items'} from this {`week's meal plan`}{' '}
                    purchased
                  </>
                )}
                {currentWeekPurchasedCount === 0 && (
                  <>
                    {ingredients.length} {ingredients.length === 1 ? 'item' : 'items'} from this
                    {`week's meal plan`}
                  </>
                )}
              </Text>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
