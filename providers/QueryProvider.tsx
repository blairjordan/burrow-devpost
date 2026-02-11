import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useCallback, useMemo, useRef } from 'react'

import { isStaleSessionError } from '@/lib/errors'
import { createErrorContext } from '@/lib/errorContext'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useSupabase } from '@/providers/SupabaseProvider'

export const QueryProvider = ({ children }: { children: ReactNode }) => {
  const { signOut } = useSupabase()
  const { reportError } = useErrorReporter()
  const handledRef = useRef(false)

  const handleStaleSessionError = useCallback(
    (error: unknown) => {
      if (!isStaleSessionError(error) || handledRef.current) return
      handledRef.current = true
      reportError({
        code: 'session_reset_required',
        cause: error,
        context: createErrorContext({
          feature: 'core',
          screen: 'QueryProvider',
          action: 'stale_session',
        }),
        onDismiss: () => {
          handledRef.current = false
          void signOut()
        },
      })
    },
    [reportError, signOut],
  )

  const client = useMemo(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onError: handleStaleSessionError,
        }),
        mutationCache: new MutationCache({
          onError: handleStaleSessionError,
        }),
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
          mutations: {
            retry: 0,
          },
        },
      }),
    [handleStaleSessionError],
  )

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
