import { Alert, Platform, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import { BackButton } from '@/components/ui/BackButton'
import { Card } from '@/components/ui/Card'
import { createErrorContext } from '@/lib/errorContext'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useBilling } from '@/providers/BillingProvider'
import { useSupabase } from '@/providers/SupabaseProvider'
import { useMyProfile } from './hooks/useMyProfile'

const Row = ({
  title,
  subtitle,
  left,
  onPress,
}: {
  title: string
  subtitle?: string
  left: React.ReactNode
  onPress: () => void
}) => {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center justify-between rounded-2xl px-2 py-3 active:bg-[#EDE3D6]"
    >
      <View className="flex-row items-center gap-3">
        {left}
        <View>
          <Text className="text-base font-medium text-[#3B2A26]">{title}</Text>
          {subtitle ? <Text className="text-xs text-[#9F8B86]">{subtitle}</Text> : null}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color="#9F8B86" />
    </Pressable>
  )
}

export const ProfileHubScreen = () => {
  const router = useRouter()
  const { signOut } = useSupabase()
  const { profile } = useMyProfile()
  const { presentPaywall, presentCustomerCenter, isConfigured, isPro } = useBilling()
  const { reportError } = useErrorReporter()
  const title = profile?.display_name?.trim() || 'Profile'
  const canPresentPaywall = Platform.OS === 'ios' && isConfigured

  const handleBilling = async () => {
    if (!canPresentPaywall) return
    try {
      if (isPro) {
        await presentCustomerCenter()
      } else {
        await presentPaywall()
      }
    } catch (error) {
      reportError({
        code: 'billing_purchase_failed',
        cause: error,
        context: createErrorContext({
          feature: 'billing',
          screen: 'ProfileHubScreen',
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
            {title}
          </Text>
          <View className="w-6" />
        </View>
      </View>

      <View className="px-5">
        <Card className="bg-[#FFFAEB]">
          <View className="gap-1">
            <Row
              title={isPro ? 'Manage subscription' : 'Upgrade to Pro'}
              subtitle={isPro ? 'View billing details' : 'Unlock Burrow Pro'}
              onPress={handleBilling}
              left={
                <View className="h-12 w-12 items-center justify-center rounded-full bg-[#F2E4DE]">
                  <Ionicons name="card" size={22} color="#B84B30" />
                </View>
              }
            />
            <View className="h-[1px] bg-[#E6D6C7]" />
            <Row
              title="Settings"
              subtitle="Password + preferences"
              onPress={() => router.push('/settings')}
              left={
                <View className="h-12 w-12 items-center justify-center rounded-full bg-[#F2E4DE]">
                  <Ionicons name="settings" size={22} color="#B84B30" />
                </View>
              }
            />
          </View>
        </Card>

        <View className="mt-6">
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
      </View>
    </SafeAreaView>
  )
}
