import { useEffect, useMemo, useState } from 'react'
import { Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRootNavigationState, useRouter } from 'expo-router'

import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Spinner } from '@/components/ui/Spinner'
import { supabase } from '@/lib/supabase'

const getParam = (value: string | string[] | undefined) =>
  typeof value === 'string' ? value : value?.[0]

const authErrorCopy = 'We could not complete authentication.'

const shouldIgnoreExchangeError = (message: string | undefined) =>
  Boolean(message && message.toLowerCase().includes('code verifier'))

export default function AuthCallbackScreen() {
  const params = useLocalSearchParams()
  const router = useRouter()
  const rootNavigationState = useRootNavigationState()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const code = useMemo(() => getParam(params.code), [params.code])
  const accessToken = useMemo(() => getParam(params.access_token), [params.access_token])
  const refreshToken = useMemo(() => getParam(params.refresh_token), [params.refresh_token])
  const error = useMemo(() => getParam(params.error), [params.error])
  const errorDescription = useMemo(
    () => getParam(params.error_description),
    [params.error_description],
  )

  const isNavigationReady = Boolean(rootNavigationState?.key)

  useEffect(() => {
    if (!isNavigationReady) return

    let isActive = true

    const run = async () => {
      if (error) {
        if (isActive) {
          setErrorMessage(errorDescription ?? authErrorCopy)
        }
        return
      }

      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
        if (exchangeError) {
          if (shouldIgnoreExchangeError(exchangeError.message)) {
            router.replace('/')
            return
          }

          if (isActive) {
            setErrorMessage(authErrorCopy)
          }
          return
        }
        router.replace('/')
        return
      }

      if (accessToken && refreshToken) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        })
        if (sessionError) {
          if (isActive) {
            setErrorMessage(authErrorCopy)
          }
          return
        }
        router.replace('/')
        return
      }

      router.replace('/')
    }

    run()
    return () => {
      isActive = false
    }
  }, [accessToken, code, error, errorDescription, isNavigationReady, refreshToken, router])

  return (
    <SafeAreaView className="flex-1 bg-[#F0F0F0]">
      <View className="flex-1 items-center justify-center px-4">
        <Card className="w-full">
          <View className="gap-4">
            <Text className="text-2xl font-semibold text-[#3B2A26]">Finalizing sign-in</Text>
            {!errorMessage ? (
              <View className="flex-row items-center gap-3">
                <Spinner />
                <Text className="text-base text-[#9F8B86]">Securing your session…</Text>
              </View>
            ) : (
              <Text className="text-base text-[#9F8B86]">{errorMessage}</Text>
            )}

            {errorMessage && (
              <Button className="w-full" onPress={() => router.replace('/')}>
                Back to sign in
              </Button>
            )}
          </View>
        </Card>
      </View>
    </SafeAreaView>
  )
}
