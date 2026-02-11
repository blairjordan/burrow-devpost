import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import Constants from 'expo-constants'
import { useRouter } from 'expo-router'
import { Alert, Platform, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { BackButton } from '@/components/ui/BackButton'
import { Card } from '@/components/ui/Card'
import { createErrorContext } from '@/lib/errorContext'
import { useBilling } from '@/providers/BillingProvider'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useSupabase } from '@/providers/SupabaseProvider'
import { useMyProfile } from './hooks/useMyProfile'
import { useUsageSummary } from './hooks/useUsageSummary'

const Row = ({
  title,
  subtitle,
  left,
  onPress,
  titleAccessory,
}: {
  title: string
  subtitle?: string
  left: React.ReactNode
  onPress: () => void
  titleAccessory?: React.ReactNode
}) => {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center justify-between rounded-2xl px-2 py-3 active:bg-[#EDE3D6]"
    >
      <View className="flex-row items-center gap-3">
        {left}
        <View>
          <View className="flex-row flex-wrap items-center gap-2">
            <Text className="text-base font-medium text-[#3B2A26]">{title}</Text>
            {titleAccessory}
          </View>
          {subtitle ? <Text className="text-sm text-[#9F8B86]">{subtitle}</Text> : null}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color="#9F8B86" />
    </Pressable>
  )
}

export const SettingsScreen = () => {
  const router = useRouter()
  const { signOut } = useSupabase()
  const { user } = useMyProfile()
  const { presentPaywall, presentCustomerCenter, isConfigured, isPro } = useBilling()
  const { reportError } = useErrorReporter()
  const { usageQuery, usage } = useUsageSummary()
  const actionsUsage = usage.find((entry) => entry.metric === 'actions') ?? null
  const hasProAccess = isPro || actionsUsage?.plan === 'pro'
  const isFreePlan = actionsUsage ? actionsUsage.plan === 'free' : !hasProAccess
  const freeActionLimitFallback = 5
  const totalActions = Math.max(actionsUsage?.limit_count ?? freeActionLimitFallback, 0)
  const usedActions = Math.min(Math.max(actionsUsage?.used_count ?? 0, 0), totalActions)
  const remainingActions = Math.max(totalActions - usedActions, 0)
  const isDepleted = totalActions > 0 && remainingActions === 0
  const canPresentPaywall = Platform.OS === 'ios' && isConfigured
  const appVersion = Constants.expoConfig?.version ?? '0.0.0'
  const iosBuild = Constants.expoConfig?.ios?.buildNumber ?? null
  const androidBuild = Constants.expoConfig?.android?.versionCode ?? null
  const buildLabel = iosBuild ?? (androidBuild ? String(androidBuild) : null)
  const versionLabel = buildLabel
    ? `Version ${appVersion} (${buildLabel})`
    : `Version ${appVersion}`

  const handleBilling = async () => {
    if (!canPresentPaywall) return
    try {
      if (hasProAccess) {
        await presentCustomerCenter()
      } else {
        await presentPaywall()
      }
      await usageQuery.refetch()
      await new Promise((resolve) => setTimeout(resolve, 1500))
      await usageQuery.refetch()
    } catch (error) {
      reportError({
        code: 'billing_purchase_failed',
        cause: error,
        context: createErrorContext({
          feature: 'billing',
          screen: 'SettingsScreen',
          action: 'paywall',
        }),
      })
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F0F0F0]">
      <View className="px-5 pb-3 pt-4">
        <View className="flex-row items-center justify-between">
          <BackButton fallbackRoute="/recipes" />
          <Text className="text-2xl text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
            Settings
          </Text>
          <View className="w-6" />
        </View>
      </View>

      <View className="flex-1 px-5 pt-4">
        <Card className="mb-4 bg-[#FFFAEB]">
          <View className="gap-1">
            <Row
              title={hasProAccess ? 'Burrow Pro' : 'Upgrade to Pro'}
              subtitle={hasProAccess ? 'View billing details' : 'Unlock Burrow Pro'}
              titleAccessory={
                hasProAccess ? (
                  <View className="rounded-full bg-[#F2E4DE] px-2 py-0.5">
                    <Text className="text-xs font-semibold text-[#B84B30]">Active</Text>
                  </View>
                ) : null
              }
              onPress={handleBilling}
              left={
                <View className="h-12 w-12 items-center justify-center rounded-full bg-[#F2E4DE]">
                  {hasProAccess ? (
                    <MaterialCommunityIcons name="crown" size={22} color="#B84B30" />
                  ) : (
                    <Ionicons name="card" size={22} color="#B84B30" />
                  )}
                </View>
              }
            />
          </View>
        </Card>

        {isFreePlan ? (
          <Card className="mb-4 bg-[#FFFAEB]">
            <View className="gap-3">
              <View className="flex-row items-center justify-between">
                <Text className="text-lg text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
                  Usage
                </Text>
                <View className="rounded-full bg-[#F2E4DE] px-3 py-1">
                  <Text className="text-sm font-semibold text-[#B84B30]">Free</Text>
                </View>
              </View>

              {usageQuery.isLoading ? (
                <Text className="text-sm text-[#9F8B86]">Loading actions...</Text>
              ) : usageQuery.isError ? (
                <Text className="text-sm text-[#9F8B86]">Could not load actions right now.</Text>
              ) : (
                <View className="gap-2">
                  <Text className="text-base font-semibold text-[#3B2A26]">
                    {remainingActions} / {totalActions} actions left
                  </Text>
                  <View className="flex-row flex-wrap gap-1">
                    {Array.from({ length: totalActions }).map((_, index) => (
                      <Ionicons
                        key={`usage-bolt-${index}`}
                        name="flash"
                        size={30}
                        color={index >= totalActions - usedActions ? '#E6D6C7' : '#B84B30'}
                      />
                    ))}
                  </View>
                  {isDepleted ? (
                    <Text className="text-sm font-semibold text-[#B84B30]">
                      {"You're out of actions. Upgrade to Pro to keep going."}
                    </Text>
                  ) : null}
                </View>
              )}
            </View>
          </Card>
        ) : null}

        <Card className="bg-[#FFFAEB]">
          <View className="gap-1">
            <Row
              title="Update password"
              subtitle="Change your account password"
              onPress={() => router.push('/settings/update-password')}
              left={
                <View className="h-12 w-12 items-center justify-center rounded-full bg-[#F2E4DE]">
                  <Ionicons name="lock-closed" size={22} color="#B84B30" />
                </View>
              }
            />
          </View>
        </Card>

        <View className="mt-6">
          <Text className="mx-auto items-center text-[#B8A7A3] select-none">{user?.email}</Text>

          <Pressable
            onPress={async () => {
              const handleLogout = async () => {
                await signOut()
                router.replace('/')
              }

              if (Platform.OS === 'web') {
                if (window.confirm('Are you sure you want to log out?')) {
                  await handleLogout()
                }
              } else {
                Alert.alert('Log out', 'Are you sure you want to log out?', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Log out', style: 'destructive', onPress: handleLogout },
                ])
              }
            }}
            className="items-center rounded-2xl py-3 active:bg-[#EDE3D6]"
          >
            <Text className="text-base font-semibold text-[#C2412D]">Log out</Text>
          </Pressable>
        </View>

        <View className="mt-auto items-center pb-4">
          <Text className="text-sm text-[#B8A7A3] select-none">{versionLabel}</Text>
        </View>
      </View>
    </SafeAreaView>
  )
}
