export type SharedRecipeSnapshot = {
  id: string
  title: string
  description: string
  cook_time: string
  servings: string
  image_path: string | null
  category: string
  tags: string[]
  ingredients: string[]
  steps: string[]
}
