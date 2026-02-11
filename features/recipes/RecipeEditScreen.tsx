import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { Alert, Platform, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'

import { Spinner } from '@/components/ui/Spinner'
import { useSupabase } from '@/providers/SupabaseProvider'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { prepareImageUpload } from '@/lib/imageProcessing'
import { createErrorContext } from '@/lib/errorContext'
import {
  fetchRecipeById,
  fetchRecipeCategories,
  softDeleteRecipe,
  updateRecipe,
} from '@/features/recipes/recipesApi'
import {
  type RecipeCategory,
  type RecipeFormSubmit,
  type RecipeFormValues,
  RecipeForm,
} from '@/features/recipes/components/RecipeForm'

export const RecipeEditScreen = () => {
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { supabase, initialized, user } = useSupabase()
  const { reportError, reportWarning } = useErrorReporter()
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)
  const [recipe, setRecipe] = useState<RecipeFormValues | null>(null)
  const [categories, setCategories] = useState<RecipeCategory[]>([])

  useEffect(() => {
    if (!id) return
    if (!initialized) return
    let isMounted = true
    setIsLoading(true)

    const load = async () => {
      try {
        const [data, categoriesData] = await Promise.all([
          fetchRecipeById(supabase, id),
          fetchRecipeCategories(supabase),
        ])
        if (!isMounted) return
        setCategories(categoriesData)
        setRecipe({
          title: data.title,
          description: data.description,
          cookTime: data.cookTime,
          servings: data.servings,
          tags: data.tags,
          ingredients: data.ingredients.length ? data.ingredients : [''],
          instructions: data.instructions.length ? data.instructions : [''],
          imagePath: data.imagePath ?? null,
          imageUrl: data.imageUrl,
          categoryId: data.categoryId,
        })
        setLoadFailed(false)
      } catch (error) {
        if (!isMounted) return
        setLoadFailed(true)
        setRecipe(null)
        reportError({
          code: 'recipe_edit_load_failed',
          cause: error,
          context: createErrorContext({
            feature: 'recipes',
            screen: 'RecipeEditScreen',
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

  const initialValues = useMemo<RecipeFormValues>(
    () =>
      recipe ?? {
        title: '',
        description: '',
        cookTime: '',
        servings: '',
        tags: [],
        ingredients: [''],
        instructions: [''],
        imagePath: null,
        imageUrl: '',
      },
    [recipe],
  )

  const handleSave = async (values: RecipeFormSubmit) => {
    if (!id) return
    if (!user) {
      reportError({
        code: 'auth_required',
        cause: null,
        context: createErrorContext({
          feature: 'recipes',
          screen: 'RecipeEditScreen',
          action: 'save',
          extras: { recipeId: id },
        }),
      })
      return
    }
    setIsSaving(true)

    try {
      let nextImagePath: string | null | undefined
      if (values.imageDraft) {
        const { bytes, contentType, extension } = await prepareImageUpload({
          asset: values.imageDraft,
        })
        const path = `recipes/manual/${user.id}/${id}-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2)}.${extension}`

        const { error: uploadError } = await supabase.storage
          .from('recipes')
          .upload(path, bytes, { contentType, upsert: false })
        if (uploadError) throw uploadError

        nextImagePath = path
      }

      await updateRecipe(supabase, {
        id,
        title: values.title,
        description: values.description,
        cookTime: values.cookTime,
        servings: values.servings,
        tags: values.tags,
        ingredients: values.ingredients,
        instructions: values.instructions,
        imagePath: values.imageDraft ? nextImagePath : undefined,
        categoryId: values.categoryId,
      })

      if (
        values.imageDraft &&
        recipe?.imagePath &&
        nextImagePath &&
        recipe.imagePath !== nextImagePath
      ) {
        try {
          await supabase.storage.from('recipes').remove([recipe.imagePath])
        } catch (error) {
          reportWarning({
            code: 'recipe_edit_cleanup_failed',
            cause: error,
            context: createErrorContext({
              feature: 'recipes',
              screen: 'RecipeEditScreen',
              action: 'cleanup_image',
              extras: { recipeId: id },
            }),
          })
        }
      }

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {})
      router.back()
    } catch (error) {
      reportError({
        code: 'recipe_edit_save_failed',
        cause: error,
        context: createErrorContext({
          feature: 'recipes',
          screen: 'RecipeEditScreen',
          action: 'save',
          extras: { recipeId: id },
        }),
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = () => {
    if (!id || !user || isSaving || isDeleting) return

    const performDelete = async () => {
      setIsDeleting(true)
      try {
        await softDeleteRecipe(supabase, id)
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {})
        router.replace('/recipes')
      } catch (error) {
        reportError({
          code: 'recipe_delete_failed',
          cause: error,
          context: createErrorContext({
            feature: 'recipes',
            screen: 'RecipeEditScreen',
            action: 'delete',
            extras: { recipeId: id },
          }),
        })
      } finally {
        setIsDeleting(false)
      }
    }

    if (Platform.OS === 'web') {
      if (
        window.confirm('Delete recipe?\n\nThis will remove it from your library and meal plans.')
      ) {
        void performDelete()
      }
    } else {
      Alert.alert('Delete recipe?', 'This will remove it from your library and meal plans.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => void performDelete() },
      ])
    }
  }

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-[#F0F0F0]" edges={['top']}>
        <View className="flex-1 items-center justify-center">
          <Spinner />
        </View>
      </SafeAreaView>
    )
  }

  if (!id) {
    return (
      <SafeAreaView className="flex-1 bg-[#F0F0F0]" edges={['top']}>
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-base font-semibold text-[#3B2A26]">Recipe not found.</Text>
          <Pressable
            onPress={() => router.back()}
            className="mt-4 rounded-full border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-2"
          >
            <Text className="text-xs font-medium text-[#B84B30]">Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    )
  }

  if (loadFailed) {
    return (
      <SafeAreaView className="flex-1 bg-[#F0F0F0]" edges={['top']}>
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-base font-semibold text-[#3B2A26]">Unable to load recipe.</Text>
          <Pressable
            onPress={() => router.back()}
            className="mt-4 rounded-full border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-2"
          >
            <Text className="text-xs font-medium text-[#B84B30]">Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    )
  }

  if (!recipe) {
    return (
      <SafeAreaView className="flex-1 bg-[#F0F0F0]" edges={['top']}>
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-base font-semibold text-[#3B2A26]">Recipe not found.</Text>
          <Pressable
            onPress={() => router.back()}
            className="mt-4 rounded-full border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-2"
          >
            <Text className="text-xs font-medium text-[#B84B30]">Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <RecipeForm
      initialKey={id}
      initialValues={initialValues}
      isSaving={isSaving}
      screenTitle="Edit Recipe"
      submitLabel="Save changes"
      onCancel={() => router.back()}
      onSubmit={handleSave}
      onDelete={handleDelete}
      isDeleting={isDeleting}
      categories={categories}
      onImageError={(error) =>
        reportError({
          code: 'recipe_edit_image_failed',
          cause: error,
          context: createErrorContext({
            feature: 'recipes',
            screen: 'RecipeEditScreen',
            action: 'select_image',
            extras: { recipeId: id },
          }),
        })
      }
    />
  )
}
