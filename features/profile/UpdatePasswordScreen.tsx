import { useState } from 'react'
import { Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'

import { BackButton } from '@/components/ui/BackButton'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { createAppError } from '@/lib/errors'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useSupabase } from '@/providers/SupabaseProvider'

export const UpdatePasswordScreen = () => {
  const router = useRouter()
  const { supabase } = useSupabase()
  const { reportError } = useErrorReporter()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [isSuccess, setIsSuccess] = useState(false)

  const isDisabled = isLoading || !password || password.length < 6 || password !== confirmPassword

  const handleSubmit = async () => {
    if (password !== confirmPassword) {
      setMessage('Passwords do not match.')
      return
    }

    if (password.length < 6) {
      setMessage('Password must be at least 6 characters.')
      return
    }

    setIsLoading(true)
    setMessage(null)

    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      setIsSuccess(true)
    } catch (error) {
      const appError = createAppError({
        code: 'auth_password_update_failed',
        cause: error,
        context: { source: 'UpdatePasswordScreen', action: 'updatePassword' },
      })
      setMessage(appError.message)
      reportError({
        code: 'auth_password_update_failed',
        cause: error,
        context: { source: 'UpdatePasswordScreen', action: 'updatePassword' },
      })
    } finally {
      setIsLoading(false)
    }
  }

  if (isSuccess) {
    return (
      <SafeAreaView className="flex-1 bg-[#F0F0F0]">
        <View className="px-5 pb-3 pt-4">
          <View className="flex-row items-center justify-between">
            <BackButton fallbackRoute="/settings" />
            <Text className="text-2xl text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
              Update Password
            </Text>
            <View className="w-6" />
          </View>
        </View>

        <View className="px-5">
          <Card className="bg-[#FFFAEB]">
            <View className="gap-4">
              <Text className="text-base font-semibold text-[#3B2A26]">Password updated</Text>
              <Text className="text-base text-[#9F8B86]">
                Your password has been changed successfully.
              </Text>
              <Button className="w-full" onPress={() => router.back()}>
                Done
              </Button>
            </View>
          </Card>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F0F0F0]">
      <View className="px-5 pb-3 pt-4">
        <View className="flex-row items-center justify-between">
          <BackButton fallbackRoute="/settings" />
          <Text className="text-2xl text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
            Update Password
          </Text>
          <View className="w-6" />
        </View>
      </View>

      <View className="px-5">
        <Card className="bg-[#FFFAEB]">
          <View className="gap-5">
            <View className="gap-2">
              <Text className="text-base text-[#3B2A26]">New password</Text>
              <Input
                secureTextEntry
                autoCapitalize="none"
                placeholder="Minimum 6 characters"
                value={password}
                onChangeText={setPassword}
              />
            </View>

            <View className="gap-2">
              <Text className="text-base text-[#3B2A26]">Confirm password</Text>
              <Input
                secureTextEntry
                autoCapitalize="none"
                placeholder="Enter password again"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />
            </View>

            <Button
              className="w-full"
              onPress={handleSubmit}
              isLoading={isLoading}
              disabled={isDisabled}
            >
              Update password
            </Button>

            {message && <Text className="text-base text-center text-[#9F8B86]">{message}</Text>}
          </View>
        </Card>
      </View>
    </SafeAreaView>
  )
}
