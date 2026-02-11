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

export const UrlImportScreen = () => {
  const router = useRouter()
  const { supabase, user } = useSupabase()
  const { reportError, reportWarning } = useErrorReporter()
  const { presentPaywall, presentCustomerCenter, isConfigured, isPro } = useBilling()

  // Input state
  const [url, setUrl] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)

  // Job state
  const [jobId, setJobId] = useState<string | null>(null)
  const [jobStatus, setJobStatus] = useState<JobStatus>(null)
  const [jobRecipeId, setJobRecipeId] = useState<string | null>(null)

  // UI state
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
  const hasJobError = (errors?: unknown[] | null) =>
    (errors ?? []).some((entry) => {
      if (!entry || typeof entry !== 'object') return true
      const level = (entry as { level?: unknown }).level
      return level !== 'warning'
    })

  const isValidUrl = (text: string): boolean => {
    try {
      const parsed = new URL(text.trim())
      return parsed.protocol === 'http:' || parsed.protocol === 'https:'
    } catch {
      return false
    }
  }

  const canImport = url.trim().length > 0 && isValidUrl(url) && !isBusy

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
          screen: 'UrlImportScreen',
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
          code: 'recipe_url_import_job_failed',
          cause: null,
          context: createErrorContext({
            feature: 'recipes',
            screen: 'UrlImportScreen',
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
        setUrl('')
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
          code: 'recipe_url_import_job_failed',
          cause: null,
          context: createErrorContext({
            feature: 'recipes',
            screen: 'UrlImportScreen',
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

  // Subscribe to job updates via realtime
  useEffect(() => {
    if (!jobId) return undefined

    const channel = supabase
      .channel(`recipe-url-import-job-${jobId}`)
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

  // Shimmer animation for processing state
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
            screen: 'UrlImportScreen',
            action: 'import',
          }),
        })
      }
      return
    }

    Keyboard.dismiss()
    const trimmedUrl = url.trim()

    try {
      setValidationError(null)
      setShowError(false)
      setErrorMessage(null)
      setErrorTitle(null)
      setShowBillingCta(false)
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})

      // Create the import job
      const { data, error } = await supabase.rpc('create_recipe_import_job', {
        profile_id: user.id,
        image_paths: [],
        source_url: trimmedUrl,
      })

      if (error) throw error

      const newJobId = data
      if (!newJobId) throw new Error('Import job creation failed.')

      setJobId(newJobId)
      setJobStatus('pending')
      lastStatus.current = 'pending'
    } catch (error) {
      reportError({
        code: 'recipe_url_import_failed',
        cause: error,
        context: createErrorContext({
          feature: 'recipes',
          screen: 'UrlImportScreen',
          action: 'start_import',
          extras: { url: trimmedUrl },
        }),
      })
      setShowError(true)
      setErrorMessage('Failed to start the import. Please try again.')
      setErrorTitle(null)
    }
  }

  const handleReset = () => {
    setUrl('')
    setValidationError(null)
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
            Add from a link
          </Text>
          <View pointerEvents={isBusy ? 'none' : 'auto'}>
            <ProfileAvatarButton />
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1, paddingVertical: 32, paddingBottom: 120 }}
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
                  {errorMessage ?? 'We were unable to import a recipe from this URL.'}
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
                  Paste a recipe link — we&apos;ll take care of the rest.
                </Text>
                <Text className="mt-2 text-center text-sm text-[#C4B5A8]">
                  Works with recipe sites, TikTok, and Instagram
                </Text>

                <View className="mt-6 w-full">
                  <View className="rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] p-4">
                    <Text className="mb-2 text-sm font-semibold text-[#9F8B86]">Recipe link</Text>
                    <TextInput
                      value={url}
                      onChangeText={(text) => {
                        setUrl(text)
                        setValidationError(null)
                      }}
                      placeholder="Paste a URL, TikTok, or Instagram link"
                      placeholderTextColor="#C4B5A8"
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="url"
                      returnKeyType="go"
                      onSubmitEditing={() => canImport && handleImport()}
                      editable={!isBusy}
                      className="rounded-xl border border-[#E6D6C7] bg-[#F9F3EE] px-4 py-3 text-base text-[#3B2A26]"
                      style={{ minHeight: 48 }}
                    />
                    {validationError ? (
                      <Text className="mt-2 text-sm text-[#B84B30]">{validationError}</Text>
                    ) : null}
                    {url.length > 0 && !isValidUrl(url) ? (
                      <Text className="mt-2 text-sm text-[#9F8B86]">
                        Please enter a valid URL starting with http:// or https://
                      </Text>
                    ) : null}
                  </View>

                  <Pressable
                    onPress={() => void handleImport()}
                    disabled={!canImport}
                    onLayout={(event) => setImportButtonWidth(event.nativeEvent.layout.width)}
                    className={`mt-4 flex-row items-center justify-center overflow-hidden rounded-xl px-5 py-4 ${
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
                          colors={[
                            'rgba(184,75,48,0)',
                            'rgba(255,255,255,0.7)',
                            'rgba(184,75,48,0)',
                          ]}
                          start={{ x: 0, y: 0.5 }}
                          end={{ x: 1, y: 0.5 }}
                          style={{ flex: 1 }}
                        />
                      </Animated.View>
                    ) : null}
                  </Pressable>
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
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
