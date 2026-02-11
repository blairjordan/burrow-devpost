import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import * as ImagePicker from 'expo-image-picker'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ActionSheetIOS,
  Alert,
  Animated,
  Image,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { ProfileAvatarButton } from '@/components/profile/ProfileAvatarButton'
import { ProfilePhotoGrid } from '@/components/profile/ProfilePhotoGrid'
import { BackButton } from '@/components/ui/BackButton'
import { ScreenHeader } from '@/components/ui/ScreenHeader'
import { Spinner } from '@/components/ui/Spinner'
import { createErrorContext } from '@/lib/errorContext'
import { prepareImageUpload } from '@/lib/imageProcessing'
import {
  getRecipeImportErrorDetail,
  getRecipeImportErrorMessage,
  getRecipeImportErrorTitle,
} from '@/lib/recipeImportErrors'
import { getRecipeImportPublicUrl } from '@/lib/storageUrls'
import { useBilling } from '@/providers/BillingProvider'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useSupabase } from '@/providers/SupabaseProvider'
import { AddOnboardingWizard } from './components/AddOnboardingWizard'
import { useAddOnboarding } from './hooks'

const IMPORT_FLAG_MESSAGES: Record<string, string> = {
  image_only_inference: 'Created from visual cues only. Ingredients and steps are best estimates.',
}

export const AddRecipeScreen = () => {
  const router = useRouter()
  const { supabase, user } = useSupabase()
  const { reportError, reportWarning } = useErrorReporter()
  const { presentPaywall, presentCustomerCenter, isConfigured, isPro } = useBilling()
  const {
    isCompleted: isOnboardingCompleted,
    isLoading: isOnboardingLoading,
    completeOnboarding,
    isCompletingOnboarding,
  } = useAddOnboarding()
  const [uploads, setUploads] = useState<{ id: string; path: string }[]>([])
  const [uploadActivity, setUploadActivity] = useState<'uploading' | 'removing' | null>(null)
  const [isImporting, setIsImporting] = useState(false)
  const [jobId, setJobId] = useState<string | null>(null)
  const [jobStatus, setJobStatus] = useState<string | null>(null)
  const [jobRecipeId, setJobRecipeId] = useState<string | null>(null)
  const [successRecipeId, setSuccessRecipeId] = useState<string | null>(null)
  const [successImportFlags, setSuccessImportFlags] = useState<string[]>([])
  const [showSuccess, setShowSuccess] = useState(false)
  const [showError, setShowError] = useState(false)
  const [importErrorMessage, setImportErrorMessage] = useState<string | null>(null)
  const [importErrorTitle, setImportErrorTitle] = useState<string | null>(null)
  const [showBillingCta, setShowBillingCta] = useState(false)
  const [importButtonWidth, setImportButtonWidth] = useState(0)
  const lastStatus = useRef<string | null>(null)
  const shimmerTranslate = useRef(new Animated.Value(0)).current
  const isImportingState = isImporting || jobStatus === 'processing' || jobStatus === 'pending'
  const isUploading = uploadActivity !== null
  const isBusy = isUploading || isImportingState
  const canPresentPaywall = Platform.OS === 'ios' && isConfigured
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
          screen: 'AddRecipeScreen',
          action: 'paywall',
        }),
      })
    }
  }

  const resetImportState = useCallback(() => {
    setUploads([])
    setUploadActivity(null)
    setIsImporting(false)
    setJobId(null)
    setJobStatus(null)
    setJobRecipeId(null)
    setSuccessRecipeId(null)
    setSuccessImportFlags([])
    setShowSuccess(false)
    setShowError(false)
    setImportErrorMessage(null)
    setImportErrorTitle(null)
    setShowBillingCta(false)
    setImportButtonWidth(0)
    lastStatus.current = null
  }, [])

  const handleBack = () => {
    resetImportState()
  }

  const applyJobUpdate = useCallback(
    (updated: {
      status?: string
      recipe_id?: string | null
      errors?: unknown[] | null
      import_flags?: string[] | null
    }) => {
      const nextStatus = updated?.status ?? null
      if (!nextStatus) return
      const nextImportFlags = Array.isArray(updated.import_flags) ? updated.import_flags : []
      const hasError = hasJobError(updated?.errors ?? null)
      const errorDetail = getRecipeImportErrorDetail(updated?.errors ?? null)
      const errorMessage = getRecipeImportErrorMessage(errorDetail?.code ?? null)
      const errorTitle = getRecipeImportErrorTitle(errorDetail?.code ?? null)
      setJobStatus(nextStatus)
      setJobRecipeId(updated?.recipe_id ?? null)

      if (hasError) {
        setImportErrorMessage(errorMessage ?? null)
        setImportErrorTitle(errorTitle ?? null)
        setShowBillingCta(false)
        setShowError(true)
        setShowSuccess(false)
        setSuccessImportFlags([])
        setJobId(null)
        setJobStatus(null)
        setJobRecipeId(null)
        setIsImporting(false)
        lastStatus.current = null
        reportWarning({
          code: 'recipe_import_job_failed',
          cause: null,
          context: createErrorContext({
            feature: 'recipes',
            screen: 'AddRecipeScreen',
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
        setSuccessImportFlags(nextImportFlags)
        setShowSuccess(true)
        setShowError(false)
        setImportErrorMessage(null)
        setImportErrorTitle(null)
        setShowBillingCta(false)
        setUploads([])
        setJobId(null)
        setJobStatus(null)
        setJobRecipeId(null)
        setIsImporting(false)
        lastStatus.current = null
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {})
        return
      }
      if (nextStatus === 'failed') {
        setImportErrorMessage(null)
        setShowBillingCta(false)
        setSuccessImportFlags([])
        setImportErrorTitle(null)
        reportWarning({
          code: 'recipe_import_job_failed',
          cause: null,
          context: createErrorContext({
            feature: 'recipes',
            screen: 'AddRecipeScreen',
            action: 'import_job_failed',
            extras: { jobId },
          }),
        })
        setShowError(true)
        setShowSuccess(false)
        setJobId(null)
        setJobStatus(null)
        setJobRecipeId(null)
        setIsImporting(false)
        lastStatus.current = null
      }
    },
    [jobId, reportWarning],
  )

  useEffect(() => {
    if (!jobId) return undefined

    const channel = supabase
      .channel(`recipe-import-job-${jobId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'recipe_import_jobs',
          filter: `id=eq.${jobId}`,
        },
        (payload) => {
          applyJobUpdate(
            payload.new as {
              status?: string
              recipe_id?: string | null
              errors?: unknown[] | null
            },
          )
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [applyJobUpdate, jobId, supabase])

  const successImportMessages = successImportFlags
    .map((flag) => IMPORT_FLAG_MESSAGES[flag])
    .filter((message): message is string => Boolean(message))

  useEffect(() => {
    if (!isImportingState || importButtonWidth === 0) return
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
  }, [importButtonWidth, isImportingState, shimmerTranslate])

  const uploadAssets = async (assets: ImagePicker.ImagePickerAsset[]) => {
    if (!assets.length) return
    setUploadActivity('uploading')
    try {
      const uploaded = await Promise.all(
        assets
          .filter((asset) => asset.uri)
          .map(async (asset) => {
            const { bytes, contentType, extension } = await prepareImageUpload({
              asset,
            })
            const path = `${user?.id ?? 'unknown'}/${Date.now()}-${Math.random()
              .toString(36)
              .slice(2)}.${extension}`

            const { error } = await supabase.storage
              .from('recipe-imports')
              .upload(path, bytes, { contentType, upsert: false })
            if (error) throw error
            return { id: path, path }
          }),
      )

      const newUploads = uploaded.filter(Boolean)
      if (newUploads.length) {
        setUploads((prev) => [...prev, ...newUploads])
      }
    } finally {
      setUploadActivity(null)
    }
  }

  const handlePickImages = async () => {
    if (!user || isBusy) {
      if (!user) {
        reportError({
          code: 'auth_required',
          cause: null,
          context: createErrorContext({
            feature: 'recipes',
            screen: 'AddRecipeScreen',
            action: 'pick_images',
          }),
        })
      }
      return
    }
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (status !== 'granted') {
        reportError({
          code: 'photo_library_permission_required',
          cause: null,
          context: createErrorContext({
            feature: 'recipes',
            screen: 'AddRecipeScreen',
            action: 'pick_images',
          }),
        })
        return
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsMultipleSelection: true,
        selectionLimit: 0,
        quality: 0.85,
        base64: true,
      })

      if (result.canceled) return
      await uploadAssets(result.assets ?? [])
    } catch (error) {
      reportError({
        code: 'recipe_import_upload_failed',
        cause: error,
        context: createErrorContext({
          feature: 'recipes',
          screen: 'AddRecipeScreen',
          action: 'upload',
        }),
      })
    }
  }

  const handleTakePhoto = async () => {
    if (!user || isBusy) {
      if (!user) {
        reportError({
          code: 'auth_required',
          cause: null,
          context: createErrorContext({
            feature: 'recipes',
            screen: 'AddRecipeScreen',
            action: 'take_photo',
          }),
        })
      }
      return
    }
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync()
      if (status !== 'granted') {
        reportError({
          code: 'camera_permission_required',
          cause: null,
          context: createErrorContext({
            feature: 'recipes',
            screen: 'AddRecipeScreen',
            action: 'take_photo',
          }),
        })
        return
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: 'images',
        quality: 0.85,
        base64: true,
      })

      if (result.canceled) return
      await uploadAssets(result.assets ?? [])
    } catch (error) {
      reportError({
        code: 'recipe_import_upload_failed',
        cause: error,
        context: createErrorContext({
          feature: 'recipes',
          screen: 'AddRecipeScreen',
          action: 'take_photo',
        }),
      })
    }
  }

  const handlePhotoSource = () => {
    if (isBusy) return
    if (Platform.OS === 'web') {
      void handlePickImages()
      return
    }
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Choose from library', 'Take photo', 'Cancel'],
          cancelButtonIndex: 2,
        },
        (buttonIndex) => {
          if (buttonIndex === 0) {
            void handlePickImages()
          } else if (buttonIndex === 1) {
            void handleTakePhoto()
          }
        },
      )
      return
    }

    Alert.alert('Add photo', 'Choose a source', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Choose from library', onPress: () => void handlePickImages() },
      { text: 'Take photo', onPress: () => void handleTakePhoto() },
    ])
  }

  const handleRemoveUpload = async (path: string) => {
    if (!user || isBusy) return
    try {
      setUploadActivity('removing')
      await supabase.storage.from('recipe-imports').remove([path])
      setUploads((prev) => prev.filter((item) => item.path !== path))
    } catch (error) {
      reportError({
        code: 'recipe_import_remove_failed',
        cause: error,
        context: createErrorContext({
          feature: 'recipes',
          screen: 'AddRecipeScreen',
          action: 'remove_upload',
        }),
      })
    } finally {
      setUploadActivity(null)
    }
  }

  const handleImport = async () => {
    if (!user || isBusy || uploads.length === 0) return
    try {
      setIsImporting(true)
      setShowError(false)
      setImportErrorMessage(null)
      setShowBillingCta(false)
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
      const imagePaths = uploads.map((item) => item.path)
      const { data, error } = await supabase.rpc('create_recipe_import_job', {
        profile_id: user.id,
        image_paths: imagePaths,
      })
      if (error) throw error

      const jobId = data
      if (!jobId) throw new Error('Import job failed.')

      setJobId(jobId)
      setJobStatus('pending')
      setJobRecipeId(null)
      lastStatus.current = 'pending'
    } catch (error) {
      reportError({
        code: 'recipe_import_start_failed',
        cause: error,
        context: createErrorContext({
          feature: 'recipes',
          screen: 'AddRecipeScreen',
          action: 'start_import',
          extras: { uploads: uploads.length },
        }),
      })
    } finally {
      setIsImporting(false)
    }
  }

  const handleCompleteOnboarding = async () => {
    await completeOnboarding()
  }

  if (isOnboardingLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#F0F0F0]" edges={['top']}>
        <Spinner />
      </SafeAreaView>
    )
  }

  if (!isOnboardingCompleted) {
    return (
      <AddOnboardingWizard
        onComplete={() => void handleCompleteOnboarding()}
        isCompletingOnboarding={isCompletingOnboarding}
      />
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F0F0F0]" edges={['top']}>
      <View className="px-5 pt-6">
        {uploads.length > 0 || showSuccess || showError || isImportingState ? (
          <View className="flex-row items-center justify-between">
            <BackButton onPress={handleBack} />
            <Text className="text-2xl text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
              From photos
            </Text>
            <View className="w-6" />
          </View>
        ) : (
          <ScreenHeader
            title="Add a recipe"
            rightSlot={
              <View pointerEvents={isBusy ? 'none' : 'auto'}>
                <ProfileAvatarButton />
              </View>
            }
          />
        )}
      </View>
      {isUploading ? (
        <View className="absolute inset-0 z-20 items-center justify-center bg-black/30">
          <View className="items-center rounded-2xl bg-[#FFFAEB] px-6 py-4">
            <Spinner />
            <Text className="mt-2 text-base font-semibold text-[#3B2A26]">
              {uploadActivity === 'removing' ? 'Removing…' : 'Uploading…'}
            </Text>
          </View>
        </View>
      ) : null}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1, paddingTop: 24, paddingBottom: 40 }}
      >
        <View className="relative flex-1 px-6 items-center">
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
                This recipe is ready in your library.
              </Text>
              {successImportMessages.map((message) => (
                <View
                  key={message}
                  className="mt-4 w-full flex-row items-start gap-3 rounded-2xl border border-[#E6D6C7] bg-[#F9F3EE] px-4 py-3"
                >
                  <Ionicons name="sparkles-outline" size={18} color="#B84B30" />
                  <Text className="flex-1 text-sm text-[#3B2A26]">{message}</Text>
                </View>
              ))}
              <View className="mt-4 w-full gap-3">
                <Pressable
                  onPress={() => {
                    if (successRecipeId) {
                      router.push(`/recipe/${successRecipeId}`)
                    }
                  }}
                  disabled={!successRecipeId}
                  className="w-full items-center rounded-xl bg-[#B84B30] px-5 py-4 shadow-[0_10px_30px_rgba(59,42,38,0.08)] active:bg-[#A1402A]"
                >
                  <Text className="text-base font-medium text-white">View recipe</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setShowSuccess(false)
                    setSuccessRecipeId(null)
                    setSuccessImportFlags([])
                  }}
                  className="w-full items-center rounded-xl border border-[#E6D6C7] bg-[#F0F0F0] px-5 py-4 shadow-[0_10px_30px_rgba(59,42,38,0.08)] active:bg-[#E6D6C7]"
                >
                  <Text className="text-base font-medium text-[#3B2A26]">Import another</Text>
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
                {importErrorTitle ?? 'Something went wrong'}
              </Text>
              <Text className="mt-2 text-center text-base text-[#9F8B86]">
                {importErrorMessage ?? 'We were unable to import your recipe.'}
              </Text>
              <View className="mt-4 w-full gap-3">
                {showBillingCta ? (
                  <Pressable
                    onPress={handleBilling}
                    className="w-full items-center rounded-xl border border-[#E6D6C7] bg-[#F0F0F0] px-5 py-4 shadow-[0_10px_30px_rgba(59,42,38,0.08)] active:bg-[#E6D6C7]"
                  >
                    <Text className="text-base font-medium text-[#3B2A26]">
                      {isPro ? 'Manage subscription' : 'Upgrade to Pro'}
                    </Text>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => {
                    setShowError(false)
                  }}
                  className="w-full items-center rounded-xl bg-[#B84B30] px-5 py-4 shadow-[0_10px_30px_rgba(59,42,38,0.08)] active:bg-[#A1402A]"
                >
                  <Text className="text-base font-medium text-white">Try again</Text>
                </Pressable>
              </View>
            </View>
          ) : uploads.length === 0 ? (
            <>
              <View className="w-full gap-4">
                {/* Import Photos */}
                <Pressable
                  onPress={handlePhotoSource}
                  disabled={isBusy}
                  className="w-full items-center rounded-3xl border border-[#E6D6C7] bg-[#FFFAEB] p-4 active:opacity-70"
                >
                  <View className="h-28 w-full items-center justify-center overflow-hidden">
                    <Image
                      source={require('../../assets/images/taking-photos.png')}
                      className="h-full w-full"
                      resizeMode="contain"
                    />
                  </View>
                  <Text className="mt-3 text-center text-base text-[#9F8B86]">
                    Use photos you take or already have
                  </Text>
                  <View className="mt-4 w-full flex-row items-center justify-center rounded-xl bg-[#B84B30] px-3 py-3 shadow-[0_10px_30px_rgba(59,42,38,0.08)]">
                    <Ionicons name="image-outline" size={14} color="white" />
                    <Text className="ml-1.5 text-sm font-medium text-white">From photos</Text>
                  </View>
                </Pressable>
                {/* Import from URL */}
                <Pressable
                  onPress={() => router.push('/add/import-url')}
                  disabled={isBusy}
                  className="w-full items-center rounded-3xl border border-[#E6D6C7] bg-[#FFFAEB] p-4 active:opacity-70"
                >
                  <View className="h-28 w-full items-center justify-center overflow-hidden">
                    <Image
                      source={require('../../assets/images/import-url.png')}
                      className="h-full w-full"
                      resizeMode="contain"
                    />
                  </View>
                  <Text className="mt-3 text-center text-base text-[#9F8B86]">
                    Paste a recipe link or TikTok / Instagram video
                  </Text>
                  <View className="mt-4 w-full flex-row items-center justify-center rounded-xl bg-[#B84B30] px-3 py-3 shadow-[0_10px_30px_rgba(59,42,38,0.08)]">
                    <Ionicons name="link-outline" size={14} color="white" />
                    <Text className="ml-1.5 text-sm font-medium text-white">From a link</Text>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => router.push('/add/paste-text')}
                  disabled={isBusy}
                  className="mt-2 w-full flex-row items-center justify-center active:opacity-70"
                >
                  <Ionicons name="clipboard-outline" size={16} color="#9F8B86" />
                  <Text className="ml-2 text-base font-medium text-[#9F8B86]">
                    Paste recipe text
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push('/recipe/new')}
                  disabled={isBusy}
                  className="mt-2 w-full flex-row items-center justify-center active:opacity-70"
                >
                  <Ionicons name="create-outline" size={16} color="#9F8B86" />
                  <Text className="ml-2 text-base font-medium text-[#9F8B86]">Manual entry</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <View className="w-full">
              <View>
                <Text className="text-sm uppercase tracking-[2px] text-[#9F8B86]">Step 1</Text>
                <Text className="mt-2 text-2xl text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
                  Review Uploads
                </Text>
                <Text className="mt-2 text-base text-[#9F8B86]">
                  Add more screenshots or photos as needed.
                </Text>
              </View>

              <View className="mt-4">
                <ProfilePhotoGrid
                  images={uploads.map((item) => ({
                    id: item.id,
                    path: item.path,
                    is_profile: false,
                  }))}
                  editable
                  isBusy={isBusy}
                  max={Math.max(3, uploads.length + 1)}
                  showEmptySlots
                  getPublicUrl={(path) => getRecipeImportPublicUrl(supabase, path) ?? ''}
                  onAdd={isBusy ? undefined : () => void handlePickImages()}
                  onRemovePhoto={
                    isBusy ? undefined : (photo) => void handleRemoveUpload(photo.path)
                  }
                />
              </View>

              <View className="mt-8 rounded-3xl border border-[#E6D6C7] bg-[#FFFAEB] p-5">
                <Text className="text-sm uppercase tracking-[2px] text-[#9F8B86]">Step 2</Text>
                <Text className="mt-2 text-2xl text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
                  Import
                </Text>
                <Text className="mt-2 text-base text-[#9F8B86]">
                  Our AI will extract ingredients, steps, and details.
                </Text>
                <Pressable
                  onPress={() => void handleImport()}
                  disabled={isBusy}
                  onLayout={(event) => setImportButtonWidth(event.nativeEvent.layout.width)}
                  className="mt-4 flex-row items-center justify-center overflow-hidden rounded-xl bg-[#B84B30] px-5 py-4 shadow-[0_10px_30px_rgba(59,42,38,0.08)] active:bg-[#A1402A]"
                >
                  <Ionicons name="sparkles" size={18} color="white" />
                  <Text className="ml-2 text-base font-medium text-white">
                    {isImportingState ? 'Importing recipe …' : 'Import recipe'}
                  </Text>
                  {isImportingState && importButtonWidth ? (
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
                {jobStatus ? (
                  <Text className="mt-3 text-xs uppercase tracking-[1px] text-[#9F8B86]">
                    Status: {jobStatus}
                    {jobRecipeId ? ` · Recipe ${jobRecipeId.slice(0, 6)}` : ''}
                  </Text>
                ) : null}
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
