import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { isStaleSessionError } from '@/lib/errors'
import { qkProfile } from '@/lib/queryKeys'
import { getProfileImagePublicUrl } from '@/lib/storageUrls'
import { createErrorContext } from '@/lib/errorContext'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useSupabase } from '@/providers/SupabaseProvider'

export type MyProfileRow = {
  id: string
  display_name: string | null
  avatar_path: string | null
}

export const useMyProfile = () => {
  const queryClient = useQueryClient()
  const { supabase, user, signOut } = useSupabase()
  const { reportError } = useErrorReporter()

  const profileQuery = useQuery({
    queryKey: qkProfile(user?.id),
    enabled: Boolean(user?.id),
    queryFn: async (): Promise<MyProfileRow> => {
      if (!user) throw new Error('Not signed in')
      const { data, error } = await supabase
        .from('profiles')
        .select('id, display_name, avatar_path')
        .eq('id', user.id)
        .maybeSingle()
      if (error) throw error
      if (!data) {
        const fallbackName =
          user.user_metadata?.display_name || user.email?.split('@')[0] || 'New user'
        return { id: user.id, display_name: fallbackName, avatar_path: null }
      }
      return {
        id: data.id,
        display_name: data.display_name,
        avatar_path: data.avatar_path,
      }
    },
  })

  const avatarUrl = useMemo(() => {
    return getProfileImagePublicUrl(supabase, profileQuery.data?.avatar_path)
  }, [profileQuery.data?.avatar_path, supabase])

  const updateDisplayNameMutation = useMutation({
    mutationFn: async (name: string) => {
      if (!user) throw new Error('Not signed in')
      if (!name.trim()) return
      const { error } = await supabase.from('profiles').upsert(
        {
          id: user.id,
          display_name: name.trim(),
        },
        { onConflict: 'id' },
      )
      if (error) throw error
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: qkProfile(user?.id) })
    },
    onError: (error) => {
      if (isStaleSessionError(error)) {
        reportError({
          code: 'session_reset_required',
          cause: error,
          context: createErrorContext({
            feature: 'profile',
            screen: 'useMyProfile',
            action: 'update_display_name',
            extras: { userId: user?.id },
          }),
          onDismiss: () => {
            void signOut()
          },
        })
        return
      }
      reportError({
        code: 'profile_display_name_update_failed',
        cause: error,
        context: createErrorContext({
          feature: 'profile',
          screen: 'useMyProfile',
          action: 'update_display_name',
          extras: { userId: user?.id },
        }),
      })
    },
  })

  const invalidateProfile = async () => {
    await queryClient.invalidateQueries({ queryKey: qkProfile(user?.id) })
  }

  return {
    profileQuery,
    profile: profileQuery.data,
    avatarUrl,
    updateDisplayNameMutation,
    invalidateProfile,
    user,
    supabase,
  }
}
