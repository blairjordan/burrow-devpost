import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, ImageBackground, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { createRecipeFromSnapshot, fetchSharedRecipeSnapshot } from '@/features/recipes/recipesApi'
import { Spinner } from '@/components/ui/Spinner'
import { createErrorContext } from '@/lib/errorContext'
import { getRecipeImagePublicUrl } from '@/lib/storageUrls'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useSupabase } from '@/providers/SupabaseProvider'

export const SharedRecipeScreen = ({ shareId }: { shareId: string }) => {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { supabase, initialized, user } = useSupabase()
  const [recipe, setRecipe] = useState<Awaited<
    ReturnType<typeof fetchSharedRecipeSnapshot>
  > | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const { reportError } = useErrorReporter()

  useEffect(() => {
    if (!shareId) return
    if (!initialized) return
    let isMounted = true
    setIsLoading(true)

    const load = async () => {
      try {
        const data = await fetchSharedRecipeSnapshot(supabase, shareId)
        if (!isMounted) return
        setRecipe(data)
      } catch (error) {
        reportError({
          code: 'shared_recipe_load_failed',
          cause: error,
          context: createErrorContext({
            feature: 'recipes',
            screen: 'SharedRecipeScreen',
            action: 'load',
            extras: { shareId },
          }),
        })
        if (!isMounted) return
        setRecipe(null)
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    load()
    return () => {
      isMounted = false
    }
  }, [shareId, initialized, reportError, supabase])

  const handleSaveToRecipes = async () => {
    if (!recipe) return
    if (isSaving) return

    if (!user?.id) {
      reportError({
        code: 'auth_required',
        context: createErrorContext({
          feature: 'recipes',
          screen: 'SharedRecipeScreen',
          action: 'save_to_recipes',
          extras: { shareId },
        }),
      })
      return
    }

    setIsSaving(true)
    try {
      const importedRecipeId = await createRecipeFromSnapshot(supabase, {
        ownerId: user.id,
        snapshot: recipe,
      })
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {})
      router.replace({ pathname: '/recipe/[id]', params: { id: importedRecipeId, imported: '1' } })
    } catch (error) {
      reportError({
        code: 'shared_recipe_import_failed',
        cause: error,
        context: createErrorContext({
          feature: 'recipes',
          screen: 'SharedRecipeScreen',
          action: 'save_to_recipes',
          extras: { shareId, sourceRecipeId: recipe.id },
        }),
      })
    } finally {
      setIsSaving(false)
    }
  }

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
        </View>
      </SafeAreaView>
    )
  }

  const cookTimeLabel = recipe?.cook_time?.trim() ?? ''
  const servingsLabel = recipe?.servings?.trim() ?? ''
  const imageUrl = recipe?.image_path
    ? (getRecipeImagePublicUrl(supabase, recipe.image_path) ?? '')
    : ''

  const saveButton = (
    <Pressable
      onPress={handleSaveToRecipes}
      disabled={isSaving}
      className={`rounded-full bg-white/95 px-4 py-2 ${isSaving ? 'opacity-70' : ''}`}
    >
      <View className="flex-row items-center">
        {isSaving ? (
          <ActivityIndicator size="small" color="#B84B30" />
        ) : (
          <Ionicons name="bookmark-outline" size={16} color="#B84B30" />
        )}
        <Text className="ml-2 text-xs font-semibold text-[#B84B30]">
          {isSaving ? 'Saving...' : 'Save to recipes'}
        </Text>
      </View>
    </Pressable>
  )

  return (
    <SafeAreaView className="flex-1 bg-[#F0F0F0]" edges={['bottom']}>
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
        {imageUrl ? (
          <ImageBackground source={{ uri: imageUrl }} style={{ height: 260 }}>
            <View className="flex-1 justify-start px-5" style={{ paddingTop: insets.top + 12 }}>
              <View className="items-end">{saveButton}</View>
            </View>
          </ImageBackground>
        ) : (
          <View
            className="h-[260px] justify-start bg-[#E6D6C7] px-5"
            style={{ paddingTop: insets.top + 12 }}
          >
            <View className="items-end">{saveButton}</View>
          </View>
        )}

        <View className="px-5 pt-5">
          <View className="self-start rounded-full bg-[#B84B30] px-3 py-1">
            <Text className="text-xs font-semibold text-[#FFFAEB]">{recipe?.category}</Text>
          </View>
          <Text className="mt-3 text-2xl font-semibold text-[#3B2A26]">{recipe?.title}</Text>
          {recipe?.description ? (
            <Text className="mt-2 text-sm text-[#9F8B86]">{recipe.description}</Text>
          ) : null}

          {cookTimeLabel || servingsLabel ? (
            <View className="mt-4 flex-row items-center">
              {cookTimeLabel ? (
                <View className="flex-row items-center">
                  <Text className="text-sm text-[#9F8B86]">Cook time</Text>
                  <Text className="ml-2 text-sm font-semibold text-[#3B2A26]">{cookTimeLabel}</Text>
                </View>
              ) : null}
              {servingsLabel ? (
                <View className={`${cookTimeLabel ? 'ml-4 ' : ''}flex-row items-center`}>
                  <Text className="text-sm text-[#9F8B86]">Servings</Text>
                  <Text className="ml-2 text-sm font-semibold text-[#3B2A26]">{servingsLabel}</Text>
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
                <Text className="text-xs font-medium text-[#9F8B86]">{tag}</Text>
              </View>
            ))}
          </View>

          <View className="mt-6">
            <Text className="text-lg font-semibold text-[#3B2A26]">Ingredients</Text>
            <View className="mt-3">
              {(recipe?.ingredients || []).map((ingredient) => (
                <View
                  key={`${recipe?.id}-${ingredient}`}
                  className="mb-3 flex-row items-center rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-3"
                >
                  <View className="mr-3 h-2 w-2 rounded-full bg-[#B84B30]" />
                  <Text className="text-base text-[#3B2A26]">{ingredient}</Text>
                </View>
              ))}
            </View>
          </View>

          <View className="mt-8">
            <Text className="text-lg font-semibold text-[#3B2A26]">Instructions</Text>
            <View className="mt-3">
              {(recipe?.steps || []).map((step, index) => (
                <View
                  key={`${recipe?.id}-step-${index}`}
                  className="mb-3 rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-4"
                >
                  <View className="flex-row items-start">
                    <View className="mr-3 h-8 w-8 items-center justify-center rounded-full bg-[#B84B30]">
                      <Text className="text-xs font-semibold text-[#FFFAEB]">{index + 1}</Text>
                    </View>
                    <Text className="flex-1 text-base text-[#3B2A26]">{step}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
