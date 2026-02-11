const shareBaseUrl = process.env.EXPO_PUBLIC_WEB_BASE_URL ?? 'https://burrow.recipes'
const normalizedShareBaseUrl = shareBaseUrl.replace(/\/$/, '')

export const buildShareUrl = (shareSlug: string) => `${normalizedShareBaseUrl}/share/${shareSlug}`
