import { useQuery } from '@tanstack/react-query'

import { qkUsageSummary } from '@/lib/queryKeys'
import { useSupabase } from '@/providers/SupabaseProvider'

export type UsageSummaryRow = {
  metric: string
  window_name: string
  period_start: string | null
  used_count: number
  limit_count: number
  remaining_count: number
  plan: string
}

export const useUsageSummary = () => {
  const { supabase, user } = useSupabase()

  const usageQuery = useQuery({
    queryKey: qkUsageSummary(user?.id),
    enabled: Boolean(user?.id),
    queryFn: async (): Promise<UsageSummaryRow[]> => {
      if (!user) throw new Error('Not signed in')
      const { data, error } = await (supabase as unknown as { rpc: Function }).rpc(
        'get_my_usage_summary',
      )
      if (error) throw error
      return (data ?? []) as UsageSummaryRow[]
    },
  })

  return { usageQuery, usage: usageQuery.data ?? [] }
}
