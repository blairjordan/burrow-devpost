import AsyncStorage from '@react-native-async-storage/async-storage'

import type { IngredientItem } from './shoppingListApi'

type PurchasedItem = {
  ingredientKey: string // format: "ingredient_amount_weekStart"
  purchasedAt: string // ISO date string
}

const STORAGE_KEY = 'shopping_list_purchased_items'
const CACHE_STORAGE_KEY = 'shopping_list_cache'

// Types for cached shopping list
export type CachedShoppingList = {
  weekKey: string // YYYY-MM-DD format
  items: IngredientItem[] // Full shopping list
  recipeCrc: string // Hash for staleness detection
  cachedAt: string // ISO timestamp
  validationJobId: string | null // Validation job ID if in progress
  validationComplete: boolean // Whether validation finished
}

export type RecipeCrcData = {
  recipeId: string
  updatedAt: string
}

/**
 * Generates a CRC/hash from recipe data to detect changes.
 * Uses djb2 algorithm - simple and fast for change detection.
 */
export const generateRecipeCrc = (recipes: RecipeCrcData[]): string => {
  // Sort by recipeId for consistent ordering
  const sorted = [...recipes].sort((a, b) => a.recipeId.localeCompare(b.recipeId))

  // Create a string representation of the data
  const dataString = sorted.map((r) => `${r.recipeId}|${r.updatedAt}`).join('||')

  // djb2 hash algorithm
  let hash = 5381
  for (let i = 0; i < dataString.length; i++) {
    hash = (hash << 5) + hash + dataString.charCodeAt(i)
    hash = hash >>> 0 // Convert to unsigned 32-bit integer
  }

  return hash.toString(16)
}

/**
 * Get all cached shopping lists (internal helper)
 */
const getAllCachedLists = async (): Promise<Map<string, CachedShoppingList>> => {
  try {
    const stored = await AsyncStorage.getItem(CACHE_STORAGE_KEY)
    if (!stored) return new Map()

    const lists: CachedShoppingList[] = JSON.parse(stored)
    const map = new Map<string, CachedShoppingList>()

    // Filter out caches older than 30 days
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    lists.forEach((list) => {
      const cachedDate = new Date(list.cachedAt)
      if (cachedDate > thirtyDaysAgo) {
        map.set(list.weekKey, list)
      }
    })

    return map
  } catch {
    return new Map()
  }
}

/**
 * Get cached shopping list for a specific week
 */
export const getCachedShoppingList = async (
  weekKey: string,
): Promise<CachedShoppingList | null> => {
  const lists = await getAllCachedLists()
  return lists.get(weekKey) ?? null
}

/**
 * Save or update a cached shopping list
 */
export const saveCachedShoppingList = async (cache: CachedShoppingList): Promise<void> => {
  const lists = await getAllCachedLists()
  lists.set(cache.weekKey, cache)

  const items = Array.from(lists.values())
  await AsyncStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(items))
}

/**
 * Clear cached shopping list for a specific week
 */
export const clearCachedShoppingList = async (weekKey: string): Promise<void> => {
  const lists = await getAllCachedLists()
  lists.delete(weekKey)

  const items = Array.from(lists.values())
  await AsyncStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(items))
}

/**
 * Update validation status and items in cache
 */
export const updateCachedListValidation = async (
  weekKey: string,
  items: IngredientItem[],
  validationComplete: boolean,
): Promise<void> => {
  const cached = await getCachedShoppingList(weekKey)
  if (cached) {
    cached.items = items
    cached.validationComplete = validationComplete
    await saveCachedShoppingList(cached)
  }
}

// Generate a unique key for an ingredient in a specific week
export const generateIngredientKey = (
  ingredientName: string,
  totalAmount: string,
  weekStart: Date,
): string => {
  const weekKey = weekStart.toISOString().split('T')[0]
  return `${ingredientName}_${totalAmount}_${weekKey}`
}

// Get all purchased items
export const getPurchasedItems = async (): Promise<Map<string, string>> => {
  const stored = await AsyncStorage.getItem(STORAGE_KEY)
  if (!stored) return new Map()

  const items: PurchasedItem[] = JSON.parse(stored)
  const map = new Map<string, string>()

  // Filter out items older than 30 days
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

  items.forEach((item) => {
    const purchasedDate = new Date(item.purchasedAt)
    if (purchasedDate > thirtyDaysAgo) {
      map.set(item.ingredientKey, item.purchasedAt)
    }
  })

  return map
}

// Mark an item as purchased
export const markItemPurchased = async (ingredientKey: string): Promise<void> => {
  const purchasedItems = await getPurchasedItems()
  purchasedItems.set(ingredientKey, new Date().toISOString())

  const items: PurchasedItem[] = Array.from(purchasedItems.entries()).map(([key, date]) => ({
    ingredientKey: key,
    purchasedAt: date,
  }))

  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}

// Unmark an item as purchased
export const unmarkItemPurchased = async (ingredientKey: string): Promise<void> => {
  const purchasedItems = await getPurchasedItems()
  purchasedItems.delete(ingredientKey)

  const items: PurchasedItem[] = Array.from(purchasedItems.entries()).map(([key, date]) => ({
    ingredientKey: key,
    purchasedAt: date,
  }))

  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}

// Toggle purchase status
export const toggleItemPurchased = async (ingredientKey: string): Promise<boolean> => {
  const purchasedItems = await getPurchasedItems()
  const isPurchased = purchasedItems.has(ingredientKey)

  if (isPurchased) {
    await unmarkItemPurchased(ingredientKey)
    return false
  } else {
    await markItemPurchased(ingredientKey)
    return true
  }
}

// Clear old purchased items (automatically done when loading)
export const clearOldPurchasedItems = async (): Promise<void> => {
  const purchasedItems = await getPurchasedItems()
  const items: PurchasedItem[] = Array.from(purchasedItems.entries()).map(([key, date]) => ({
    ingredientKey: key,
    purchasedAt: date,
  }))
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}

// Clear purchased items for a specific week
export const clearPurchasedItemsForWeek = async (weekStart: Date): Promise<void> => {
  const weekKey = weekStart.toISOString().split('T')[0]
  const purchasedItems = await getPurchasedItems()

  // Filter out items from this week
  const filtered = new Map<string, string>()
  purchasedItems.forEach((date, key) => {
    if (!key.endsWith(`_${weekKey}`)) {
      filtered.set(key, date)
    }
  })

  const items: PurchasedItem[] = Array.from(filtered.entries()).map(([key, date]) => ({
    ingredientKey: key,
    purchasedAt: date,
  }))

  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}
