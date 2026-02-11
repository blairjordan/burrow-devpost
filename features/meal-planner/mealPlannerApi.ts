import { SupabaseClient } from '@supabase/supabase-js'

import { Database } from '@/types/database'

const getPublicUrl = (client: SupabaseClient<Database>, path?: string | null) => {
  if (!path) return ''
  return client.storage.from('recipes').getPublicUrl(path).data.publicUrl
}

// TODO: type these in our API by generating from the DB schema
// When we do so, we should add 'snack' (frontend uses 'snack' instead of 'side')
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'side'

export type MealPlanItem = {
  id: string
  date: string
  mealType: MealType
  recipe: {
    id: string
    title: string
    cookTime: string
    imageUrl: string
    tags: string[]
  }
}

export type MealPlan = {
  id: string
  weekStart: string
  items: MealPlanItem[]
}

export const getWeekStart = (date: Date): Date => {
  const d = new Date(date)
  const day = d.getDay()
  d.setDate(d.getDate() - day)
  d.setHours(0, 0, 0, 0)
  return d
}

export const formatWeekRange = (weekStart: Date): string => {
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekEnd.getDate() + 6)
  const startMonth = weekStart.toLocaleDateString('en-US', { month: 'short' })
  const endMonth = weekEnd.toLocaleDateString('en-US', { month: 'short' })
  const startDay = weekStart.getDate()
  const endDay = weekEnd.getDate()
  if (startMonth === endMonth) {
    return `${startMonth} ${startDay}-${endDay}`
  }
  return `${startMonth} ${startDay} - ${endMonth} ${endDay}`
}

export const formatDateKey = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const getWeekDates = (weekStart: Date): Date[] => {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart)
    d.setDate(d.getDate() + i)
    return d
  })
}

export const fetchMealPlan = async (
  client: SupabaseClient<Database>,
  profileId: string,
  weekStart: string,
): Promise<MealPlan | null> => {
  const { data: plan, error: planError } = await client
    .from('meal_plans')
    .select('id, week_start')
    .eq('profile_id', profileId)
    .eq('week_start', weekStart)
    .maybeSingle()

  if (planError) throw planError
  if (!plan) return null

  const { data: items, error: itemsError } = await client
    .from('meal_plan_items')
    .select(
      `
      id,
      meal_date,
      meal_type,
      recipe:recipes(
        id,
        title,
        cook_time,
        image_path,
        recipe_tags(label)
      )
    `,
    )
    .eq('meal_plan_id', plan.id)
    .is('recipe.deleted_at', null)
    .order('meal_date', { ascending: true })
    .order('meal_type', { ascending: true })

  if (itemsError) throw itemsError

  return {
    id: plan.id,
    weekStart: plan.week_start,
    items: (items || []).map((item) => ({
      id: item.id,
      date: item.meal_date,
      mealType: item.meal_type as MealType,
      recipe: {
        id: item.recipe?.id ?? '',
        title: item.recipe?.title ?? '',
        cookTime: item.recipe?.cook_time ?? '',
        imageUrl: getPublicUrl(client, item.recipe?.image_path),
        tags: (item.recipe?.recipe_tags || []).map((t) => t.label),
      },
    })),
  }
}

export const fetchUserRecipes = async (
  client: SupabaseClient<Database>,
  profileId: string,
): Promise<
  {
    id: string
    title: string
    description: string
    category: string
    cookTime: string
    imageUrl: string
    tags: string[]
    createdAt: string
  }[]
> => {
  const { data, error } = await client
    .from('recipes')
    .select(
      `
      id,
      title,
      description,
      cook_time,
      image_path,
      created_at,
      recipe_categories(name),
      recipe_tags(label)
    `,
    )
    .eq('owner_id', profileId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })

  if (error) throw error

  return (data || []).map((recipe) => ({
    id: recipe.id,
    title: recipe.title,
    description: recipe.description ?? '',
    category: recipe.recipe_categories?.name ?? '',
    cookTime: recipe.cook_time ?? '',
    imageUrl: getPublicUrl(client, recipe.image_path),
    tags: (recipe.recipe_tags || []).map((t) => t.label),
    createdAt: recipe.created_at,
  }))
}

export const addMealToDate = async (
  client: SupabaseClient<Database>,
  profileId: string,
  weekStart: string,
  mealDate: string,
  recipeId: string,
  mealType: MealType,
): Promise<void> => {
  let { data: plan } = await client
    .from('meal_plans')
    .select('id')
    .eq('profile_id', profileId)
    .eq('week_start', weekStart)
    .maybeSingle()

  if (!plan) {
    const { data: newPlan, error: createError } = await client
      .from('meal_plans')
      .insert({ profile_id: profileId, week_start: weekStart })
      .select('id')
      .single()

    if (createError) throw createError
    plan = newPlan
  }

  // Sides can have multiple per day, so always insert
  if (mealType === 'side') {
    const { error: itemError } = await client.from('meal_plan_items').insert({
      meal_plan_id: plan.id,
      recipe_id: recipeId,
      meal_date: mealDate,
      meal_type: mealType,
    })
    if (itemError) throw itemError
    return
  }

  // Main meals (breakfast/lunch/dinner) - check if exists, then update or insert
  const { data: existing } = await client
    .from('meal_plan_items')
    .select('id')
    .eq('meal_plan_id', plan.id)
    .eq('meal_date', mealDate)
    .eq('meal_type', mealType)
    .maybeSingle()

  if (existing) {
    const { error: updateError } = await client
      .from('meal_plan_items')
      .update({ recipe_id: recipeId })
      .eq('id', existing.id)
    if (updateError) throw updateError
  } else {
    const { error: insertError } = await client.from('meal_plan_items').insert({
      meal_plan_id: plan.id,
      recipe_id: recipeId,
      meal_date: mealDate,
      meal_type: mealType,
    })
    if (insertError) throw insertError
  }
}

export const removeMealFromDate = async (
  client: SupabaseClient<Database>,
  mealPlanId: string,
  mealDate: string,
  mealType: MealType,
): Promise<void> => {
  const { error } = await client
    .from('meal_plan_items')
    .delete()
    .eq('meal_plan_id', mealPlanId)
    .eq('meal_date', mealDate)
    .eq('meal_type', mealType)

  if (error) throw error
}

export const removeMealPlanItem = async (
  client: SupabaseClient<Database>,
  itemId: string,
): Promise<void> => {
  const { error } = await client.from('meal_plan_items').delete().eq('id', itemId)

  if (error) throw error
}

export const getMonthDateRange = (year: number, month: number): { start: string; end: string } => {
  const start = new Date(year, month, 1)
  const end = new Date(year, month + 1, 0) // Last day of month
  return {
    start: formatDateKey(start),
    end: formatDateKey(end),
  }
}

export const clearMealsForWeek = async (
  client: SupabaseClient<Database>,
  mealPlanId: string,
): Promise<void> => {
  const { error } = await client.from('meal_plan_items').delete().eq('meal_plan_id', mealPlanId)

  if (error) throw error
}

export const clearMealsForMonth = async (
  client: SupabaseClient<Database>,
  profileId: string,
  year: number,
  month: number,
): Promise<void> => {
  const { start, end } = getMonthDateRange(year, month)

  // Get all meal plans for this user
  const { data: plans, error: plansError } = await client
    .from('meal_plans')
    .select('id')
    .eq('profile_id', profileId)

  if (plansError) throw plansError
  if (!plans || plans.length === 0) return

  const planIds = plans.map((p) => p.id)

  // Delete all meal items within the date range across all plans
  const { error } = await client
    .from('meal_plan_items')
    .delete()
    .in('meal_plan_id', planIds)
    .gte('meal_date', start)
    .lte('meal_date', end)

  if (error) throw error
}
