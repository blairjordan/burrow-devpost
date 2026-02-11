import { useCallback, useSyncExternalStore } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { qkRecipes } from '@/lib/queryKeys'

export type RecipeFilters = {
  search: string
  favoritesOnly: boolean
  recentlyAddedOnly: boolean
  tags: string[]
  dietary: DietaryFilters
}

type DietaryFilters = {
  glutenFree: boolean
  dairyFree: boolean
  nutFree: boolean
  vegetarian: boolean
  vegan: boolean
}

export const DIETARY_TAGS: Record<keyof DietaryFilters, string> = {
  glutenFree: 'gluten-free',
  dairyFree: 'dairy-free',
  nutFree: 'nut-free',
  vegetarian: 'vegetarian',
  vegan: 'vegan',
}

export const getDietaryTags = (dietary: DietaryFilters) =>
  Object.entries(DIETARY_TAGS)
    .filter(([key]) => dietary[key as keyof DietaryFilters])
    .map(([, tag]) => tag)

const DEFAULT_FILTERS: RecipeFilters = {
  search: '',
  favoritesOnly: false,
  recentlyAddedOnly: false,
  tags: [],
  dietary: {
    glutenFree: false,
    dairyFree: false,
    nutFree: false,
    vegetarian: false,
    vegan: false,
  },
}

type Listener = () => void

const createFilterStore = () => {
  let filters: RecipeFilters = DEFAULT_FILTERS
  const listeners = new Set<Listener>()

  const notify = () => {
    listeners.forEach((listener) => listener())
  }

  return {
    getFilters: () => filters,
    subscribe: (listener: Listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    setFilters: (newFilters: RecipeFilters) => {
      filters = newFilters
      notify()
    },
    updateFilters: (partial: Partial<RecipeFilters>) => {
      filters = { ...filters, ...partial }
      notify()
    },
  }
}

const filterStore = createFilterStore()

export const useFilterStore = () => {
  const queryClient = useQueryClient()

  const filters = useSyncExternalStore(
    filterStore.subscribe,
    filterStore.getFilters,
    filterStore.getFilters,
  )

  const setFilters = useCallback((newFilters: RecipeFilters) => {
    filterStore.setFilters(newFilters)
  }, [])

  const updateFilters = useCallback((partial: Partial<RecipeFilters>) => {
    filterStore.updateFilters(partial)
  }, [])

  const setSearch = useCallback((search: string) => {
    const current = filterStore.getFilters()
    filterStore.setFilters({ ...current, search })
  }, [])

  const setFavoritesOnly = useCallback((favoritesOnly: boolean) => {
    const current = filterStore.getFilters()
    filterStore.setFilters({ ...current, favoritesOnly })
  }, [])

  const setRecentlyAddedOnly = useCallback((recentlyAddedOnly: boolean) => {
    const current = filterStore.getFilters()
    filterStore.setFilters({ ...current, recentlyAddedOnly })
  }, [])

  const addTag = useCallback((tag: string) => {
    const trimmed = tag.trim().toLowerCase()
    if (!trimmed) return
    const current = filterStore.getFilters()
    if (current.tags.includes(trimmed)) return
    filterStore.setFilters({ ...current, tags: [...current.tags, trimmed] })
  }, [])

  const removeTag = useCallback((tag: string) => {
    const current = filterStore.getFilters()
    filterStore.setFilters({
      ...current,
      tags: current.tags.filter((item) => item !== tag),
    })
  }, [])

  const setDietaryFilter = useCallback((key: keyof DietaryFilters, value: boolean) => {
    const current = filterStore.getFilters()
    filterStore.setFilters({
      ...current,
      dietary: { ...current.dietary, [key]: value },
    })
  }, [])

  const resetFilters = useCallback(() => {
    filterStore.setFilters(DEFAULT_FILTERS)
  }, [])

  const applyFilters = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: qkRecipes() })
  }, [queryClient])

  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.favoritesOnly ||
    filters.recentlyAddedOnly ||
    filters.tags.length > 0 ||
    Object.values(filters.dietary).some(Boolean)

  return {
    filters,
    setFilters,
    updateFilters,
    setSearch,
    setFavoritesOnly,
    setRecentlyAddedOnly,
    addTag,
    removeTag,
    setDietaryFilter,
    resetFilters,
    applyFilters,
    hasActiveFilters,
  }
}
