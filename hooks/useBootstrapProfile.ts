import { useEffect, useState } from 'react'

import { useSupabase } from '@/providers/SupabaseProvider'

export const useBootstrapProfile = () => {
  const { supabase, user, signOut } = useSupabase()
  const [profileReady, setProfileReady] = useState(true)

  useEffect(() => {
    if (!user?.id) {
      setProfileReady(true)
      return
    }
    let cancelled = false

    const run = async () => {
      try {
        setProfileReady(false)
        const { data: existing, error: readError } = await supabase
          .from('profiles')
          .select('id')
          .eq('id', user.id)
          .maybeSingle()

        if (readError) throw readError
        if (existing?.id) return

        const { error: insertError } = await supabase.from('profiles').insert({ id: user.id })
        if (!insertError || insertError.code === '23505') return

        const code = (insertError as { code?: string } | null)?.code
        if (code === '23503') {
          await signOut()
        } else {
          // eslint-disable-next-line no-console
          console.error('Failed to bootstrap profile', insertError)
        }
      } catch (error) {
        if (cancelled) return
        const code = (error as { code?: string } | null)?.code
        if (code === '23503') {
          await signOut()
        } else {
          // eslint-disable-next-line no-console
          console.error('Failed to bootstrap profile', error)
        }
      } finally {
        if (!cancelled) {
          setProfileReady(true)
        }
      }
    }

    run()

    return () => {
      cancelled = true
    }
  }, [supabase, user?.id, signOut])

  return { profileReady }
}
