import type { SupabaseClient } from '@supabase/supabase-js'

export const PROFILE_IMAGES_BUCKET =
  process.env.EXPO_PUBLIC_PROFILE_IMAGES_BUCKET ?? 'profile-images'
export const RECIPE_IMAGES_BUCKET = process.env.EXPO_PUBLIC_RECIPE_IMAGES_BUCKET ?? 'recipes'
export const RECIPE_IMPORTS_BUCKET =
  process.env.EXPO_PUBLIC_RECIPE_IMPORTS_BUCKET ?? 'recipe-imports'
export const CATEGORY_IMAGES_BUCKET =
  process.env.EXPO_PUBLIC_CATEGORY_IMAGES_BUCKET ?? 'category-images'

export function getStoragePublicUrl(supabase: SupabaseClient, bucket: string, path: string): string
export function getStoragePublicUrl(
  supabase: SupabaseClient,
  bucket: string,
  path: string | null | undefined,
): string | null
export function getStoragePublicUrl(
  supabase: SupabaseClient,
  bucket: string,
  path: string | null | undefined,
): string | null {
  if (!path) return null
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
}

export function getProfileImagePublicUrl(supabase: SupabaseClient, path: string): string
export function getProfileImagePublicUrl(
  supabase: SupabaseClient,
  path: string | null | undefined,
): string | null
export function getProfileImagePublicUrl(
  supabase: SupabaseClient,
  path: string | null | undefined,
): string | null {
  return getStoragePublicUrl(supabase, PROFILE_IMAGES_BUCKET, path)
}

export function getRecipeImagePublicUrl(
  supabase: SupabaseClient,
  path: string | null | undefined,
): string | null {
  return getStoragePublicUrl(supabase, RECIPE_IMAGES_BUCKET, path)
}

export function getRecipeImportPublicUrl(
  supabase: SupabaseClient,
  path: string | null | undefined,
): string | null {
  return getStoragePublicUrl(supabase, RECIPE_IMPORTS_BUCKET, path)
}

export function getCategoryImagePublicUrl(
  supabase: SupabaseClient,
  path: string | null | undefined,
  fallbackSlug?: string,
): string | null {
  const resolvedPath = path?.trim() || (fallbackSlug ? `${fallbackSlug}.png` : '')
  return getStoragePublicUrl(supabase, CATEGORY_IMAGES_BUCKET, resolvedPath)
}
