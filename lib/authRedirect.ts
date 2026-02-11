import * as Linking from 'expo-linking'

const webBaseUrl = process.env.EXPO_PUBLIC_WEB_BASE_URL?.replace(/\/$/, '')

export const authRedirectUrl = webBaseUrl
  ? `${webBaseUrl}/auth/callback/`
  : Linking.createURL('auth/callback')
