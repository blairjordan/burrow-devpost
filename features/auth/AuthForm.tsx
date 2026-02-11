import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useState } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { authRedirectUrl } from '@/lib/authRedirect'
import type { AppErrorCode } from '@/lib/errors'
import { createAppError } from '@/lib/errors'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useSupabase } from '@/providers/SupabaseProvider'

const AUTH_SCREEN_SEEN_KEY = 'auth_screen_seen_v1'

export const AuthForm = () => {
  const { supabase } = useSupabase()
  const { reportWarning } = useErrorReporter()
  const minPasswordLength = 8
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [pendingEmail, setPendingEmail] = useState<string | null>(null)
  const [resetEmailSent, setResetEmailSent] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)

  const hasPasswordDigit = /\d/.test(password)
  const hasPasswordLetter = /[A-Za-z]/.test(password)
  const isPasswordTooShort = mode === 'signup' && password.length < minPasswordLength
  const isPasswordMissingRequirement =
    mode === 'signup' && (!hasPasswordDigit || !hasPasswordLetter)
  const isEmailAuthDisabled =
    isLoading || !email || !password || isPasswordTooShort || isPasswordMissingRequirement
  const isForgotDisabled = isLoading || !email

  useEffect(() => {
    let mounted = true

    const loadInitialMode = async () => {
      try {
        const hasSeenAuthScreen = await AsyncStorage.getItem(AUTH_SCREEN_SEEN_KEY)
        if (!mounted) return

        setMode(hasSeenAuthScreen ? 'signin' : 'signup')

        if (!hasSeenAuthScreen) {
          await AsyncStorage.setItem(AUTH_SCREEN_SEEN_KEY, 'true')
        }
      } catch {
        if (!mounted) return
        setMode('signup')
      }
    }

    void loadInitialMode()

    return () => {
      mounted = false
    }
  }, [])

  const isEmailUnconfirmedError = (error: unknown) => {
    const code = String((error as { code?: string }).code ?? '')
    const message = String((error as { message?: string }).message ?? '').toLowerCase()
    return code === 'email_not_confirmed' || message.includes('email not confirmed')
  }

  const handleFailure = (code: AppErrorCode, action: string, error: unknown) => {
    const appError = createAppError({
      code,
      cause: error,
      context: { source: 'AuthForm', action },
    })
    setMessage(appError.message)
    reportWarning({
      code,
      cause: error,
      context: { source: 'AuthForm', action },
    })
  }

  const handleSubmit = async () => {
    if (mode === 'signup') {
      if (password.length < minPasswordLength) {
        return
      }
      if (!hasPasswordDigit || !hasPasswordLetter) {
        return
      }
    }
    setIsLoading(true)
    setMessage(null)

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: authRedirectUrl,
          },
        })
        if (error) throw error
        if (!data.session) {
          setPendingEmail(email)
          return
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        if (error) throw error
      }
    } catch (error) {
      if (mode === 'signin' && isEmailUnconfirmedError(error)) {
        handleFailure('auth_email_unconfirmed', mode, error)
        setPendingEmail(email)
        return
      }
      handleFailure(mode === 'signup' ? 'auth_signup_failed' : 'auth_signin_failed', mode, error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleResend = async () => {
    if (!pendingEmail) return
    if (resendCooldown > 0) return
    setIsLoading(true)
    setMessage(null)

    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: pendingEmail,
      })
      if (error) throw error
      setMessage('Confirmation email sent.')
      setResendCooldown(30)
    } catch (error) {
      handleFailure('auth_email_resend_failed', 'resend', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = setTimeout(() => {
      setResendCooldown((current) => Math.max(0, current - 1))
    }, 1000)
    return () => clearTimeout(timer)
  }, [resendCooldown])

  const handleForgotPassword = async () => {
    setIsLoading(true)
    setMessage(null)

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: authRedirectUrl,
        },
      })
      if (error) throw error
      setResetEmailSent(true)
    } catch (error) {
      handleFailure('auth_password_reset_failed', 'forgot', error)
    } finally {
      setIsLoading(false)
    }
  }

  if (resetEmailSent) {
    return (
      <View className="gap-5">
        <View>
          <Text className="text-3xl text-[#2F3D34]" style={{ fontFamily: 'Bebas Neue' }}>
            Check your email
          </Text>
          <Text className="mt-1 text-sm text-[#9F8B86]">
            We sent a login link to {email}. Open it to sign in automatically, then you can update
            your password in Settings.
          </Text>
        </View>

        <Button
          className="w-full"
          variant="secondary"
          onPress={() => {
            setResetEmailSent(false)
            setMode('signin')
            setMessage(null)
          }}
        >
          Back to sign in
        </Button>
      </View>
    )
  }

  if (mode === 'forgot') {
    return (
      <View className="gap-5">
        <View>
          <Text className="text-3xl text-[#2F3D34]" style={{ fontFamily: 'Bebas Neue' }}>
            Forgot password?
          </Text>
          <Text className="mt-1 text-sm text-[#9F8B86]">
            Enter your email and we'll send you a login link.
          </Text>
        </View>

        <View className="gap-2">
          <Text className="text-sm text-[#3B2A26]">Email</Text>
          <Input
            autoCapitalize="none"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
          />
        </View>

        <Button
          className="w-full"
          onPress={handleForgotPassword}
          isLoading={isLoading}
          disabled={isForgotDisabled}
        >
          Send login link
        </Button>

        <Button
          className="w-full"
          variant="secondary"
          onPress={() => {
            setMode('signin')
            setMessage(null)
          }}
          disabled={isLoading}
        >
          Back to sign in
        </Button>

        {message && <Text className="text-sm text-center text-[#9F8B86]">{message}</Text>}
      </View>
    )
  }

  if (pendingEmail) {
    return (
      <View className="gap-5">
        <View>
          <Text className="text-3xl text-[#2F3D34]" style={{ fontFamily: 'Bebas Neue' }}>
            Check your email
          </Text>
          <Text className="mt-1 text-sm text-[#9F8B86]">
            We sent a confirmation link to {pendingEmail}. Open it to finish creating your account.
          </Text>
        </View>

        <Button className="w-full" onPress={handleResend} isLoading={isLoading}>
          {resendCooldown > 0
            ? `Resend available in ${resendCooldown}s`
            : 'Resend confirmation email'}
        </Button>

        <Button
          className="w-full"
          variant="secondary"
          onPress={() => {
            setPendingEmail(null)
            setMode('signin')
            setMessage(null)
            setResendCooldown(0)
          }}
          disabled={isLoading}
        >
          Back to sign in
        </Button>

        {message && <Text className="text-sm text-center text-[#9F8B86]">{message}</Text>}
      </View>
    )
  }

  return (
    <View className="gap-5">
      <View>
        <Text className="text-3xl text-[#2F3D34]" style={{ fontFamily: 'Bebas Neue' }}>
          {mode === 'signup' ? 'Sign up' : 'Welcome back'}
        </Text>
        <Text className="mt-1 text-sm text-[#9F8B86]">Use email + password to continue.</Text>
      </View>

      <View className="gap-2">
        <Text className="text-sm text-[#3B2A26]">Email</Text>
        <Input
          autoCapitalize="none"
          autoComplete="email"
          placeholder="Enter your email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
        />
      </View>

      <View className="gap-2">
        <Text className="text-sm text-[#3B2A26]">Create a password</Text>
        <Input
          secureTextEntry
          autoCapitalize="none"
          placeholder="Create a password"
          value={password}
          onChangeText={setPassword}
        />
        {mode === 'signup' && (
          <Text className="text-sm text-[#9F8B86]">
            {isPasswordTooShort
              ? `Password must be at least ${minPasswordLength} characters.`
              : !hasPasswordDigit
                ? 'Password must include at least one number.'
                : !hasPasswordLetter
                  ? 'Password must include at least one letter.'
                  : ''}
          </Text>
        )}
        {mode === 'signin' && (
          <TouchableOpacity className="mt-2" onPress={() => setMode('forgot')}>
            <Text className="text-sm text-[#B84B30] underline">Forgot password?</Text>
          </TouchableOpacity>
        )}
      </View>

      <Button
        className="w-full"
        onPress={handleSubmit}
        isLoading={isLoading}
        disabled={isEmailAuthDisabled}
      >
        {mode === 'signup' ? 'Create account' : 'Sign in'}
      </Button>

      {message && <Text className="text-sm text-center text-[#9F8B86]">{message}</Text>}

      <View className="flex-row justify-center gap-1">
        <Text className="text-sm text-[#9F8B86]">
          {mode === 'signup' ? 'Already have an account?' : 'Need an account?'}
        </Text>
        <TouchableOpacity onPress={() => setMode(mode === 'signup' ? 'signin' : 'signup')}>
          <Text className="text-sm text-[#B84B30] underline">
            {mode === 'signup' ? 'Sign in' : 'Sign up'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}
