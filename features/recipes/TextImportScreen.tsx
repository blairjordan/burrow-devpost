import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Animated,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { ProfileAvatarButton } from '@/components/profile/ProfileAvatarButton'
import { BackButton } from '@/components/ui/BackButton'
import { createErrorContext } from '@/lib/errorContext'
import {
  getRecipeImportErrorDetail,
  getRecipeImportErrorMessage,
  getRecipeImportErrorTitle,
} from '@/lib/recipeImportErrors'
import { useBilling } from '@/providers/BillingProvider'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useSupabase } from '@/providers/SupabaseProvider'

type JobStatus = 'pending' | 'processing' | 'complete' | 'failed' | null

export const TextImportScreen = () => {
  const router = useRouter()
  const { supabase, user } = useSupabase()
  const { reportError, reportWarning } = useErrorReporter()
  const { presentPaywall, presentCustomerCenter, isConfigured, isPro } = useBilling()
  const insets = useSafeAreaInsets()

  const [text, setText] = useState('')

  const [jobId, setJobId] = useState<string | null>(null)
  const [jobStatus, setJobStatus] = useState<JobStatus>(null)
  const [jobRecipeId, setJobRecipeId] = useState<string | null>(null)

  const [showSuccess, setShowSuccess] = useState(false)
  const [successRecipeId, setSuccessRecipeId] = useState<string | null>(null)
  const [showError, setShowError] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [errorTitle, setErrorTitle] = useState<string | null>(null)
  const [showBillingCta, setShowBillingCta] = useState(false)
  const [importButtonWidth, setImportButtonWidth] = useState(0)

  const lastStatus = useRef<JobStatus>(null)
  const shimmerTranslate = useRef(new Animated.Value(0)).current

  const isProcessing = jobStatus === 'processing' || jobStatus === 'pending'
  const isBusy = isProcessing
  const canPresentPaywall = Platform.OS === 'ios' && isConfigured
  const trimmedText = text.trim()
  const canImport = trimmedText.length > 0 && !isBusy
  const hasJobError = (errors?: unknown[] | null) =>
    (errors ?? []).some((entry) => {
      if (!entry || typeof entry !== 'object') return true
      const level = (entry as { level?: unknown }).level
      return level !== 'warning'
    })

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
          screen: 'TextImportScreen',
          action: 'paywall',
        }),
      })
    }
  }

  const applyJobUpdate = useCallback(
    (updated: { status?: string; recipe_id?: string | null; errors?: unknown[] | null }) => {
      const nextStatus = (updated?.status as JobStatus) ?? null
      if (!nextStatus) return
      const hasError = hasJobError(updated?.errors ?? null)
      const errorDetail = getRecipeImportErrorDetail(updated?.errors ?? null)
      const errorMessage = getRecipeImportErrorMessage(errorDetail?.code ?? null)
      const errorTitle = getRecipeImportErrorTitle(errorDetail?.code ?? null)

      setJobStatus(nextStatus)
      setJobRecipeId(updated?.recipe_id ?? null)

      if (hasError) {
        setShowError(true)
        setShowSuccess(false)
        setErrorMessage(errorMessage ?? null)
        setErrorTitle(errorTitle ?? null)
        setShowBillingCta(false)
        setJobId(null)
        setJobStatus(null)
        setJobRecipeId(null)
        lastStatus.current = null
        reportWarning({
          code: 'recipe_text_import_job_failed',
          cause: null,
          context: createErrorContext({
            feature: 'recipes',
            screen: 'TextImportScreen',
            action: 'import_job_failed',
            extras: {
              jobId,
              errorCode: errorDetail?.code ?? null,
              errorDetail: errorDetail?.detail ?? null,
            },
          }),
        })
        return
      }

      if (lastStatus.current === nextStatus) return
      lastStatus.current = nextStatus

      if (nextStatus === 'complete') {
        setSuccessRecipeId(updated?.recipe_id ?? null)
        setShowSuccess(true)
        setShowError(false)
        setErrorMessage(null)
        setErrorTitle(null)
        setShowBillingCta(false)
        setText('')
        setJobId(null)
        setJobStatus(null)
        setJobRecipeId(null)
        lastStatus.current = null
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {})
        return
      }

      if (nextStatus === 'failed') {
        setErrorMessage(null)
        setShowBillingCta(false)
        setErrorTitle(null)
        reportWarning({
          code: 'recipe_text_import_job_failed',
          cause: null,
          context: createErrorContext({
            feature: 'recipes',
            screen: 'TextImportScreen',
            action: 'import_job_failed',
            extras: { jobId },
          }),
        })
        setShowError(true)
        setShowSuccess(false)
        setJobId(null)
        setJobStatus(null)
        setJobRecipeId(null)
        lastStatus.current = null
      }
    },
    [jobId, reportWarning],
  )

  useEffect(() => {
    if (!jobId) return undefined

    const channel = supabase
      .channel(`recipe-text-import-job-${jobId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'recipe_import_jobs',
          filter: `id=eq.${jobId}`,
        },
        (payload) => {
          applyJobUpdate(payload.new as Parameters<typeof applyJobUpdate>[0])
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [applyJobUpdate, jobId, supabase])

  useEffect(() => {
    if (!isProcessing || importButtonWidth === 0) return
    shimmerTranslate.setValue(-importButtonWidth)
    const animation = Animated.loop(
      Animated.timing(shimmerTranslate, {
        toValue: importButtonWidth,
        duration: 1400,
        useNativeDriver: true,
      }),
    )
    animation.start()
    return () => animation.stop()
  }, [importButtonWidth, isProcessing, shimmerTranslate])

  const handleImport = async () => {
    if (!user || isBusy || !canImport) {
      if (!user) {
        reportError({
          code: 'auth_required',
          cause: null,
          context: createErrorContext({
            feature: 'recipes',
            screen: 'TextImportScreen',
            action: 'import',
          }),
        })
      }
      return
    }

    Keyboard.dismiss()

    try {
      setShowError(false)
      setErrorMessage(null)
      setErrorTitle(null)
      setShowBillingCta(false)
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})

      const { data, error } = await supabase.rpc('create_recipe_import_job', {
        profile_id: user.id,
        image_paths: [],
        source_text: trimmedText,
      })

      if (error) throw error

      const newJobId = data
      if (!newJobId) throw new Error('Import job creation failed.')

      setJobId(newJobId)
      setJobStatus('pending')
      lastStatus.current = 'pending'
    } catch (error) {
      reportError({
        code: 'recipe_text_import_failed',
        cause: error,
        context: createErrorContext({
          feature: 'recipes',
          screen: 'TextImportScreen',
          action: 'start_import',
        }),
      })
      setShowError(true)
      setErrorMessage('Failed to start the import. Please try again.')
      setErrorTitle(null)
    }
  }

  const handleReset = () => {
    setText('')
    setJobId(null)
    setJobStatus(null)
    setJobRecipeId(null)
    setShowSuccess(false)
    setShowError(false)
    setErrorMessage(null)
    setErrorTitle(null)
    setShowBillingCta(false)
    setSuccessRecipeId(null)
    lastStatus.current = null
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F0F0F0]" edges={['top']}>
      <View className="px-5 pb-3 pt-4">
        <View className="flex-row items-center justify-between">
          <BackButton />
          <Text className="text-2xl text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
            Paste recipe text
          </Text>
          <View className="w-6" />
        </View>
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            flexGrow: 1,
            paddingTop: 16,
            paddingBottom: 32 + insets.bottom,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="relative flex-1 items-center px-6">
            {showSuccess ? (
              <View className="w-full items-center rounded-3xl border border-[#E6D6C7] bg-[#FFFAEB] p-6">
                <Image
                  source={require('../../assets/images/celebrating-import.png')}
                  className="h-72 w-72"
                  resizeMode="contain"
                  accessibilityLabel="Celebrating recipe import"
                />
                <Text className="mt-4 text-2xl text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
                  Recipe Ready
                </Text>
                <Text className="mt-2 text-center text-base text-[#9F8B86]">
                  We stitched together your recipe and saved it to your library.
                </Text>
                <View className="mt-6 w-full gap-3">
                  <Pressable
                    onPress={() => {
                      if (successRecipeId) {
                        router.push(`/recipe/${successRecipeId}`)
                      }
                    }}
                    disabled={!successRecipeId}
                    className="w-full items-center rounded-full bg-[#B84B30] px-5 py-4"
                  >
                    <Text className="text-base font-semibold text-white">View recipe</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleReset}
                    className="w-full items-center rounded-full bg-[#F2E4DE] px-5 py-4"
                  >
                    <Text className="text-base font-semibold text-[#B84B30]">Import another</Text>
                  </Pressable>
                </View>
              </View>
            ) : showError ? (
              <View className="w-full items-center rounded-3xl border border-[#E6D6C7] bg-[#FFFAEB] p-6">
                <Image
                  source={require('../../assets/images/sad-badger.png')}
                  className="h-72 w-72"
                  resizeMode="contain"
                  accessibilityLabel="Recipe import error"
                />
                <Text className="mt-4 text-2xl text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
                  {errorTitle ?? 'Something went wrong'}
                </Text>
                <Text className="mt-2 text-center text-base text-[#9F8B86]">
                  {errorMessage ?? 'We were unable to import a recipe from this text.'}
                </Text>
                <View className="mt-6 w-full gap-3">
                  {showBillingCta ? (
                    <Pressable
                      onPress={handleBilling}
                      className="w-full items-center rounded-xl bg-[#F2E4DE] px-5 py-4"
                    >
                      <Text className="text-base font-semibold text-[#B84B30]">
                        {isPro ? 'Manage subscription' : 'Upgrade to Pro'}
                      </Text>
                    </Pressable>
                  ) : null}
                  <Pressable
                    onPress={handleReset}
                    className="w-full items-center rounded-xl bg-[#B84B30] px-5 py-4"
                  >
                    <Text className="text-base font-semibold text-white">Try again</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <>
                <Text className="mt-0 text-center text-base leading-6 text-[#9F8B86]">
                  Paste a recipe — we&apos;ll take care of the rest.
                </Text>

                <View className="mt-6 w-full">
                  <View className="rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] p-4">
                    <Text className="mb-2 text-sm font-semibold text-[#9F8B86]">Recipe text</Text>
                    <TextInput
                      value={text}
                      onChangeText={setText}
                      placeholder="Paste ingredients, steps, and notes here…"
                      placeholderTextColor="#C4B5A8"
                      multiline
                      textAlignVertical="top"
                      autoCapitalize="sentences"
                      autoCorrect
                      returnKeyType="done"
                      editable={!isBusy}
                      className="rounded-xl border border-[#E6D6C7] bg-[#F9F3EE] px-4 py-3 text-base text-[#3B2A26]"
                      style={{ minHeight: 180 }}
                    />
                  </View>
                  {jobStatus ? (
                    <Text className="mt-3 text-center text-sm uppercase tracking-[1px] text-[#9F8B86]">
                      Status: {jobStatus}
                      {jobRecipeId ? ` · Recipe ${jobRecipeId.slice(0, 6)}` : ''}
                    </Text>
                  ) : null}
                </View>
              </>
            )}
          </View>
        </ScrollView>
        {!showSuccess && !showError ? (
          <View className="border-t border-[#E6D6C7] px-5 pt-4 pb-4">
            <Pressable
              onPress={() => void handleImport()}
              disabled={!canImport}
              onLayout={(event) => setImportButtonWidth(event.nativeEvent.layout.width)}
              className={`flex-row items-center justify-center overflow-hidden rounded-xl px-5 py-4 ${
                canImport ? 'bg-[#B84B30]' : 'bg-[#D4C4BC]'
              }`}
            >
              <Ionicons name="sparkles" size={18} color="white" />
              <Text className="ml-2 text-base font-semibold text-white">
                {isProcessing ? 'Adding recipe...' : 'Add recipe'}
              </Text>
              {isProcessing && importButtonWidth ? (
                <Animated.View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    width: Math.max(80, importButtonWidth * 0.45),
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
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
