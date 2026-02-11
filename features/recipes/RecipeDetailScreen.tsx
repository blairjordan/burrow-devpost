import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import * as Clipboard from 'expo-clipboard'
import * as Haptics from 'expo-haptics'
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'
import { useLocalSearchParams, useRouter } from 'expo-router'
import * as React from 'react'
import { ImageBackground, Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { Spinner } from '@/components/ui/Spinner'
import { ShareRecipeModal } from '@/features/recipes/components/ShareRecipeModal'
import {
  addRecipeFavorite,
  createRecipeShareSnapshot,
  fetchRecipeById,
  fetchRecipeFavorite,
  removeRecipeFavorite,
} from '@/features/recipes/recipesApi'
import { createErrorContext } from '@/lib/errorContext'
import { buildShareUrl } from '@/lib/shareLinks'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useSupabase } from '@/providers/SupabaseProvider'

type RecipeTab = 'ingredients' | 'instructions'

const KEEP_AWAKE_TAG = 'RecipeDetailScreen'
const KEEP_AWAKE_TIMEOUT_MS = 60 * 60 * 1000 // 1 hour

export const RecipeDetailScreen = () => {
  useFocusEffect(
    React.useCallback(() => {
      activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {})
      const timeout = setTimeout(() => {
        deactivateKeepAwake(KEEP_AWAKE_TAG)
      }, KEEP_AWAKE_TIMEOUT_MS)

      return () => {
        clearTimeout(timeout)
        deactivateKeepAwake(KEEP_AWAKE_TAG)
      }
    }, []),
  )

  const router = useRouter()
  const { id, imported } = useLocalSearchParams<{ id?: string; imported?: string }>()
  const { supabase, user, initialized } = useSupabase()
  const { reportError, reportWarning } = useErrorReporter()
  const insets = useSafeAreaInsets()
  const [recipe, setRecipe] = React.useState<Awaited<ReturnType<typeof fetchRecipeById>> | null>(
    null,
  )
  const [isLoading, setIsLoading] = React.useState(true)
  const [shareVisible, setShareVisible] = React.useState(false)
  const [shareUrl, setShareUrl] = React.useState<string | null>(null)
  const [isShareLoading, setIsShareLoading] = React.useState(false)
  const [isFavorited, setIsFavorited] = React.useState(false)
  const [isFavoriteLoading, setIsFavoriteLoading] = React.useState(false)
  const [hasCopiedLink, setHasCopiedLink] = React.useState(false)
  const [showImportedNotice, setShowImportedNotice] = React.useState(imported === '1')
  const cookTimeLabel = recipe?.cookTime?.trim() ?? ''
  const servingsLabel = recipe?.servings?.trim() ?? ''
  const hasHeroImage = Boolean(recipe?.imageUrl)
  const isHeroImageGenerating = recipe?.heroImageStatus === 'generating' && !hasHeroImage
  const hasIngredients = (recipe?.ingredients || []).length > 0
  const hasInstructions = (recipe?.instructions || []).length > 0
  const [activeTab, setActiveTab] = React.useState<RecipeTab>('ingredients')

  React.useEffect(() => {
    if (imported === '1') {
      setShowImportedNotice(true)
    }
  }, [imported])

  const loadRecipe = React.useCallback(() => {
    if (!id) return () => {}
    if (!initialized) return () => {}
    let isMounted = true
    setIsLoading(true)

    const load = async () => {
      try {
        const data = await fetchRecipeById(supabase, id)
        if (!isMounted) return
        setRecipe(data)
      } catch (error) {
        if (!isMounted) return
        setRecipe(null)
        reportError({
          code: 'recipe_detail_load_failed',
          cause: error,
          context: createErrorContext({
            feature: 'recipes',
            screen: 'RecipeDetailScreen',
            action: 'load',
            extras: { recipeId: id },
          }),
        })
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    load()
    return () => {
      isMounted = false
    }
  }, [id, initialized, reportError, supabase, user?.id])

  useFocusEffect(loadRecipe)

  React.useEffect(() => {
    if (!recipe?.id) return undefined
    if (!isHeroImageGenerating) return undefined

    let isMounted = true
    const channel = supabase
      .channel(`recipe-hero-image-${recipe.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'recipes',
          filter: `id=eq.${recipe.id}`,
        },
        async () => {
          try {
            const data = await fetchRecipeById(supabase, recipe.id)
            if (!isMounted) return
            setRecipe(data)
          } catch (error) {
            if (!isMounted) return
            reportWarning({
              code: 'recipe_detail_hero_image_refresh_failed',
              cause: error,
              context: createErrorContext({
                feature: 'recipes',
                screen: 'RecipeDetailScreen',
                action: 'refresh_hero_image',
                extras: { recipeId: recipe.id },
              }),
            })
          }
        },
      )
      .subscribe()

    return () => {
      isMounted = false
      void supabase.removeChannel(channel)
    }
  }, [isHeroImageGenerating, recipe?.id, reportWarning, supabase])

  React.useEffect(() => {
    setShareUrl(null)
    setHasCopiedLink(false)
  }, [recipe?.id])

  React.useEffect(() => {
    if (!recipe?.id) return
    if (!user?.id) return
    let isMounted = true
    setIsFavoriteLoading(true)

    const loadFavorite = async () => {
      try {
        const favorited = await fetchRecipeFavorite(supabase, user.id, recipe.id)
        if (!isMounted) return
        setIsFavorited(favorited)
      } catch (error) {
        if (!isMounted) return
        setIsFavorited(false)
        reportWarning({
          code: 'recipe_detail_favorite_load_failed',
          cause: error,
          context: createErrorContext({
            feature: 'recipes',
            screen: 'RecipeDetailScreen',
            action: 'load_favorite',
            extras: { recipeId: recipe.id },
          }),
        })
      } finally {
        if (isMounted) setIsFavoriteLoading(false)
      }
    }

    loadFavorite()
    return () => {
      isMounted = false
    }
  }, [recipe?.id, reportWarning, supabase, user?.id])

  const getShareUrl = async () => {
    if (shareUrl) return shareUrl
    if (!recipe?.id) return null
    if (!user?.id) {
      reportError({
        code: 'auth_required',
        context: createErrorContext({
          feature: 'recipes',
          screen: 'RecipeDetailScreen',
          action: 'share_link',
          extras: { recipeId: recipe?.id },
        }),
      })
      return null
    }
    setIsShareLoading(true)

    try {
      const shareSlug = await createRecipeShareSnapshot(supabase, recipe.id)
      const url = buildShareUrl(shareSlug)
      setShareUrl(url)
      return url
    } catch (error) {
      setShareVisible(false)
      reportError({
        code: 'recipe_detail_share_failed',
        cause: error,
        context: createErrorContext({
          feature: 'recipes',
          screen: 'RecipeDetailScreen',
          action: 'share_link',
          extras: { recipeId: recipe?.id },
        }),
      })
      return null
    } finally {
      setIsShareLoading(false)
    }
  }

  const handleCopyLink = async () => {
    const url = await getShareUrl()
    if (!url) return
    await Clipboard.setStringAsync(url)
    setHasCopiedLink(true)
  }

  const handleSendWhatsApp = async () => {
    const url = await getShareUrl()
    if (!url) return
    const title = recipe?.title ?? 'Recipe'
    const body = encodeURIComponent(`${title}\n${url}`)
    const appUrl = `whatsapp://send?text=${body}`
    const webUrl = `https://wa.me/?text=${body}`
    const canOpenApp = await Linking.canOpenURL(appUrl)

    if (canOpenApp) {
      await Linking.openURL(appUrl)
      return
    }

    const canOpenWeb = Platform.OS === 'web' ? true : await Linking.canOpenURL(webUrl)
    if (!canOpenWeb) {
      return
    }

    await Linking.openURL(webUrl)
  }

  const handleToggleFavorite = async () => {
    if (!recipe?.id || !user?.id || isFavoriteLoading) return
    const next = !isFavorited
    setIsFavorited(next)
    setIsFavoriteLoading(true)
    const hapticStyle = next
      ? Haptics.ImpactFeedbackStyle.Heavy
      : Haptics.ImpactFeedbackStyle.Medium
    Haptics.impactAsync(hapticStyle).catch(() => {})

    try {
      if (next) {
        await addRecipeFavorite(supabase, user.id, recipe.id)
      } else {
        await removeRecipeFavorite(supabase, user.id, recipe.id)
      }
    } catch (error) {
      setIsFavorited(!next)
      reportError({
        code: 'recipe_detail_favorite_failed',
        cause: error,
        context: createErrorContext({
          feature: 'recipes',
          screen: 'RecipeDetailScreen',
          action: 'toggle_favorite',
          extras: { recipeId: recipe?.id },
        }),
      })
    } finally {
      setIsFavoriteLoading(false)
    }
  }

  const handleEditRecipe = React.useCallback(() => {
    if (typeof id !== 'string') return
    router.push({ pathname: '/recipe/[id]/edit', params: { id } })
  }, [id, router])

  const handleBack = React.useCallback(() => {
    if (imported === '1') {
      router.replace('/recipes')
      return
    }
    router.back()
  }, [imported, router])

  if (isLoading && !recipe) {
    return (
      <SafeAreaView className="flex-1 bg-[#F0F0F0]" edges={['top']}>
        <View className="flex-1 items-center justify-center">
          <Spinner />
        </View>
      </SafeAreaView>
    )
  }

  if (!recipe && !isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-[#F0F0F0]" edges={['top']}>
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-base font-semibold text-[#3B2A26]">Recipe not found.</Text>
          <Pressable
            onPress={handleBack}
            className="mt-4 rounded-full border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-2"
          >
            <Text className="text-xs font-medium text-[#B84B30]">Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <>
      <SafeAreaView className="flex-1 bg-[#F0F0F0]" edges={['bottom']}>
        <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
          {hasHeroImage ? (
            <ImageBackground source={{ uri: recipe?.imageUrl || '' }} style={{ height: 260 }}>
              <View className="flex-1 justify-between px-5" style={{ paddingTop: insets.top + 6 }}>
                <View className="flex-row items-center justify-between">
                  <Pressable
                    onPress={handleBack}
                    className="h-11 w-11 items-center justify-center rounded-full bg-white/90"
                  >
                    <Ionicons name="arrow-back" size={20} color="#3B2A26" />
                  </Pressable>
                  <View className="flex-row items-center">
                    <Pressable
                      onPress={handleEditRecipe}
                      className="mr-2 h-11 w-11 items-center justify-center rounded-full bg-white/90"
                    >
                      <Ionicons name="pencil" size={20} color="#3B2A26" />
                    </Pressable>
                    <Pressable
                      onPress={handleToggleFavorite}
                      disabled={isFavoriteLoading}
                      className="mr-2 h-11 w-11 items-center justify-center rounded-full bg-white/90"
                    >
                      <Ionicons
                        name={isFavorited ? 'heart' : 'heart-outline'}
                        size={20}
                        color="#B84B30"
                      />
                    </Pressable>
                    <Pressable
                      onPress={() => setShareVisible(true)}
                      className="h-11 w-11 items-center justify-center rounded-full bg-white/90"
                    >
                      <Ionicons name="share-social" size={20} color="#3B2A26" />
                    </Pressable>
                  </View>
                </View>
              </View>
            </ImageBackground>
          ) : (
            <View style={{ paddingTop: insets.top, paddingBottom: 16 }}>
              <View className="flex-row items-center justify-between px-5">
                <Pressable
                  onPress={handleBack}
                  className="h-11 w-11 items-center justify-center rounded-full bg-white/90"
                >
                  <Ionicons name="arrow-back" size={20} color="#3B2A26" />
                </Pressable>
                <View className="flex-row items-center">
                  <Pressable
                    onPress={handleEditRecipe}
                    className="mr-2 h-11 w-11 items-center justify-center rounded-full bg-white/90"
                  >
                    <Ionicons name="pencil" size={20} color="#3B2A26" />
                  </Pressable>
                  <Pressable
                    onPress={handleToggleFavorite}
                    disabled={isFavoriteLoading}
                    className="mr-2 h-11 w-11 items-center justify-center rounded-full bg-white/90"
                  >
                    <Ionicons
                      name={isFavorited ? 'heart' : 'heart-outline'}
                      size={20}
                      color="#B84B30"
                    />
                  </Pressable>
                  <Pressable
                    onPress={() => setShareVisible(true)}
                    className="h-11 w-11 items-center justify-center rounded-full bg-white/90"
                  >
                    <Ionicons name="share-social" size={20} color="#3B2A26" />
                  </Pressable>
                </View>
              </View>
            </View>
          )}

          <View className="px-5 pt-5">
            {recipe?.category ? (
              <View className="self-start rounded-full bg-[#B84B30] px-3 py-1">
                <Text className="text-xs font-semibold text-[#FFFAEB]">{recipe.category}</Text>
              </View>
            ) : null}
            <Text className="mt-3 text-2xl font-semibold text-[#3B2A26]">{recipe?.title}</Text>
            {isHeroImageGenerating ? (
              <Text className="mt-2 text-xs text-[#9F8B86]">Generating recipe image…</Text>
            ) : null}
            <Text className="mt-2 text-sm text-[#9F8B86]">{recipe?.description}</Text>
            {showImportedNotice ? (
              <View className="mt-4 rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-3">
                <Text className="text-sm font-semibold text-[#3B2A26]">Saved to your recipes.</Text>
                <Text className="mt-1 text-sm text-[#9F8B86]">
                  This is your copy and you can edit it anytime.
                </Text>
                <Pressable
                  onPress={() => setShowImportedNotice(false)}
                  className="mt-3 self-start rounded-full bg-[#F2E4DE] px-3 py-1.5"
                >
                  <Text className="text-xs font-semibold text-[#B84B30]">Dismiss</Text>
                </Pressable>
              </View>
            ) : null}

            {cookTimeLabel || servingsLabel ? (
              <View className="mt-4">
                {cookTimeLabel ? (
                  <View className="flex-row items-center">
                    <Ionicons name="time-outline" size={16} color="#B84B30" />
                    <Text className="ml-2 text-xs text-[#9F8B86]">Cook time</Text>
                    <Text className="ml-2 text-xs font-semibold text-[#3B2A26]">
                      {cookTimeLabel}
                    </Text>
                  </View>
                ) : null}
                {servingsLabel ? (
                  <View className={`${cookTimeLabel ? 'mt-3 ' : ''}flex-row items-center`}>
                    <Ionicons name="people-outline" size={16} color="#B84B30" />
                    <Text className="ml-2 text-xs text-[#9F8B86]">Servings</Text>
                    <Text className="ml-2 text-xs font-semibold text-[#3B2A26]">
                      {servingsLabel}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            <View className="mt-4 flex-row flex-wrap">
              {(recipe?.tags || []).map((tag) => (
                <View
                  key={`${recipe?.id}-${tag}`}
                  className="mb-2 mr-2 rounded-full border border-[#E6D6C7] bg-[#FDF2DA] px-3 py-1"
                >
                  <Text className="text-[11px] font-medium text-[#9F8B86]">{tag}</Text>
                </View>
              ))}
            </View>

            {/* Tab Bar */}
            <View className="mt-6 flex-row rounded-xl bg-[#E6D6C7]/50 p-1">
              <Pressable
                onPress={() => setActiveTab('ingredients')}
                className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-lg py-2 ${activeTab === 'ingredients' ? 'bg-white' : ''}`}
              >
                <Ionicons
                  name="basket-outline"
                  size={16}
                  color={activeTab === 'ingredients' ? '#B84B30' : '#9F8B86'}
                />
                <Text
                  className={`text-center text-sm font-medium select-none ${
                    activeTab === 'ingredients' ? 'text-[#B84B30]' : 'text-[#9F8B86]'
                  }`}
                >
                  Ingredients
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setActiveTab('instructions')}
                className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-lg py-2 ${activeTab === 'instructions' ? 'bg-white' : ''}`}
              >
                <Ionicons
                  name="reader-outline"
                  size={16}
                  color={activeTab === 'instructions' ? '#B84B30' : '#9F8B86'}
                />
                <Text
                  className={`text-center text-sm font-medium select-none ${
                    activeTab === 'instructions' ? 'text-[#B84B30]' : 'text-[#9F8B86]'
                  }`}
                >
                  Instructions
                </Text>
              </Pressable>
            </View>

            {/* Ingredients Tab */}
            {activeTab === 'ingredients' && (
              <View className="mt-4">
                {hasIngredients ? (
                  (recipe?.ingredients || []).map((ingredient) => (
                    <View
                      key={`${recipe?.id}-${ingredient}`}
                      className="mb-3 flex-row items-center rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-3"
                    >
                      <View className="mr-3 h-2 w-2 rounded-full bg-[#B84B30]" />
                      <Text className="text-sm text-[#3B2A26]">{ingredient}</Text>
                    </View>
                  ))
                ) : (
                  <View className="rounded-2xl border border-dashed border-[#E6D6C7] bg-white/70 px-4 py-4">
                    <Text className="text-sm text-[#9F8B86]">
                      No ingredients yet.{' '}
                      <Text className="font-semibold text-[#B84B30]" onPress={handleEditRecipe}>
                        Edit
                      </Text>{' '}
                      to add the first one.
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Instructions Tab */}
            {activeTab === 'instructions' && (
              <View className="mt-4">
                {hasInstructions ? (
                  (recipe?.instructions || []).map((step, index) => (
                    <View
                      key={`${recipe?.id}-step-${index}`}
                      className="mb-3 rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-4"
                    >
                      <View className="flex-row items-start">
                        <View className="mr-3 h-8 w-8 items-center justify-center rounded-full bg-[#B84B30]">
                          <Text className="text-xs font-semibold text-[#FFFAEB]">{index + 1}</Text>
                        </View>
                        <Text className="flex-1 text-sm text-[#3B2A26]">{step}</Text>
                      </View>
                    </View>
                  ))
                ) : (
                  <View className="rounded-2xl border border-dashed border-[#E6D6C7] bg-white/70 px-4 py-4">
                    <Text className="text-sm text-[#9F8B86]">
                      No steps yet.{' '}
                      <Text className="font-semibold text-[#B84B30]" onPress={handleEditRecipe}>
                        Edit
                      </Text>{' '}
                      to add the first one.
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>
        </ScrollView>
        {recipe ? (
          <ShareRecipeModal
            visible={shareVisible}
            onClose={() => {
              setShareVisible(false)
              setHasCopiedLink(false)
            }}
            onCopyLink={handleCopyLink}
            onSendWhatsApp={handleSendWhatsApp}
            copied={hasCopiedLink}
            recipe={{
              title: recipe.title,
              cookTime: recipe.cookTime,
              servings: recipe.servings,
              imageUrl: recipe.imageUrl,
            }}
            isLoading={isShareLoading}
          />
        ) : null}
      </SafeAreaView>
    </>
  )
}
