import { SupabaseClient } from '@supabase/supabase-js'

import { Database } from '@/types/database'
import { formatDateKey } from '../meal-planner/mealPlannerApi'
import type { RecipeCrcData } from './shoppingListStorage'
import {
  CATEGORY_KEYWORDS,
  CATEGORY_ORDER,
  FRACTION_MAP,
  INGREDIENT_CUP_TO_GRAMS,
  INGREDIENT_VARIATIONS,
  SPACING_NORMALIZATIONS,
  UNIT_CONVERSIONS,
} from './shoppingListConstants'

export type IngredientCategory =
  | 'Produce'
  | 'Meat & Seafood'
  | 'Dairy & Refrigerated'
  | 'Bakery'
  | 'Pantry Staples'
  | 'Frozen Foods'
  | 'Snacks'
  | 'Beverages'
  | 'Other'

export type IngredientConversionDetail = {
  original: string
  parsed: {
    amount: number
    unit: string
    name: string
  }
  converted: {
    amount: number
    unit: string
  }
}

export type IngredientItem = {
  name: string
  totalAmount: string
  recipeCount: number
  category: IngredientCategory
  originalIngredients: string[] // Original ingredient text from recipes
  conversionDetails?: IngredientConversionDetail[] // Detailed conversion info for debugging
}

export type CategorizedIngredients = {
  category: IngredientCategory
  items: IngredientItem[]
}

type ParsedIngredient = {
  amount: number
  unit: string
  name: string
  originalText: string
}

const parseIngredient = (ingredientText: string): ParsedIngredient => {
  let text = ingredientText.trim()

  // Convert Unicode fractions to decimal or slash notation
  text = normalizeUnicodeFractions(text)

  // Try to match patterns like "300g sugar" or "2 cups flour" or "1 cup of sugar"
  // Pattern 1: amount + unit (with optional space) + optional "of" + ingredient
  const unitPattern =
    /^([\d.\/\s]+)\s*(g|grams?|kg|kilograms?|ml|milliliters?|l|liters?|cups?|tbsp|tablespoons?|tsp|teaspoons?|oz|ounces?|lb|pounds?|fl\s*oz|fluid\s+ounces?)\s+(?:of\s+)?(.+)$/i
  const noUnitPattern = /^([\d.\/\s]+)\s+(.+)$/

  // Try with unit first
  let match = text.match(unitPattern)
  if (match) {
    return {
      amount: parseAmount(match[1]),
      unit: match[2].toLowerCase().trim(),
      name: normalizeName(match[3]),
      originalText: text,
    }
  }

  // Try without unit
  match = text.match(noUnitPattern)
  if (match) {
    return {
      amount: parseAmount(match[1]),
      unit: '',
      name: normalizeName(match[2]),
      originalText: text,
    }
  }

  // If no pattern matches, treat it as a countable item
  return {
    amount: 1,
    unit: '',
    name: normalizeName(text),
    originalText: text,
  }
}

const normalizeUnicodeFractions = (text: string): string => {
  let result = text
  for (const [unicode, fraction] of Object.entries(FRACTION_MAP)) {
    result = result.replace(new RegExp(unicode, 'g'), fraction)
  }
  return result
}

const parseAmount = (amountStr: string): number => {
  const str = amountStr.trim()

  // Handle mixed numbers like "1 1/2" or "2 3/4"
  const mixedMatch = str.match(/^(\d+)\s+(\d+)\/(\d+)$/)
  if (mixedMatch) {
    const whole = parseFloat(mixedMatch[1])
    const numerator = parseFloat(mixedMatch[2])
    const denominator = parseFloat(mixedMatch[3])
    return whole + numerator / denominator
  }

  // Handle simple fractions like "1/2"
  if (str.includes('/')) {
    const [num, denom] = str.split('/').map((s) => parseFloat(s))
    return num / denom
  }

  return parseFloat(str)
}

const normalizeName = (name: string): string => {
  // Remove parenthetical descriptions and normalize
  let normalized = name
    .replace(/\([^)]*\)/g, '')
    .trim()
    .toLowerCase()

  // Remove leading "of" (from patterns like "1 cup of flour")
  normalized = normalized.replace(/^of\s+/, '')

  // Remove trailing descriptors that don't add value (after comma or at end)
  normalized = normalized.replace(
    /,\s*(fresh|dried|chopped|sliced|diced|minced|grated|shredded|crushed|ground|whole|large|small|medium|for thickening|to taste|optional).*$/i,
    '',
  )

  // Remove descriptors that appear before the main ingredient
  normalized = normalized.replace(
    /^(fresh|dried|chopped|sliced|diced|minced|grated|shredded|crushed|ground|whole|large|small|medium)\s+/i,
    '',
  )

  // Normalize spacing in compound ingredient names (remove spaces for consistency)
  // This handles cases like "corn starch" vs "cornstarch"
  // Apply spacing normalizations
  for (const [spaced, nospace] of Object.entries(SPACING_NORMALIZATIONS)) {
    if (normalized.includes(spaced)) {
      normalized = normalized.replace(spaced, nospace)
    }
  }

  // Normalize common ingredient variations
  // Check if we have a variation match
  for (const [variation, canonical] of Object.entries(INGREDIENT_VARIATIONS)) {
    if (normalized === variation || normalized.includes(variation)) {
      return canonical
    }
  }

  return normalized.trim()
}

// Check if an ingredient should use volume (ml/L) vs weight (g/kg)
const shouldUseVolume = (category: IngredientCategory): boolean => {
  return category === 'Beverages'
}

const convertToBaseUnit = (
  amount: number,
  unit: string,
  category: IngredientCategory,
  ingredientName: string,
): { amount: number; unit: string } => {
  const unitLower = unit.toLowerCase()
  const conversion = UNIT_CONVERSIONS[unitLower]

  if (conversion) {
    const baseUnit = conversion.base
    const convertedAmount = amount * conversion.factor

    // Special handling for cups: check if we have an ingredient-specific conversion
    if ((unitLower === 'cup' || unitLower === 'cups') && !shouldUseVolume(category)) {
      // Look for ingredient-specific cup-to-gram conversion
      const gramPerCup = INGREDIENT_CUP_TO_GRAMS[ingredientName.toLowerCase()]
      if (gramPerCup) {
        return {
          amount: amount * gramPerCup,
          unit: 'g',
        }
      }
    }

    // If the ingredient should use volume but we got weight, or vice versa,
    // we need to convert intelligently
    if (baseUnit === 'ml' && !shouldUseVolume(category)) {
      // Convert ml to grams (assuming water density of 1g/ml for simplicity)
      // This works well for most cooking liquids like honey, milk, etc.
      return {
        amount: convertedAmount,
        unit: 'g',
      }
    }

    return {
      amount: convertedAmount,
      unit: baseUnit,
    }
  }

  return { amount, unit }
}

const formatAmount = (amount: number, unit: string, category: IngredientCategory): string => {
  // Convert back to human-readable format
  if (unit === 'g') {
    if (amount >= 1000) {
      return `${(amount / 1000).toFixed(1)}kg`
    }
    // Round to nearest 5g for amounts over 20g, otherwise show exact
    if (amount > 20) {
      return `${Math.round(amount / 5) * 5}g`
    }
    return `${Math.round(amount)}g`
  }

  if (unit === 'ml') {
    if (amount >= 1000) {
      return `${(amount / 1000).toFixed(1)}L`
    }
    // Round to nearest 10ml for amounts over 50ml
    if (amount > 50) {
      return `${Math.round(amount / 10) * 10}ml`
    }
    return `${Math.round(amount)}ml`
  }

  if (unit === '') {
    const rounded = Math.round(amount)
    return rounded.toString()
  }

  return `${amount.toFixed(1)} ${unit}`
}

const categorizeIngredient = (name: string): IngredientCategory => {
  const nameLower = name.toLowerCase()

  const categoryOrder: IngredientCategory[] = [
    'Pantry Staples',
    'Produce',
    'Meat & Seafood',
    'Dairy & Refrigerated',
    'Bakery',
    'Frozen Foods',
    'Snacks',
    'Beverages',
  ]

  for (const category of categoryOrder) {
    const keywords = CATEGORY_KEYWORDS[category] ?? []
    if (keywords.some((keyword) => nameLower.includes(keyword))) {
      return category
    }
  }

  return 'Other'
}

export const fetchShoppingList = async (
  client: SupabaseClient<Database>,
  profileId: string,
  weekStart: Date,
): Promise<{ items: IngredientItem[]; jobId: string | null }> => {
  const weekStartKey = formatDateKey(weekStart)

  // Fetch the meal plan for the week
  const { data: plan, error: planError } = await client
    .from('meal_plans')
    .select('id')
    .eq('profile_id', profileId)
    .eq('week_start', weekStartKey)
    .maybeSingle()

  if (planError) throw planError
  if (!plan) return { items: [], jobId: null }

  // Fetch all meal plan items with their recipes and ingredients
  const { data: items, error: itemsError } = await client
    .from('meal_plan_items')
    .select(
      `
      id,
      recipe_id,
      recipe:recipes(
        id,
        title,
        recipe_ingredients(body)
      )
    `,
    )
    .eq('meal_plan_id', plan.id)
    .is('recipe.deleted_at', null)

  if (itemsError) throw itemsError
  if (!items || items.length === 0) return { items: [], jobId: null }

  // Aggregate ingredients
  const ingredientMap = new Map<
    string,
    {
      amount: number
      unit: string
      recipeCount: number
      originalNames: Set<string>
      category: IngredientCategory
      conversions: IngredientConversionDetail[]
    }
  >()

  items.forEach((item) => {
    const ingredients = item.recipe?.recipe_ingredients || []
    ingredients.forEach((ing) => {
      const parsed = parseIngredient(ing.body)

      // Categorize first so we know how to convert units
      const displayName = parsed.name.charAt(0).toUpperCase() + parsed.name.slice(1)
      const category = categorizeIngredient(displayName)

      const converted = convertToBaseUnit(parsed.amount, parsed.unit, category, parsed.name)

      const conversionDetail: IngredientConversionDetail = {
        original: parsed.originalText,
        parsed: {
          amount: parsed.amount,
          unit: parsed.unit,
          name: parsed.name,
        },
        converted: {
          amount: converted.amount,
          unit: converted.unit,
        },
      }

      const key = `${parsed.name}|||${converted.unit}`
      const existing = ingredientMap.get(key)

      if (existing) {
        existing.amount += converted.amount
        existing.recipeCount += 1
        existing.originalNames.add(parsed.originalText)
        existing.conversions.push(conversionDetail)
      } else {
        ingredientMap.set(key, {
          amount: converted.amount,
          unit: converted.unit,
          recipeCount: 1,
          originalNames: new Set([parsed.originalText]),
          category,
          conversions: [conversionDetail],
        })
      }
    })
  })

  // Convert to array and format
  const results: IngredientItem[] = []
  ingredientMap.forEach((value, key) => {
    const [name] = key.split('|||')
    const displayName = name.charAt(0).toUpperCase() + name.slice(1)
    results.push({
      name: displayName,
      totalAmount: formatAmount(value.amount, value.unit, value.category),
      recipeCount: value.recipeCount,
      category: value.category,
      originalIngredients: Array.from(value.originalNames),
      conversionDetails: value.conversions,
    })
  })

  // Sort by category order, then alphabetically by name within each category
  const sorted = results.sort((a, b) => {
    const catIndexA = CATEGORY_ORDER.indexOf(a.category)
    const catIndexB = CATEGORY_ORDER.indexOf(b.category)
    if (catIndexA !== catIndexB) {
      return catIndexA - catIndexB
    }
    return a.name.localeCompare(b.name)
  })

  // Create validation job in background
  let jobId: string | null = null
  try {
    jobId = await createShoppingListValidationJob(client, profileId, weekStart, sorted)
  } catch (error) {
    console.error('[ShoppingList] Failed to create validation job:', error)
    // Don't fail the whole request if validation job creation fails
  }

  // Return sorted list and job ID - validation happens async via job
  return { items: sorted, jobId }
}

export const createShoppingListValidationJob = async (
  client: SupabaseClient<Database>,
  profileId: string,
  weekStart: Date,
  ingredients: IngredientItem[],
): Promise<string> => {
  console.log('[ShoppingList] Creating validation job')
  console.log('[ShoppingList] Original list size:', ingredients.length)
  console.log('[ShoppingList] Original items:', ingredients.map((i) => i.name).join(', '))

  const weekStartKey = formatDateKey(weekStart)

  const { data, error } = await client
    .from('shopping_list_validation_jobs')
    .insert({
      profile_id: profileId,
      week_start: weekStartKey,
      input_list: { items: ingredients },
    })
    .select('id')
    .single()

  if (error) throw error
  if (!data) throw new Error('Failed to create validation job')

  console.log('[ShoppingList] Created validation job:', data.id)
  return data.id
}

export const getValidationJobStatus = async (
  client: SupabaseClient<Database>,
  jobId: string,
): Promise<{
  status: string
  statusMessage: string
  result?: {
    items: {
      name: string
      totalAmount: string
      category: IngredientCategory
      notes?: string
      sourceIds?: string[]
    }[]
    corrections: string[]
  }
}> => {
  const { data, error } = await client
    .from('shopping_list_validation_jobs')
    .select('status, status_message, result')
    .eq('id', jobId)
    .single()

  if (error) throw error
  if (!data) throw new Error('Validation job not found')

  return {
    status: data.status,
    statusMessage: data.status_message,
    result: data.result as any,
  }
}

/**
 * Fetches minimal recipe data needed for CRC computation.
 * This is a lightweight query that doesn't fetch ingredients - just recipe IDs and timestamps.
 */
export const fetchRecipeCrcData = async (
  client: SupabaseClient<Database>,
  profileId: string,
  weekStart: Date,
): Promise<RecipeCrcData[]> => {
  const weekStartKey = formatDateKey(weekStart)

  // Fetch the meal plan for the week
  const { data: plan, error: planError } = await client
    .from('meal_plans')
    .select('id')
    .eq('profile_id', profileId)
    .eq('week_start', weekStartKey)
    .maybeSingle()

  if (planError) throw planError
  if (!plan) return []

  // Fetch recipes in the meal plan with their updated_at timestamps
  const { data: items, error: itemsError } = await client
    .from('meal_plan_items')
    .select(
      `
      recipe_id,
      recipe:recipes(
        id,
        updated_at
      )
    `,
    )
    .eq('meal_plan_id', plan.id)
    .is('recipe.deleted_at', null)

  if (itemsError) throw itemsError
  if (!items) return []

  // Build CRC data, deduplicating recipes that appear multiple times
  const recipeMap = new Map<string, RecipeCrcData>()

  items.forEach((item) => {
    if (item.recipe && !recipeMap.has(item.recipe.id)) {
      recipeMap.set(item.recipe.id, {
        recipeId: item.recipe.id,
        updatedAt: item.recipe.updated_at,
      })
    }
  })

  return Array.from(recipeMap.values())
}
