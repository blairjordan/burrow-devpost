export type SearchableRecipe = {
  title: string
  description?: string | null
  category?: string | null
  tags?: string[] | null
  createdAt?: string | null
}

export const filterRecipes = <T extends SearchableRecipe>({
  recipes,
  search,
  category,
  tags,
  recentOnly,
}: {
  recipes: T[]
  search?: string
  category?: string | null
  tags?: string[]
  recentOnly?: boolean
}): T[] => {
  const normalizedSearch = (search ?? '').trim().toLowerCase()
  const normalizedCategory = category?.trim().toLowerCase() ?? ''
  const normalizedTags = (tags ?? [])
    .map((tag) => tag.trim().toLowerCase())
    .filter((tag) => tag.length > 0)
  const recentCutoff = recentOnly ? Date.now() - 24 * 60 * 60 * 1000 : null

  return recipes.filter((recipe) => {
    if (normalizedCategory.length > 0) {
      const recipeCategory = (recipe.category ?? '').toLowerCase()
      if (recipeCategory !== normalizedCategory) return false
    }

    if (normalizedSearch.length > 0) {
      const target = recipe.title.toLowerCase()
      if (!target.includes(normalizedSearch)) return false
    }

    if (normalizedTags.length > 0) {
      const recipeTags = (recipe.tags ?? []).map((tag) => tag.toLowerCase())
      const matches = normalizedTags.some((tag) => recipeTags.includes(tag))
      if (!matches) return false
    }

    if (recentCutoff !== null) {
      const createdAt = recipe.createdAt ? new Date(recipe.createdAt).getTime() : NaN
      if (!Number.isFinite(createdAt) || createdAt < recentCutoff) return false
    }

    return true
  })
}
