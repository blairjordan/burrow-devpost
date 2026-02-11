import * as Sentry from '@sentry/react-native'

export type AppErrorSeverity = 'error' | 'warning'

export type AppErrorCode =
  | 'auth_required'
  | 'auth_signin_failed'
  | 'auth_signup_failed'
  | 'auth_email_unconfirmed'
  | 'auth_email_resend_failed'
  | 'auth_google_failed'
  | 'auth_password_reset_failed'
  | 'auth_password_update_failed'
  | 'photo_library_permission_required'
  | 'session_reset_required'
  | 'profile_photo_select_failed'
  | 'profile_photo_update_failed'
  | 'profile_photo_cleanup_failed'
  | 'profile_display_name_update_failed'
  | 'following_unfollow_failed'
  | 'recipe_detail_load_failed'
  | 'recipe_detail_share_failed'
  | 'recipe_detail_favorite_failed'
  | 'recipe_detail_favorite_load_failed'
  | 'recipe_detail_hero_image_refresh_failed'
  | 'recipe_create_failed'
  | 'recipe_edit_load_failed'
  | 'recipe_edit_save_failed'
  | 'recipe_edit_image_failed'
  | 'recipe_edit_cleanup_failed'
  | 'recipe_delete_failed'
  | 'recipe_import_upload_failed'
  | 'recipe_import_remove_failed'
  | 'recipe_import_start_failed'
  | 'recipe_import_job_failed'
  | 'camera_permission_required'
  | 'recipe_book_import_failed'
  | 'recipe_book_import_job_failed'
  | 'recipe_url_import_failed'
  | 'recipe_url_import_job_failed'
  | 'recipe_text_import_failed'
  | 'recipe_text_import_job_failed'
  | 'shopping_list_load_failed'
  | 'shopping_list_storage_failed'
  | 'shopping_list_copy_failed'
  | 'document_pick_failed'
  | 'meal_plan_load_failed'
  | 'meal_plan_recipes_load_failed'
  | 'meal_plan_add_failed'
  | 'meal_plan_remove_failed'
  | 'meal_plan_fill_start_failed'
  | 'meal_plan_fill_insufficient_dinners'
  | 'meal_plan_fill_job_failed'
  | 'meal_plan_clear_week_failed'
  | 'meal_plan_clear_month_failed'
  | 'shared_recipe_load_failed'
  | 'shared_recipe_import_failed'
  | 'billing_init_failed'
  | 'billing_purchase_failed'
  | 'billing_restore_failed'
  | 'action_limit_reached'
  | 'add_onboarding_complete_failed'

type AppErrorDefinition = {
  title: string
  message: string
  severity: AppErrorSeverity
}

const errorCatalog: Record<AppErrorCode, AppErrorDefinition> = {
  auth_required: {
    title: 'Sign in required',
    message: 'Please sign in again to continue.',
    severity: 'error',
  },
  auth_signin_failed: {
    title: 'Sign in failed',
    message: 'Please check your details and try again.',
    severity: 'warning',
  },
  auth_signup_failed: {
    title: 'Unable to create account',
    message: 'Please try again in a moment.',
    severity: 'warning',
  },
  auth_email_unconfirmed: {
    title: 'Confirm your email',
    message: 'Check your inbox to finish creating your account.',
    severity: 'warning',
  },
  auth_email_resend_failed: {
    title: 'Unable to resend email',
    message: 'Please try again in a moment.',
    severity: 'warning',
  },
  auth_google_failed: {
    title: 'Google sign-in failed',
    message: 'Please try again or use email and password.',
    severity: 'warning',
  },
  auth_password_reset_failed: {
    title: 'Unable to send reset email',
    message: 'Please check your email address and try again.',
    severity: 'warning',
  },
  auth_password_update_failed: {
    title: 'Unable to update password',
    message: 'Please try again in a moment.',
    severity: 'error',
  },
  photo_library_permission_required: {
    title: 'Permission required',
    message: 'Please allow photo library access to continue.',
    severity: 'error',
  },
  session_reset_required: {
    title: 'Session reset required',
    message:
      'Your local database was reset, but your app still has an old session. Please log in again.',
    severity: 'error',
  },
  profile_photo_select_failed: {
    title: 'Unable to load photo',
    message: 'We could not load that photo.',
    severity: 'error',
  },
  profile_photo_update_failed: {
    title: 'Unable to update photo',
    message: 'We could not update your profile photo.',
    severity: 'error',
  },
  profile_photo_cleanup_failed: {
    title: 'Cleanup failed',
    message: 'We could not finish cleaning up the previous photo.',
    severity: 'warning',
  },
  profile_display_name_update_failed: {
    title: 'Unable to save name',
    message: 'We could not save your name right now.',
    severity: 'error',
  },
  following_unfollow_failed: {
    title: 'Unable to unfollow',
    message: 'We could not update this follow right now.',
    severity: 'error',
  },
  recipe_detail_load_failed: {
    title: 'Unable to load recipe',
    message: 'We could not load this recipe right now.',
    severity: 'error',
  },
  recipe_detail_share_failed: {
    title: 'Unable to share',
    message: 'We could not create a share link.',
    severity: 'error',
  },
  recipe_detail_favorite_failed: {
    title: 'Unable to update favorite',
    message: 'We could not update this favorite right now.',
    severity: 'error',
  },
  recipe_detail_favorite_load_failed: {
    title: 'Unable to load favorite',
    message: 'We could not load the favorite status.',
    severity: 'warning',
  },
  recipe_detail_hero_image_refresh_failed: {
    title: 'Unable to refresh image',
    message: 'We could not refresh the recipe image.',
    severity: 'warning',
  },
  recipe_create_failed: {
    title: 'Unable to save recipe',
    message: 'We could not save this recipe right now.',
    severity: 'error',
  },
  recipe_edit_load_failed: {
    title: 'Unable to load recipe',
    message: 'We could not load this recipe right now.',
    severity: 'error',
  },
  recipe_edit_save_failed: {
    title: 'Unable to save changes',
    message: 'We could not save your updates right now.',
    severity: 'error',
  },
  recipe_edit_image_failed: {
    title: 'Unable to load image',
    message: 'We could not load that photo.',
    severity: 'error',
  },
  recipe_edit_cleanup_failed: {
    title: 'Cleanup failed',
    message: 'We could not finish cleaning up the previous photo.',
    severity: 'warning',
  },
  recipe_delete_failed: {
    title: 'Unable to delete recipe',
    message: 'We could not delete this recipe right now.',
    severity: 'error',
  },
  recipe_import_upload_failed: {
    title: 'Unable to upload',
    message: 'We could not upload your photos.',
    severity: 'error',
  },
  recipe_import_remove_failed: {
    title: 'Unable to remove photo',
    message: 'We could not remove that photo.',
    severity: 'error',
  },
  recipe_import_start_failed: {
    title: 'Unable to start import',
    message: 'We could not start the import.',
    severity: 'error',
  },
  recipe_import_job_failed: {
    title: 'Import failed',
    message: 'We could not complete the import.',
    severity: 'warning',
  },
  camera_permission_required: {
    title: 'Camera access needed',
    message: 'Please allow camera access to take photos.',
    severity: 'error',
  },
  recipe_book_import_failed: {
    title: 'Unable to import ebook',
    message: 'We could not upload or process your PDF.',
    severity: 'error',
  },
  recipe_book_import_job_failed: {
    title: 'Ebook import failed',
    message: 'We could not extract recipes from your PDF.',
    severity: 'warning',
  },
  recipe_url_import_failed: {
    title: 'Unable to import from URL',
    message: 'We could not start the import from this URL.',
    severity: 'error',
  },
  recipe_url_import_job_failed: {
    title: 'URL import failed',
    message: 'We could not extract a recipe from this URL.',
    severity: 'warning',
  },
  recipe_text_import_failed: {
    title: 'Unable to import from text',
    message: 'We could not start the import from that text.',
    severity: 'error',
  },
  recipe_text_import_job_failed: {
    title: 'Text import failed',
    message: 'We could not extract a recipe from that text.',
    severity: 'warning',
  },
  shopping_list_load_failed: {
    title: 'Unable to load shopping list',
    message: 'We could not load your shopping list right now.',
    severity: 'error',
  },
  shopping_list_storage_failed: {
    title: 'Shopping list update failed',
    message: 'We could not update your shopping list right now.',
    severity: 'warning',
  },
  shopping_list_copy_failed: {
    title: 'Unable to copy shopping list',
    message: 'We could not copy your shopping list right now.',
    severity: 'warning',
  },
  document_pick_failed: {
    title: 'Unable to select document',
    message: 'We could not load the selected file.',
    severity: 'error',
  },
  meal_plan_load_failed: {
    title: 'Unable to load meal plan',
    message: 'We could not load your meal plan right now.',
    severity: 'error',
  },
  meal_plan_recipes_load_failed: {
    title: 'Unable to fetch recipes',
    message: 'We could not load your recipes right now.',
    severity: 'error',
  },
  meal_plan_add_failed: {
    title: 'Unable to update plan',
    message: 'We could not add that meal right now.',
    severity: 'error',
  },
  meal_plan_remove_failed: {
    title: 'Unable to update plan',
    message: 'We could not remove that meal right now.',
    severity: 'warning',
  },
  meal_plan_fill_start_failed: {
    title: 'Unable to start AI planner',
    message: 'We could not start planning your week right now.',
    severity: 'error',
  },
  meal_plan_fill_insufficient_dinners: {
    title: 'Add more dinner recipes',
    message: 'You need at least 3 dinner recipes to use AI Fill Week.',
    severity: 'error',
  },
  meal_plan_fill_job_failed: {
    title: 'AI planning failed',
    message: 'We could not finish planning your week.',
    severity: 'warning',
  },
  meal_plan_clear_week_failed: {
    title: 'Unable to clear week',
    message: 'We could not clear this week right now.',
    severity: 'error',
  },
  meal_plan_clear_month_failed: {
    title: 'Unable to clear month',
    message: 'We could not clear this month right now.',
    severity: 'error',
  },
  shared_recipe_load_failed: {
    title: 'Unable to load recipe',
    message: 'We could not load this shared recipe.',
    severity: 'error',
  },
  shared_recipe_import_failed: {
    title: 'Unable to save recipe',
    message: 'We could not save this shared recipe right now.',
    severity: 'error',
  },
  billing_init_failed: {
    title: 'Billing unavailable',
    message: 'We could not load billing right now.',
    severity: 'warning',
  },
  billing_purchase_failed: {
    title: 'Purchase failed',
    message: 'We could not complete that purchase.',
    severity: 'warning',
  },
  billing_restore_failed: {
    title: 'Restore failed',
    message: 'We could not restore your purchases.',
    severity: 'warning',
  },
  action_limit_reached: {
    title: 'Action limit reached',
    message: 'You have reached your action limit.',
    severity: 'error',
  },
  add_onboarding_complete_failed: {
    title: 'Unable to save progress',
    message: 'We could not save your onboarding progress.',
    severity: 'warning',
  },
}

export type AppErrorReport = {
  code: AppErrorCode
  cause?: unknown
  context?: Record<string, unknown>
  actionLabel?: string
  onDismiss?: () => void
}

export type AppError = AppErrorDefinition & AppErrorReport

export const createAppError = (report: AppErrorReport): AppError => ({
  ...errorCatalog[report.code],
  ...report,
})

const captureAppError = (error: AppError, level: AppErrorSeverity) => {
  const context = error.context as
    | { feature?: string; screen?: string; action?: string }
    | undefined
  const tagParts = [
    context?.feature ?? 'unknown_feature',
    context?.screen ?? 'unknown_screen',
    context?.action ?? 'unknown_action',
  ]

  const normalizeCause = (cause: unknown) => {
    if (cause instanceof Error) return { error: cause, message: cause.message }
    if (typeof cause === 'string') return { error: new Error(cause), message: cause }
    if (typeof cause === 'object' && cause) {
      try {
        const message = JSON.stringify(cause)
        return { error: new Error(message), message }
      } catch {
        return { error: new Error('Non-serializable error cause'), message: 'unserializable' }
      }
    }
    return { error: new Error('Unknown error cause'), message: String(cause) }
  }

  Sentry.withScope((scope) => {
    scope.setLevel(level)
    scope.setTag('app_error_code', error.code)
    scope.setTag('app_error_route', tagParts.join(':'))
    if (context?.feature) scope.setTag('app_feature', context.feature)
    if (context?.screen) scope.setTag('app_screen', context.screen)
    if (context?.action) scope.setTag('app_action', context.action)
    if (error.context) {
      scope.setContext('app_error_context', error.context as Record<string, unknown>)
    }
    if (typeof error.cause !== 'undefined') {
      scope.setExtra('app_error_cause', error.cause)
    }
    scope.setFingerprint([
      error.code,
      context?.screen ?? 'unknown_screen',
      context?.action ?? 'unknown_action',
    ])

    const normalized = normalizeCause(error.cause)
    scope.setExtra('app_error_cause_message', normalized.message)
    Sentry.captureException(normalized.error)
  })
}

export const logAppError = (error: AppError) => {
  console.error('App error', { code: error.code, context: error.context, cause: error.cause })
  captureAppError(error, 'error')
}

export const logAppWarning = (warning: AppError) => {
  console.warn('App warning', {
    code: warning.code,
    context: warning.context,
    cause: warning.cause,
  })
  captureAppError(warning, 'warning')
}

export const isStaleSessionError = (error: unknown) =>
  typeof (error as { code?: string } | null)?.code === 'string' &&
  (error as { code: string }).code === '23503'
