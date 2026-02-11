export const qkRecipes = () => ['recipes'] as const
export const qkProfile = (userId?: string | null) => ['profile', userId ?? ''] as const
export const qkFollowingEdges = (userId?: string | null) =>
  ['following', 'edges', userId ?? ''] as const
export const qkFollowerEdges = (userId?: string | null) =>
  ['followers', 'edges', userId ?? ''] as const
export const qkFollowingProfiles = (userId?: string | null, ids?: string) =>
  ['following', 'profiles', userId ?? '', ids ?? ''] as const
export const qkFollowerProfiles = (userId?: string | null, ids?: string) =>
  ['followers', 'profiles', userId ?? '', ids ?? ''] as const
export const qkMealPlan = (userId?: string | null, weekStart?: string) =>
  ['mealPlan', userId ?? '', weekStart ?? ''] as const
export const qkUserRecipes = (userId?: string | null) => ['userRecipes', userId ?? ''] as const
export const qkUsageSummary = (userId?: string | null) =>
  ['usage', 'summary', userId ?? ''] as const
export const qkAddOnboarding = (userId?: string | null) =>
  ['add', 'onboarding', userId ?? ''] as const
export const qkShoppingList = (userId?: string | null, weekStart?: string) =>
  ['shoppingList', userId ?? '', weekStart ?? ''] as const
export const qkRecipeCrc = (userId?: string | null, weekStart?: string) =>
  ['recipeCrc', userId ?? '', weekStart ?? ''] as const
