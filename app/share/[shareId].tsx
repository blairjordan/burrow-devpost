import { useLocalSearchParams } from 'expo-router'

import { SharedRecipeScreen } from '@/features/recipes/SharedRecipeScreen'

export default function SharedRecipeRoute() {
  const { shareId } = useLocalSearchParams<{ shareId?: string }>()

  if (!shareId) return null
  return <SharedRecipeScreen shareId={shareId} />
}
