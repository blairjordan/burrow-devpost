export type RecipeImportErrorCode =
  | 'import_limit_reached'
  | 'no_recipe_found'
  | 'url_access_blocked'
  | 'video_url_unsupported'
  | 'video_download_failed'
  | 'video_transcription_failed'
  | 'video_recipe_conversion_failed'

const recipeImportErrorMessages: Record<RecipeImportErrorCode, string> = {
  import_limit_reached: 'You have reached your action limit.',
  no_recipe_found: `We couldn't find a recipe in what you shared.`,
  url_access_blocked: 'That site blocks automated imports. Try taking screenshots instead.',
  video_url_unsupported: `We don't support that video link yet.`,
  video_download_failed: `We couldn't download that video.`,
  video_transcription_failed: `We couldn't transcribe that video.`,
  video_recipe_conversion_failed: `We couldn't extract a recipe from that video.`,
}

const recipeImportErrorTitles: Partial<Record<RecipeImportErrorCode, string>> = {
  url_access_blocked: `Can't access that site`,
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const isRecipeImportErrorCode = (value: string): value is RecipeImportErrorCode =>
  value in recipeImportErrorMessages

export const getRecipeImportErrorMessage = (code: string | null) => {
  if (!code) return null
  if (!isRecipeImportErrorCode(code)) return null
  return recipeImportErrorMessages[code]
}

export const getRecipeImportErrorDetail = (errors?: unknown[] | null) => {
  if (!Array.isArray(errors)) return null
  for (const entry of errors) {
    if (!isRecord(entry)) continue
    const level = entry.level
    if (typeof level === 'string' && level === 'warning') continue
    const detail = entry.detail
    if (!isRecord(detail)) continue
    const errorCode = detail.error_code
    if (typeof errorCode !== 'string') continue
    if (!isRecipeImportErrorCode(errorCode)) continue
    return {
      code: errorCode,
      detail: detail.detail ?? null,
    }
  }
  return null
}

export const getRecipeImportErrorTitle = (code: string | null) => {
  if (!code) return null
  if (!isRecipeImportErrorCode(code)) return null
  return recipeImportErrorTitles[code] ?? null
}
