import { Redirect, useLocalSearchParams } from 'expo-router'

export default function RecipesCategoryRoute() {
  const { category } = useLocalSearchParams<{ category?: string }>()

  if (!category) {
    return <Redirect href="/recipes" />
  }

  return <Redirect href={{ pathname: '/recipes', params: { category } }} />
}
