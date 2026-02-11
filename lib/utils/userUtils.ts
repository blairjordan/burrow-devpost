export const getInitials = (name: string) => {
  const trimmed = name.trim()
  if (!trimmed) return '?'
  const parts = trimmed.split(/\s+/).slice(0, 2)
  return parts.map((p) => p.slice(0, 1).toUpperCase()).join('')
}
