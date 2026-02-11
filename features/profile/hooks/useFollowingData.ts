import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { impactMedium } from '@/lib/haptics'
import { createErrorContext } from '@/lib/errorContext'
import {
  qkFollowerEdges,
  qkFollowerProfiles,
  qkFollowingEdges,
  qkFollowingProfiles,
} from '@/lib/queryKeys'
import { getProfileImagePublicUrl } from '@/lib/storageUrls'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useSupabase } from '@/providers/SupabaseProvider'

export type FollowEdge = {
  otherUserId: string
  createdAt: string
}

export type ProfileLite = {
  id: string
  display_name: string | null
  avatar_path: string | null
}

export const useFollowingData = () => {
  const queryClient = useQueryClient()
  const { supabase, user } = useSupabase()
  const { reportError } = useErrorReporter()
  const [pendingUserId, setPendingUserId] = useState<string | null>(null)

  const followingEdgesQuery = useQuery({
    queryKey: qkFollowingEdges(user?.id),
    enabled: Boolean(user?.id),
    queryFn: async (): Promise<FollowEdge[]> => {
      if (!user) return []
      const { data, error } = await supabase
        .from('follows')
        .select('followee_id, created_at')
        .eq('follower_id', user.id)
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []).map((row) => ({
        otherUserId: row.followee_id as string,
        createdAt: row.created_at as string,
      }))
    },
  })

  const followersEdgesQuery = useQuery({
    queryKey: qkFollowerEdges(user?.id),
    enabled: Boolean(user?.id),
    queryFn: async (): Promise<FollowEdge[]> => {
      if (!user) return []
      const { data, error } = await supabase
        .from('follows')
        .select('follower_id, created_at')
        .eq('followee_id', user.id)
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []).map((row) => ({
        otherUserId: row.follower_id as string,
        createdAt: row.created_at as string,
      }))
    },
  })

  const followingIds = (followingEdgesQuery.data ?? []).map((edge) => edge.otherUserId)
  const followerIds = (followersEdgesQuery.data ?? []).map((edge) => edge.otherUserId)

  const followingProfilesQuery = useQuery({
    queryKey: qkFollowingProfiles(user?.id, followingIds.join(',')),
    enabled: Boolean(user?.id) && followingIds.length > 0,
    queryFn: async (): Promise<ProfileLite[]> => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, display_name, avatar_path')
        .in('id', followingIds)
      if (error) throw error
      return (data ?? []) as ProfileLite[]
    },
  })

  const followerProfilesQuery = useQuery({
    queryKey: qkFollowerProfiles(user?.id, followerIds.join(',')),
    enabled: Boolean(user?.id) && followerIds.length > 0,
    queryFn: async (): Promise<ProfileLite[]> => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, display_name, avatar_path')
        .in('id', followerIds)
      if (error) throw error
      return (data ?? []) as ProfileLite[]
    },
  })

  const unfollowMutation = useMutation({
    mutationFn: async (targetUserId: string) => {
      const { error } = await supabase.rpc('unfollow_user', { target_user_id: targetUserId })
      if (error) throw error
    },
    onMutate: (targetUserId) => setPendingUserId(targetUserId),
    onSettled: () => setPendingUserId(null),
    onSuccess: async () => {
      await impactMedium()
      await queryClient.invalidateQueries({ queryKey: qkFollowingEdges(user?.id) })
      await queryClient.invalidateQueries({ queryKey: qkFollowerEdges(user?.id) })
    },
    onError: (error) => {
      reportError({
        code: 'following_unfollow_failed',
        cause: error,
        context: createErrorContext({
          feature: 'profile',
          screen: 'useFollowingData',
          action: 'unfollow',
          extras: { targetUserId: pendingUserId },
        }),
      })
    },
  })

  const getAvatarUrl = (path: string | null) => {
    return getProfileImagePublicUrl(supabase, path)
  }

  return {
    followingEdgesQuery,
    followersEdgesQuery,
    followingProfilesQuery,
    followerProfilesQuery,
    followingIds,
    followerIds,
    unfollowMutation,
    pendingUserId,
    getAvatarUrl,
  }
}
