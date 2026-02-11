import { useMemo, useState } from 'react'
import { Platform, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

import { BackButton } from '@/components/ui/BackButton'
import { Card } from '@/components/ui/Card'
import { createErrorContext } from '@/lib/errorContext'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useBilling } from '@/providers/BillingProvider'

export const BillingScreen = () => {
  const { reportError } = useErrorReporter()
  const {
    isConfigured,
    isPro,
    monthlyPackage,
    yearlyPackage,
    purchasePackage,
    presentPaywall,
    presentCustomerCenter,
    restorePurchases,
  } = useBilling()
  const [isWorking, setIsWorking] = useState(false)

  const canPurchase = Platform.OS === 'ios' && isConfigured

  const header = useMemo(() => {
    if (Platform.OS !== 'ios') return 'Billing (iOS only)'
    return 'Billing'
  }, [])

  const handlePurchase = async (packageToBuy: typeof monthlyPackage) => {
    if (!canPurchase || !packageToBuy) return
    try {
      setIsWorking(true)
      await purchasePackage(packageToBuy)
    } catch (error) {
      reportError({
        code: 'billing_purchase_failed',
        cause: error,
        context: createErrorContext({
          feature: 'billing',
          screen: 'BillingScreen',
          action: 'purchase',
        }),
      })
    } finally {
      setIsWorking(false)
    }
  }

  const handleRestore = async () => {
    if (!canPurchase) return
    try {
      setIsWorking(true)
      await restorePurchases()
    } catch (error) {
      reportError({
        code: 'billing_restore_failed',
        cause: error,
        context: createErrorContext({
          feature: 'billing',
          screen: 'BillingScreen',
          action: 'restore',
        }),
      })
    } finally {
      setIsWorking(false)
    }
  }

  const handlePaywall = async () => {
    if (!canPurchase) return
    try {
      setIsWorking(true)
      await presentPaywall()
    } catch (error) {
      reportError({
        code: 'billing_purchase_failed',
        cause: error,
        context: createErrorContext({
          feature: 'billing',
          screen: 'BillingScreen',
          action: 'paywall',
        }),
      })
    } finally {
      setIsWorking(false)
    }
  }

  const handleCustomerCenter = async () => {
    if (!canPurchase) return
    try {
      setIsWorking(true)
      await presentCustomerCenter()
    } catch (error) {
      reportError({
        code: 'billing_restore_failed',
        cause: error,
        context: createErrorContext({
          feature: 'billing',
          screen: 'BillingScreen',
          action: 'customer_center',
        }),
      })
    } finally {
      setIsWorking(false)
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F0F0F0]">
      <View className="px-5 pb-3 pt-4">
        <View className="flex-row items-center justify-between">
          <BackButton fallbackRoute="/settings" />
          <Text className="text-2xl text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
            {header}
          </Text>
          <View className="w-6" />
        </View>
      </View>

      <View className="px-5">
        <Card className="bg-[#FFFAEB]">
          <View className="gap-3">
            <View className="flex-row items-start gap-3">
              <View className="h-12 w-12 items-center justify-center rounded-full bg-[#F2E4DE]">
                <Ionicons name="sparkles" size={22} color="#B84B30" />
              </View>
              <View className="flex-1">
                <Text className="text-base font-semibold text-[#3B2A26]">Burrow Pro</Text>
                <Text className="mt-1 text-xs text-[#9F8B86]">
                  Higher monthly quotas for imports and AI tools.
                </Text>
              </View>
              {isPro ? (
                <View className="rounded-full bg-[#F2E4DE] px-3 py-1">
                  <Text className="text-xs font-semibold text-[#B84B30]">Active</Text>
                </View>
              ) : null}
            </View>

            <View className="gap-2 rounded-2xl bg-white/40 px-4 py-3">
              <Text className="text-sm font-semibold text-[#3B2A26]">Includes</Text>
              <Text className="text-xs text-[#9F8B86]">- Import up to ~100 recipes/month</Text>
              <Text className="text-xs text-[#9F8B86]">- Import 200 images/month</Text>
            </View>

            {Platform.OS !== 'ios' ? (
              <Text className="text-xs text-[#9F8B86]">
                Billing is currently available on iOS only.
              </Text>
            ) : !isConfigured ? (
              <Text className="text-xs text-[#9F8B86]">
                Missing `extra.billing.iosRevenueCatApiKey` configuration.
              </Text>
            ) : (
              <View className="gap-3">
                {!monthlyPackage && !yearlyPackage ? (
                  <Text className="text-xs text-[#9F8B86]">
                    No packages are configured for this offering yet.
                  </Text>
                ) : null}
                {monthlyPackage ? (
                  <Pressable
                    disabled={isWorking}
                    onPress={() => handlePurchase(monthlyPackage)}
                    className="w-full items-center rounded-full bg-[#B84B30] px-5 py-4 disabled:opacity-60"
                  >
                    <Text className="text-sm font-semibold text-white">
                      {monthlyPackage.product.title} · {monthlyPackage.product.priceString}
                    </Text>
                  </Pressable>
                ) : null}
                {yearlyPackage ? (
                  <Pressable
                    disabled={isWorking}
                    onPress={() => handlePurchase(yearlyPackage)}
                    className="w-full items-center rounded-full bg-[#3B2A26] px-5 py-4 disabled:opacity-60"
                  >
                    <Text className="text-sm font-semibold text-white">
                      {yearlyPackage.product.title} · {yearlyPackage.product.priceString}
                    </Text>
                  </Pressable>
                ) : null}
                <Pressable
                  disabled={isWorking}
                  onPress={handlePaywall}
                  className="w-full items-center rounded-full bg-[#F2E4DE] px-5 py-4 disabled:opacity-60"
                >
                  <Text className="text-sm font-semibold text-[#B84B30]">View all plans</Text>
                </Pressable>
                <Pressable
                  disabled={isWorking}
                  onPress={handleRestore}
                  className="w-full items-center rounded-full bg-[#F2E4DE] px-5 py-4 disabled:opacity-60"
                >
                  <Text className="text-sm font-semibold text-[#B84B30]">Restore purchases</Text>
                </Pressable>
                <Pressable
                  disabled={isWorking}
                  onPress={handleCustomerCenter}
                  className="w-full items-center rounded-full bg-[#F2E4DE] px-5 py-4 disabled:opacity-60"
                >
                  <Text className="text-sm font-semibold text-[#B84B30]">Manage subscription</Text>
                </Pressable>
              </View>
            )}
          </View>
        </Card>
      </View>
    </SafeAreaView>
  )
}
