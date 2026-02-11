import { Ionicons } from '@expo/vector-icons'
import { Image, Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { useMemo, useState } from 'react'

import { Input } from '@/components/ui/Input'
import { filterRecipes } from '@/features/recipes/recipeSearch'

type Recipe = {
  id: string
  title: string
  description: string
  category: string
  cookTime: string
  imageUrl: string
  tags: string[]
  createdAt: string
}

type RecipePickerModalProps = {
  visible: boolean
  onClose: () => void
  onSelect: (recipeId: string) => void
  recipes: Recipe[]
  isLoading?: boolean
}

export const RecipePickerModal = ({
  visible,
  onClose,
  onSelect,
  recipes,
  isLoading,
}: RecipePickerModalProps) => {
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  const categories = useMemo(() => {
    const values = recipes
      .map((recipe) => recipe.category)
      .filter((category) => category.length > 0)
    return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b))
  }, [recipes])

  const recentRecipes = useMemo(() => {
    return [...recipes]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10)
  }, [recipes])

  const hasActiveFilters = search.trim().length > 0 || selectedCategory !== null

  const filteredRecipes = useMemo(
    () =>
      filterRecipes({
        recipes,
        search,
        category: selectedCategory,
      }),
    [recipes, search, selectedCategory],
  )

  const visibleRecipes = hasActiveFilters ? filteredRecipes : recentRecipes
  const showEmptyState = recipes.length === 0
  const showNoMatches = !showEmptyState && visibleRecipes.length === 0

  const resetFilters = () => {
    setSearch('')
    setSelectedCategory(null)
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/50">
        <Pressable className="h-1/4" onPress={onClose} />
        <View className="max-h-[75%] rounded-t-3xl bg-[#FFFAEB]">
          <View className="flex-row items-center justify-between border-b border-[#E6D6C7] px-5 py-4">
            <Text className="text-lg font-semibold text-[#3B2A26]">Choose a Recipe</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Ionicons name="close" size={24} color="#9F8B86" />
            </Pressable>
          </View>

          <ScrollView className="px-5 py-4">
            <View className="mb-4 rounded-2xl border border-[#E6D6C7] bg-[#F0F0F0] p-3">
              <Input
                value={search}
                onChangeText={setSearch}
                placeholder="Search recipes"
                returnKeyType="search"
              />
              {categories.length > 0 ? (
                <View className="mt-3">
                  <Text className="text-sm font-medium uppercase text-[#9F8B86]">Category</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-2">
                    <Pressable
                      onPress={() => setSelectedCategory(null)}
                      className={`mr-2 rounded-full border px-3 py-1 ${
                        selectedCategory === null
                          ? 'border-[#B84B30] bg-[#B84B30]'
                          : 'border-[#E6D6C7] bg-[#FFFAEB]'
                      }`}
                    >
                      <Text
                        className={`text-sm font-medium ${
                          selectedCategory === null ? 'text-[#FFFAEB]' : 'text-[#9F8B86]'
                        }`}
                      >
                        All
                      </Text>
                    </Pressable>
                    {categories.map((category) => {
                      const isActive = selectedCategory === category
                      return (
                        <Pressable
                          key={category}
                          onPress={() => setSelectedCategory(category)}
                          className={`mr-2 rounded-full border px-3 py-1 ${
                            isActive
                              ? 'border-[#B84B30] bg-[#B84B30]'
                              : 'border-[#E6D6C7] bg-[#FFFAEB]'
                          }`}
                        >
                          <Text
                            className={`text-sm font-medium ${
                              isActive ? 'text-[#FFFAEB]' : 'text-[#9F8B86]'
                            }`}
                          >
                            {category}
                          </Text>
                        </Pressable>
                      )
                    })}
                  </ScrollView>
                </View>
              ) : null}
              {hasActiveFilters ? (
                <Pressable onPress={resetFilters} className="mt-2 self-start">
                  <Text className="text-sm font-semibold text-[#B84B30]">Clear filters</Text>
                </Pressable>
              ) : (
                <Text className="mt-2 text-sm text-[#9F8B86]">
                  Showing your 10 most recent recipes.
                </Text>
              )}
            </View>

            {showEmptyState ? (
              <View className="items-center py-8">
                <Ionicons name="restaurant-outline" size={48} color="#E6D6C7" />
                <Text className="mt-4 text-center text-base text-[#9F8B86]">
                  No recipes yet.{'\n'}Add some recipes first!
                </Text>
              </View>
            ) : showNoMatches ? (
              <View className="items-center py-8">
                <Ionicons name="search-outline" size={48} color="#E6D6C7" />
                <Text className="mt-4 text-center text-base text-[#9F8B86]">
                  No recipes match your filters.
                </Text>
              </View>
            ) : (
              visibleRecipes.map((recipe) => (
                <Pressable
                  key={recipe.id}
                  onPress={() => onSelect(recipe.id)}
                  disabled={isLoading}
                  className="mb-3 flex-row items-center rounded-2xl border border-[#E6D6C7] bg-[#F0F0F0] p-3 active:bg-[#E6D6C7]"
                >
                  {recipe.imageUrl ? (
                    <Image
                      source={{ uri: recipe.imageUrl }}
                      className="h-14 w-14 rounded-xl"
                      resizeMode="cover"
                      style={{ width: 56, height: 56 }}
                    />
                  ) : (
                    <View className="h-14 w-14 items-center justify-center rounded-xl bg-[#E6D6C7]">
                      <Ionicons name="restaurant-outline" size={22} color="#9F8B86" />
                    </View>
                  )}
                  <View className="ml-3 flex-1">
                    <Text className="text-base font-semibold text-[#3B2A26]">{recipe.title}</Text>
                    {recipe.cookTime && (
                      <Text className="mt-0.5 text-sm text-[#9F8B86]">{recipe.cookTime}</Text>
                    )}
                    {recipe.tags.length > 0 && (
                      <View className="mt-1.5 flex-row flex-wrap">
                        {recipe.tags.slice(0, 2).map((tag) => (
                          <View
                            key={tag}
                            className="mb-1 mr-1 rounded-full bg-[#FFFAEB] px-2 py-0.5"
                          >
                            <Text className="text-xs text-[#9F8B86]">{tag}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                  <Ionicons name="add-circle-outline" size={22} color="#B84B30" />
                </Pressable>
              ))
            )}
            <View className="h-8" />
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}
