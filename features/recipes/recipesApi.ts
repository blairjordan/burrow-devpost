import { SupabaseClient } from '@supabase/supabase-js'

import { Database } from '@/types/database'
import type { SharedRecipeSnapshot } from '@/types/sharedRecipeSnapshot'
import { getCategoryImagePublicUrl, getRecipeImagePublicUrl } from '@/lib/storageUrls'

const getCategoryImageUrl = (
  client: SupabaseClient<Database>,
  options: { path?: string | null; slug: string },
) => getCategoryImagePublicUrl(client, options.path, options.slug) ?? ''

export const fetchRecipeCategories = async (client: SupabaseClient<Database>) => {
  const { data: categories, error: categoriesError } = await client
    .from('recipe_categories')
    .select('id, slug, name, image_path')
    .order('name', { ascending: true })

  if (categoriesError) throw categoriesError

  return categories.map((category) => ({
    id: category.id,
    slug: category.slug,
    label: category.name,
    imageUrl: getCategoryImageUrl(client, {
      path: category.image_path,
      slug: category.slug,
    }),
  }))
}

export const fetchCategoryRecipeIndex = async (
  client: SupabaseClient<Database>,
  options?: { profileId?: string | null },
) => {
  const { data: categories, error: categoriesError } = await client
    .from('recipe_categories')
    .select('id, name')

  if (categoriesError) throw categoriesError

  const categoryNameMap = new Map(categories.map((category) => [category.id, category.name]))

  const { data: recipes, error: recipesError } = await client
    .from('recipes')
    .select('id, title, description, category_id, created_at, recipe_tags(label)')
    .is('deleted_at', null)

  if (recipesError) throw recipesError

  const recipeIds = recipes.map((recipe) => recipe.id)
  const favoriteIds = options?.profileId
    ? await fetchFavoriteRecipeIds(client, {
        profileId: options.profileId,
        recipeIds,
      })
    : new Set<string>()

  return recipes.map((recipe) => ({
    id: recipe.id,
    title: recipe.title,
    description: recipe.description ?? '',
    categoryId: recipe.category_id,
    category: categoryNameMap.get(recipe.category_id ?? '') ?? '',
    tags: (recipe.recipe_tags || []).map((tag) => tag.label),
    createdAt: recipe.created_at,
    isFavorite: favoriteIds.has(recipe.id),
  }))
}

const fetchFavoriteRecipeIds = async (
  client: SupabaseClient<Database>,
  options: { profileId: string; recipeIds: string[] },
) => {
  if (!options.recipeIds.length) return new Set<string>()
  const { data, error } = await client
    .from('recipe_favorites')
    .select('recipe_id')
    .eq('profile_id', options.profileId)
    .in('recipe_id', options.recipeIds)

  if (error) throw error
  return new Set((data ?? []).map((row) => row.recipe_id))
}

export const fetchRecentlyAdded = async (
  client: SupabaseClient<Database>,
  options: { limit: number; offset: number; profileId?: string | null },
) => {
  const { limit, offset } = options
  const { data, error } = await client
    .from('recipes')
    .select('id, title, image_path, created_at, recipe_categories(name), recipe_tags(label)')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (error) throw error

  const recipeIds = data.map((recipe) => recipe.id)
  const favoriteIds = options.profileId
    ? await fetchFavoriteRecipeIds(client, {
        profileId: options.profileId,
        recipeIds,
      })
    : new Set<string>()

  return data.map((recipe) => ({
    id: recipe.id,
    title: recipe.title,
    category: recipe.recipe_categories?.name ?? '',
    tags: (recipe.recipe_tags || []).map((tag) => tag.label),
    imageUrl: getRecipeImagePublicUrl(client, recipe.image_path) ?? '',
    isFavorite: favoriteIds.has(recipe.id),
    createdAt: recipe.created_at,
  }))
}

export const fetchCategoryBySlug = async (client: SupabaseClient<Database>, slug: string) => {
  const { data, error } = await client
    .from('recipe_categories')
    .select('id, name')
    .eq('slug', slug)
    .single()

  if (error) throw error
  return data
}

export const fetchCategoryIdByName = async (client: SupabaseClient<Database>, name: string) => {
  const trimmed = name.trim()
  if (!trimmed) return null
  const { data, error } = await client
    .from('recipe_categories')
    .select('id')
    .eq('name', trimmed)
    .maybeSingle()

  if (error) throw error
  return data?.id ?? null
}

export const fetchRecipesByCategory = async (
  client: SupabaseClient<Database>,
  categoryId: string,
  options?: { profileId?: string | null; limit?: number; offset?: number },
) => {
  const query = client
    .from('recipes')
    .select(
      'id, title, description, cook_time, servings, image_path, created_at, recipe_tags(label)',
    )
    .eq('category_id', categoryId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })

  if (typeof options?.offset === 'number' && typeof options?.limit === 'number') {
    query.range(options.offset, options.offset + options.limit - 1)
  }

  const { data, error } = await query
  if (error) throw error

  const recipeIds = data.map((recipe) => recipe.id)
  const favoriteIds = options?.profileId
    ? await fetchFavoriteRecipeIds(client, { profileId: options.profileId, recipeIds })
    : new Set<string>()

  return data.map((recipe) => ({
    id: recipe.id,
    title: recipe.title,
    description: recipe.description ?? '',
    category: '',
    cookTime: recipe.cook_time ?? '',
    servings: recipe.servings ?? '',
    tags: (recipe.recipe_tags || []).map((tag) => tag.label),
    imageUrl: getRecipeImagePublicUrl(client, recipe.image_path) ?? '',
    createdAt: recipe.created_at,
    isFavorite: favoriteIds.has(recipe.id),
  }))
}

export const fetchRecipeById = async (client: SupabaseClient<Database>, id: string) => {
  const { data, error } = await client
    .from('recipes')
    .select(
      `
      id,
      title,
      description,
      cook_time,
      servings,
      hero_image_status,
      image_path,
      category_id,
      recipe_categories(name),
      recipe_tags(label),
      recipe_ingredients(position, body),
      recipe_steps(position, body)
    `,
    )
    .eq('id', id)
    .is('deleted_at', null)
    .single()

  if (error) throw error

  const ingredients = (data.recipe_ingredients || [])
    .sort((a, b) => a.position - b.position)
    .map((item) => item.body)
  const instructions = (data.recipe_steps || [])
    .sort((a, b) => a.position - b.position)
    .map((item) => item.body)

  return {
    id: data.id,
    title: data.title,
    description: data.description ?? '',
    category: data.recipe_categories?.name ?? '',
    categoryId: data.category_id,
    cookTime: data.cook_time ?? '',
    servings: data.servings ?? '',
    tags: (data.recipe_tags || []).map((tag) => tag.label),
    ingredients,
    instructions,
    imagePath: data.image_path,
    heroImageStatus: data.hero_image_status,
    imageUrl: getRecipeImagePublicUrl(client, data.image_path) ?? '',
  }
}

const TAG_LENGTH_LIMIT = 30
const MAX_STEP_COUNT = 100

const normalizeText = (value: string) => {
  const trimmed = value.trim()
  return trimmed.length ? trimmed : null
}

export const updateRecipe = async (
  client: SupabaseClient<Database>,
  {
    id,
    title,
    description,
    cookTime,
    servings,
    tags,
    ingredients,
    instructions,
    imagePath,
    categoryId,
  }: {
    id: string
    title: string
    description: string
    cookTime: string
    servings: string
    tags: string[]
    ingredients: string[]
    instructions: string[]
    imagePath?: string | null
    categoryId?: string | null
  },
) => {
  const trimmedTitle = title.trim()
  const cleanedTags = Array.from(
    new Set(tags.map((tag) => tag.trim().slice(0, TAG_LENGTH_LIMIT)).filter((tag) => tag.length)),
  )
  const cleanedIngredients = ingredients
    .map((ingredient) => ingredient.trim())
    .filter((ingredient) => ingredient.length)
  const cleanedInstructions = instructions
    .map((instruction) => instruction.trim())
    .filter((instruction) => instruction.length)
    .slice(0, MAX_STEP_COUNT)

  const recipeUpdates = {
    title: trimmedTitle,
    description: normalizeText(description),
    cook_time: normalizeText(cookTime),
    servings: normalizeText(servings),
    ...(imagePath === undefined ? {} : { image_path: imagePath }),
    ...(categoryId === undefined ? {} : { category_id: categoryId }),
  }

  const { error: updateError } = await client.from('recipes').update(recipeUpdates).eq('id', id)

  if (updateError) throw new Error('Unable to save changes.')

  const { error: deleteTagsError } = await client.from('recipe_tags').delete().eq('recipe_id', id)
  if (deleteTagsError) throw new Error('Unable to save changes.')

  if (cleanedTags.length) {
    const { error: insertTagsError } = await client.from('recipe_tags').insert(
      cleanedTags.map((label) => ({
        recipe_id: id,
        label,
      })),
    )
    if (insertTagsError) throw new Error('Unable to save changes.')
  }

  const { error: deleteIngredientsError } = await client
    .from('recipe_ingredients')
    .delete()
    .eq('recipe_id', id)
  if (deleteIngredientsError) throw new Error('Unable to save changes.')

  if (cleanedIngredients.length) {
    const { error: insertIngredientsError } = await client.from('recipe_ingredients').insert(
      cleanedIngredients.map((body, index) => ({
        recipe_id: id,
        position: index + 1,
        body,
      })),
    )
    if (insertIngredientsError) throw new Error('Unable to save changes.')
  }

  const { error: deleteStepsError } = await client.from('recipe_steps').delete().eq('recipe_id', id)
  if (deleteStepsError) throw new Error('Unable to save changes.')

  if (cleanedInstructions.length) {
    const { error: insertStepsError } = await client.from('recipe_steps').insert(
      cleanedInstructions.map((body, index) => ({
        recipe_id: id,
        position: index + 1,
        body,
      })),
    )
    if (insertStepsError) throw new Error('Unable to save changes.')
  }
}

export const softDeleteRecipe = async (client: SupabaseClient<Database>, id: string) => {
  const { error } = await client
    .from('recipes')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error('Unable to delete recipe.')
}

export const createRecipe = async (
  client: SupabaseClient<Database>,
  {
    ownerId,
    title,
    description,
    cookTime,
    servings,
    tags,
    ingredients,
    instructions,
    imagePath,
    categoryId,
  }: {
    ownerId: string
    title: string
    description: string
    cookTime: string
    servings: string
    tags: string[]
    ingredients: string[]
    instructions: string[]
    imagePath?: string | null
    categoryId?: string | null
  },
) => {
  const trimmedTitle = title.trim()
  const cleanedTags = Array.from(
    new Set(tags.map((tag) => tag.trim().slice(0, TAG_LENGTH_LIMIT)).filter((tag) => tag.length)),
  )
  const cleanedIngredients = ingredients
    .map((ingredient) => ingredient.trim())
    .filter((ingredient) => ingredient.length)
  const cleanedInstructions = instructions
    .map((instruction) => instruction.trim())
    .filter((instruction) => instruction.length)
    .slice(0, MAX_STEP_COUNT)

  const { data: recipe, error: recipeError } = await client
    .from('recipes')
    .insert({
      owner_id: ownerId,
      title: trimmedTitle,
      description: normalizeText(description),
      cook_time: normalizeText(cookTime),
      servings: normalizeText(servings),
      image_path: imagePath ?? null,
      ...(categoryId ? { category_id: categoryId } : {}),
    })
    .select('id')
    .single()

  if (recipeError) throw recipeError
  const recipeId = recipe.id

  if (cleanedTags.length) {
    const { error: insertTagsError } = await client.from('recipe_tags').insert(
      cleanedTags.map((label) => ({
        recipe_id: recipeId,
        label,
      })),
    )
    if (insertTagsError) throw new Error('Unable to save changes.')
  }

  if (cleanedIngredients.length) {
    const { error: insertIngredientsError } = await client.from('recipe_ingredients').insert(
      cleanedIngredients.map((body, index) => ({
        recipe_id: recipeId,
        position: index + 1,
        body,
      })),
    )
    if (insertIngredientsError) throw new Error('Unable to save changes.')
  }

  if (cleanedInstructions.length) {
    const { error: insertStepsError } = await client.from('recipe_steps').insert(
      cleanedInstructions.map((body, index) => ({
        recipe_id: recipeId,
        position: index + 1,
        body,
      })),
    )
    if (insertStepsError) throw new Error('Unable to save changes.')
  }

  return recipeId
}

export const createRecipeFromSnapshot = async (
  client: SupabaseClient<Database>,
  options: {
    ownerId: string
    snapshot: SharedRecipeSnapshot
    imagePathOverride?: string | null
  },
) => {
  const { ownerId, snapshot, imagePathOverride } = options
  const categoryId = await fetchCategoryIdByName(client, snapshot.category)

  return createRecipe(client, {
    ownerId,
    title: snapshot.title,
    description: snapshot.description,
    cookTime: snapshot.cook_time,
    servings: snapshot.servings,
    tags: snapshot.tags,
    ingredients: snapshot.ingredients,
    instructions: snapshot.steps,
    imagePath: imagePathOverride ?? snapshot.image_path,
    categoryId,
  })
}

export const fetchRecipeFavorite = async (
  client: SupabaseClient<Database>,
  profileId: string,
  recipeId: string,
) => {
  const { data, error } = await client
    .from('recipe_favorites')
    .select('id')
    .eq('profile_id', profileId)
    .eq('recipe_id', recipeId)
    .maybeSingle()

  if (error) throw error
  return Boolean(data?.id)
}

export const addRecipeFavorite = async (
  client: SupabaseClient<Database>,
  profileId: string,
  recipeId: string,
) => {
  const { error } = await client
    .from('recipe_favorites')
    .insert({ profile_id: profileId, recipe_id: recipeId })

  if (error) throw error
}

export const removeRecipeFavorite = async (
  client: SupabaseClient<Database>,
  profileId: string,
  recipeId: string,
) => {
  const { error } = await client
    .from('recipe_favorites')
    .delete()
    .eq('profile_id', profileId)
    .eq('recipe_id', recipeId)

  if (error) throw error
}

export const createRecipeShareSnapshot = async (
  client: SupabaseClient<Database>,
  recipeId: string,
) => {
  const { data, error } = await client.rpc('create_recipe_share_snapshot', {
    recipe_id: recipeId,
  })

  if (error) throw error
  return data
}

const toStringArray = (value: unknown) =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : []

const deserializeSharedRecipeSnapshot = (rawSnapshot: unknown): SharedRecipeSnapshot => {
  if (!rawSnapshot || typeof rawSnapshot !== 'object') throw new Error('Shared recipe not found')
  const snapshot = rawSnapshot as Record<string, unknown>
  const id = typeof snapshot.id === 'string' ? snapshot.id : ''
  const title = typeof snapshot.title === 'string' ? snapshot.title : ''

  if (!id || !title) throw new Error('Shared recipe not found')

  return {
    id,
    title,
    description: typeof snapshot.description === 'string' ? snapshot.description : '',
    cook_time: typeof snapshot.cook_time === 'string' ? snapshot.cook_time : '',
    servings: typeof snapshot.servings === 'string' ? snapshot.servings : '',
    image_path: typeof snapshot.image_path === 'string' ? snapshot.image_path : null,
    category: typeof snapshot.category === 'string' ? snapshot.category : '',
    tags: toStringArray(snapshot.tags),
    ingredients: toStringArray(snapshot.ingredients),
    steps: toStringArray(snapshot.steps),
  }
}

export const fetchSharedRecipeSnapshot = async (
  client: SupabaseClient<Database>,
  shareSlug: string,
) => {
  const { data, error } = await client.rpc('get_recipe_share_snapshot', {
    share_slug: shareSlug,
  })

  if (error) throw error
  if (!data) throw new Error('Shared recipe not found')

  return deserializeSharedRecipeSnapshot(data)
}

export const fetchSharedRecipeBySlug = async (
  client: SupabaseClient<Database>,
  shareSlug: string,
) => {
  const data = await fetchSharedRecipeSnapshot(client, shareSlug)
  return {
    id: data.id,
    title: data.title,
    description: data.description,
    category: data.category,
    cookTime: data.cook_time,
    servings: data.servings,
    tags: data.tags,
    ingredients: data.ingredients,
    instructions: data.steps,
    imageUrl: getRecipeImagePublicUrl(client, data.image_path) ?? '',
  }
}
