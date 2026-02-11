import { useState } from 'react'
import { Pressable, ScrollView, Switch, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import { Input } from '@/components/ui/Input'
import { DIETARY_TAGS, useFilterStore } from './useFilterStore'

export const FiltersScreen = ({ onClose }: { onClose?: () => void }) => {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const {
    filters,
    setFavoritesOnly,
    setRecentlyAddedOnly,
    addTag,
    removeTag,
    setDietaryFilter,
    resetFilters,
  } = useFilterStore()

  const [localTag, setLocalTag] = useState('')
  const [showDietary, setShowDietary] = useState(true)

  const dietaryOptions = [
    { key: 'glutenFree', label: 'Gluten free' },
    { key: 'dairyFree', label: 'Dairy free' },
    { key: 'nutFree', label: 'Nut free' },
    { key: 'vegetarian', label: 'Vegetarian' },
    { key: 'vegan', label: 'Vegan' },
  ] as const

  const handleClose = () => {
    onClose?.()
    if (!onClose) {
      router.back()
    }
  }

  const handleReset = () => {
    resetFilters()
    setLocalTag('')
  }

  const inputTextStyle = { fontSize: 14, lineHeight: 18 }

  return (
    <ScrollView
      className="flex-1 bg-[#F0F0F0]"
      keyboardShouldPersistTaps="handled"
      stickyHeaderIndices={[0]}
      contentInsetAdjustmentBehavior="automatic"
      bounces={false}
      alwaysBounceVertical={false}
      contentContainerStyle={{
        paddingBottom: 16 + insets.bottom,
      }}
    >
      <View className="border-b border-[#E6D6C7] bg-[#F0F0F0] pb-5 pt-4">
        <View className="flex-row items-center justify-between px-4">
          <Pressable onPress={handleClose} hitSlop={10}>
            <Text className="text-base text-[#B84B30]">Close</Text>
          </Pressable>
          <Text className="text-lg font-semibold text-[#3B2A26]">Filters</Text>
          <Pressable onPress={handleReset} hitSlop={10}>
            <Text className="text-base text-[#B84B30]">Reset</Text>
          </Pressable>
        </View>
      </View>

      <View className="gap-4 px-4 pt-4">
        <View className="rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-3">
          <View className="flex-row items-center gap-2">
            <Ionicons name="pricetag-outline" size={14} color="#9F8B86" />
            <Text className="text-xs font-medium uppercase text-[#9F8B86]">Tags</Text>
          </View>
          <View className="mt-2 gap-3">
            <Text className="text-sm font-medium text-[#3B2A26]">Add tags</Text>
            <Input
              value={localTag}
              onChangeText={setLocalTag}
              placeholder="Add a tag"
              autoCapitalize="words"
              style={inputTextStyle}
            />
            <Pressable
              onPress={() => {
                addTag(localTag)
                setLocalTag('')
              }}
              className="items-center"
            >
              <Text className="text-xs font-semibold text-[#B84B30]">Add tag</Text>
            </Pressable>
            {filters.tags.length ? (
              <View className="flex-row flex-wrap">
                {filters.tags.map((tag) => (
                  <Pressable
                    key={tag}
                    onPress={() => removeTag(tag)}
                    className="mb-2 mr-2 flex-row items-center rounded-full border border-[#E6D6C7] bg-[#FDF2DA] px-3 py-1"
                  >
                    <Text className="text-xs font-medium text-[#9F8B86]">#{tag}</Text>
                    <Text className="ml-2 text-xs font-semibold text-[#B84B30]">✕</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        </View>

        <View className="rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-3">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-sm font-medium text-[#3B2A26]">Favorites only</Text>
              <Text className="text-xs text-[#9F8B86]">Keep your saved recipes close</Text>
            </View>
            <Switch
              value={filters.favoritesOnly}
              onValueChange={setFavoritesOnly}
              trackColor={{ false: '#D9CFC2', true: '#B84B30' }}
              thumbColor={filters.favoritesOnly ? '#FFF7E4' : '#F0F0F0'}
              ios_backgroundColor="#D9CFC2"
            />
          </View>
          <View className="mt-4 flex-row items-center justify-between">
            <View>
              <Text className="text-sm font-medium text-[#3B2A26]">Recently added</Text>
              <Text className="text-xs text-[#9F8B86]">Show recipes added in the last week</Text>
            </View>
            <Switch
              value={filters.recentlyAddedOnly}
              onValueChange={setRecentlyAddedOnly}
              trackColor={{ false: '#D9CFC2', true: '#B84B30' }}
              thumbColor={filters.recentlyAddedOnly ? '#FFF7E4' : '#F0F0F0'}
              ios_backgroundColor="#D9CFC2"
            />
          </View>
        </View>

        <View className="rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-4">
          <Pressable
            className="flex-row items-center justify-between"
            onPress={() => setShowDietary((current) => !current)}
          >
            <View className="flex-row items-center gap-2">
              <Ionicons name="leaf-outline" size={14} color="#9F8B86" />
              <Text className="text-xs font-medium uppercase text-[#9F8B86]">
                Dietary preferences
              </Text>
            </View>
            <Text className="text-xs font-medium text-[#B84B30]">
              {showDietary ? 'Hide' : 'Show'}
            </Text>
          </Pressable>
          {showDietary ? (
            <View className="mt-4 gap-4">
              {dietaryOptions.map((option) => (
                <View key={option.key} className="flex-row items-center justify-between">
                  <Text className="text-sm font-medium text-[#3B2A26]">{option.label}</Text>
                  <Switch
                    value={filters.dietary[option.key]}
                    onValueChange={(value) => setDietaryFilter(option.key, value)}
                    trackColor={{ false: '#D9CFC2', true: '#B84B30' }}
                    thumbColor={filters.dietary[option.key] ? '#FFF7E4' : '#F0F0F0'}
                    ios_backgroundColor="#D9CFC2"
                  />
                </View>
              ))}
              <Text className="text-xs text-[#9F8B86]">
                Dietary preferences map to fixed tags like {DIETARY_TAGS.glutenFree} and{' '}
                {DIETARY_TAGS.vegan}.
              </Text>
            </View>
          ) : (
            <Text className="mt-3 text-xs text-[#9F8B86]">
              Tap to view gluten free, dairy free, nut free, and more.
            </Text>
          )}
        </View>
      </View>
    </ScrollView>
  )
}
