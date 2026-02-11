import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import * as Haptics from 'expo-haptics'
import * as Clipboard from 'expo-clipboard'
import { Ionicons } from '@expo/vector-icons'

import { createErrorContext } from '@/lib/errorContext'
import { qkShoppingList } from '@/lib/queryKeys'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useSupabase } from '@/providers/SupabaseProvider'
import { fetchShoppingList } from './shoppingListApi'
import { clearCachedShoppingList, getCachedShoppingList } from './shoppingListStorage'
import { useShoppingListPreferences } from './useShoppingListPreferences'
import { useQueryClient } from '@tanstack/react-query'

const parseWeekKey = (value?: string) => {
  if (!value) return null
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return null
  return new Date(year, month - 1, day)
}

export const ShoppingListOptionsScreen = () => {
  const { weekKey } = useLocalSearchParams<{ weekKey?: string }>()
  const router = useRouter()
  const { bottom } = useSafeAreaInsets()
  const { supabase, user } = useSupabase()
  const { reportWarning } = useErrorReporter()
  const queryClient = useQueryClient()
  const { hidePurchased, setHidePurchased } = useShoppingListPreferences()
  const [showCopied, setShowCopied] = useState(false)
  const copiedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const weekStart = useMemo(() => parseWeekKey(weekKey), [weekKey])
  const isReady = Boolean(user?.id && weekKey && weekStart)

  useEffect(() => {
    return () => {
      if (copiedTimeoutRef.current) {
        clearTimeout(copiedTimeoutRef.current)
      }
    }
  }, [])

  const handleClearList = useCallback(async () => {
    if (!user?.id || !weekKey) return
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
    try {
      await clearCachedShoppingList(weekKey)
      queryClient.removeQueries({ queryKey: qkShoppingList(user.id, weekKey) })
      router.back()
    } catch (error) {
      reportWarning({
        code: 'shopping_list_storage_failed',
        cause: error,
        context: createErrorContext({
          feature: 'shopping-list',
          screen: 'ShoppingListOptionsScreen',
          action: 'clear_list',
          extras: { weekKey },
        }),
      })
    }
  }, [queryClient, reportWarning, router, user?.id, weekKey])

  const handleCopyList = useCallback(async () => {
    if (!user?.id || !weekStart || !weekKey) return
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})

    try {
      const cached = await getCachedShoppingList(weekKey)
      let items = cached?.items ?? queryClient.getQueryData(qkShoppingList(user.id, weekKey))
      if (!items) {
        const result = await fetchShoppingList(supabase, user.id, weekStart)
        items = result.items
      }

      if (!items || items.length === 0) return

      const formatted = items.map((item) => `${item.name} — ${item.totalAmount}`).join('\n')
      await Clipboard.setStringAsync(formatted)
      setShowCopied(true)
      if (copiedTimeoutRef.current) {
        clearTimeout(copiedTimeoutRef.current)
      }
      copiedTimeoutRef.current = setTimeout(() => setShowCopied(false), 2500)
    } catch (error) {
      reportWarning({
        code: 'shopping_list_copy_failed',
        cause: error,
        context: createErrorContext({
          feature: 'shopping-list',
          screen: 'ShoppingListOptionsScreen',
          action: 'copy_list',
          extras: { weekKey },
        }),
      })
    }
  }, [queryClient, reportWarning, supabase, user?.id, weekKey, weekStart])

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
            onPress={handleCopyList}
            className={`border-b border-[#E6D6C7] bg-white px-4 py-3 ${
              !isReady ? 'opacity-50' : 'active:opacity-70'
            }`}
            disabled={!isReady}
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center">
                <Ionicons name="copy-outline" size={18} color="#3B2A26" />
                <Text className="ml-2 text-base font-semibold text-[#3B2A26]">
                  Copy shopping list
                </Text>
              </View>
              {showCopied ? (
                <Text className="text-sm font-semibold text-[#9F8B86]">Copied</Text>
              ) : null}
            </View>
          </Pressable>

          <Pressable
            onPress={() => setHidePurchased(!hidePurchased)}
            className="flex-row items-center justify-between border-b border-[#E6D6C7] bg-white px-4 py-3 active:opacity-70"
          >
            <View className="flex-row items-center">
              <Ionicons name="eye-off-outline" size={18} color="#3B2A26" />
              <Text className="ml-2 text-base font-semibold text-[#3B2A26]">Hide purchased</Text>
            </View>
            <View
              className={`h-5 w-5 items-center justify-center rounded border-2 ${
                hidePurchased ? 'border-[#B84B30] bg-[#B84B30]' : 'border-[#E6D6C7] bg-white'
              }`}
            >
              {hidePurchased && <Text className="text-xs font-semibold text-white">✓</Text>}
            </View>
          </Pressable>

          <Pressable
            onPress={handleClearList}
            className={`bg-white px-4 py-3 ${!isReady ? 'opacity-50' : 'active:opacity-70'}`}
            disabled={!isReady}
          >
            <View className="flex-row items-center">
              <Ionicons name="trash-outline" size={18} color="#B84B30" />
              <Text className="ml-2 text-base font-semibold text-[#B84B30]">Clear list</Text>
            </View>
          </Pressable>
        </View>
      </View>

      <View style={{ height: Math.max(16, bottom) }} />
    </View>
  )
}
