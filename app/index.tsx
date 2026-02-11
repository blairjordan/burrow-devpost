import { Redirect } from 'expo-router'
import { Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { IllustrationLoader } from '@/components/ui/Loader/IllustrationLoader'
import { AuthScreen } from '@/features/auth/AuthScreen'
import { useBootstrapProfile } from '@/hooks/useBootstrapProfile'
import { useSupabase } from '@/providers/SupabaseProvider'

export default function AppRoot() {
  const { session, initialized } = useSupabase()

  const { profileReady } = useBootstrapProfile()

  if (!initialized) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#F0F0F0]">
        <IllustrationLoader />
        <Text className="mt-4 text-base text-[#9F8B86]">Opening…</Text>
      </SafeAreaView>
    )
  }

  if (!session) {
    return <AuthScreen />
  }

  if (!profileReady) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#F0F0F0]">
        <IllustrationLoader />
        <Text className="mt-4 text-base text-[#9F8B86]">Preparing your burrow…</Text>
      </SafeAreaView>
    )
  }

  return <Redirect href="/recipes" />
}
