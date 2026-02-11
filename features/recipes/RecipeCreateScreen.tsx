import { useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import * as Haptics from 'expo-haptics'

import { useSupabase } from '@/providers/SupabaseProvider'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { prepareImageUpload } from '@/lib/imageProcessing'
import { createErrorContext } from '@/lib/errorContext'
import { createRecipe } from '@/features/recipes/recipesApi'
import {
  type RecipeFormSubmit,
  type RecipeFormValues,
  RecipeForm,
} from '@/features/recipes/components/RecipeForm'

export const RecipeCreateScreen = () => {
  const router = useRouter()
  const { supabase, user } = useSupabase()
  const { reportError } = useErrorReporter()
  const [isSaving, setIsSaving] = useState(false)

  const initialValues = useMemo<RecipeFormValues>(
    () => ({
      title: '',
      description: '',
      cookTime: '',
      servings: '',
      tags: [],
      ingredients: [''],
      instructions: [''],
      imagePath: null,
      imageUrl: '',
    }),
    [],
  )

  const handleSave = async (values: RecipeFormSubmit) => {
    if (!user) {
      reportError({
        code: 'auth_required',
        cause: null,
        context: createErrorContext({
          feature: 'recipes',
          screen: 'RecipeCreateScreen',
          action: 'save',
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
        const path = `recipes/manual/${user.id}/${Date.now()}-${Math.random()
          .toString(36)
          .slice(2)}.${extension}`

        const { error: uploadError } = await supabase.storage
          .from('recipes')
          .upload(path, bytes, { contentType, upsert: false })
        if (uploadError) throw uploadError

        nextImagePath = path
      }

      const recipeId = await createRecipe(supabase, {
        ownerId: user.id,
        title: values.title,
        description: values.description,
        cookTime: values.cookTime,
        servings: values.servings,
        tags: values.tags,
        ingredients: values.ingredients,
        instructions: values.instructions,
        imagePath: values.imageDraft ? nextImagePath : undefined,
      })

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {})
      router.replace(`/recipe/${recipeId}`)
    } catch (error) {
      reportError({
        code: 'recipe_create_failed',
        cause: error,
        context: createErrorContext({
          feature: 'recipes',
          screen: 'RecipeCreateScreen',
          action: 'save',
        }),
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <RecipeForm
      initialKey="new"
      initialValues={initialValues}
      isSaving={isSaving}
      screenTitle="New Recipe"
      submitLabel="Create recipe"
      onCancel={() => router.back()}
      onSubmit={handleSave}
      onImageError={(error) =>
        reportError({
          code: 'recipe_edit_image_failed',
          cause: error,
          context: createErrorContext({
            feature: 'recipes',
            screen: 'RecipeCreateScreen',
            action: 'select_image',
          }),
        })
      }
    />
  )
}
