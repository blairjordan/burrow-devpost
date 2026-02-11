import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { createErrorContext } from '@/lib/errorContext'
import { qkAddOnboarding } from '@/lib/queryKeys'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useSupabase } from '@/providers/SupabaseProvider'

export type AddOnboardingStatus = {
  isCompleted: boolean
  completedAt: string | null
}

export const useAddOnboarding = () => {
  const queryClient = useQueryClient()
  const { supabase, user } = useSupabase()
  const { reportError } = useErrorReporter()

  const onboardingQuery = useQuery({
    queryKey: qkAddOnboarding(user?.id),
    enabled: Boolean(user?.id),
    queryFn: async (): Promise<AddOnboardingStatus> => {
      if (!user) throw new Error('Not signed in')
      const { data, error } = await supabase
        .from('profiles')
        .select('add_flow_onboarding_completed_at')
        .eq('id', user.id)
        .maybeSingle()
      if (error) throw error
      const completedAt = data?.add_flow_onboarding_completed_at ?? null
      return {
        isCompleted: Boolean(completedAt),
        completedAt,
      }
    },
  })

  const completeOnboardingMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Not signed in')
      const { error } = await supabase
        .from('profiles')
        .update({ add_flow_onboarding_completed_at: new Date().toISOString() })
        .eq('id', user.id)
      if (error) throw error
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: qkAddOnboarding(user?.id) })
    },
    onError: (error) => {
      reportError({
        code: 'add_onboarding_complete_failed',
        cause: error,
        context: createErrorContext({
          feature: 'recipes',
          screen: 'AddOnboarding',
          action: 'complete_onboarding',
          extras: { userId: user?.id },
        }),
      })
    },
  })

  return {
    onboardingQuery,
    isCompleted: onboardingQuery.data?.isCompleted ?? false,
    isLoading: onboardingQuery.isLoading,
    completeOnboarding: completeOnboardingMutation.mutateAsync,
    isCompletingOnboarding: completeOnboardingMutation.isPending,
  }
}
