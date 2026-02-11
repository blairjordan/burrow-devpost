import { Ionicons } from '@expo/vector-icons'
import type * as ImagePicker from 'expo-image-picker'
import { useEffect, useMemo, useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { ReorderableList, reorderItems, useReorderableDrag } from '@/components/ui/ReorderableList'
import { ProfileImagePickerCard } from '@/components/profile/ProfileImagePickerCard'
import { pickImageFromLibrary } from '@/lib/imageProcessing'

const TITLE_LIMIT = 80
const DESCRIPTION_LIMIT = 220
const SHORT_TEXT_LIMIT = 20
const TAG_LIMIT = 30
const INGREDIENT_LIMIT = 120
const STEP_LIMIT = 200
const MAX_STEP_COUNT = 100

const createInstructionId = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`

type Instruction = { id: string; body: string }

export type RecipeCategory = {
  id: string
  slug: string
  label: string
  imageUrl: string
}

export type RecipeFormValues = {
  title: string
  description: string
  cookTime: string
  servings: string
  tags: string[]
  ingredients: string[]
  instructions: string[]
  imagePath?: string | null
  imageUrl?: string
  categoryId?: string | null
}

export type RecipeFormSubmit = RecipeFormValues & {
  imageDraft: ImagePicker.ImagePickerAsset | null
}

type RecipeFormProps = {
  initialKey: string
  initialValues: RecipeFormValues
  isSaving: boolean
  screenTitle: string
  submitLabel: string
  onCancel: () => void
  onSubmit: (values: RecipeFormSubmit) => Promise<void> | void
  onImageError?: (error: unknown) => void
  onDelete?: () => void
  isDeleting?: boolean
  categories?: RecipeCategory[]
}

const InstructionDragHandle = ({ label }: { label: string }) => {
  const drag = useReorderableDrag()
  return (
    <Pressable onLongPress={drag} hitSlop={12} className="flex-row items-center">
      <Ionicons name="reorder-two-outline" size={18} color="#9F8B86" />
      <Text className="ml-2 text-xs uppercase tracking-[2px] text-[#9F8B86]">{label}</Text>
    </Pressable>
  )
}

export const RecipeForm = ({
  initialKey,
  initialValues,
  isSaving,
  screenTitle,
  submitLabel,
  onCancel,
  onSubmit,
  onImageError,
  onDelete,
  isDeleting,
  categories = [],
}: RecipeFormProps) => {
  const insets = useSafeAreaInsets()
  const isWeb = Platform.OS === 'web'
  const [title, setTitle] = useState(initialValues.title)
  const [description, setDescription] = useState(initialValues.description)
  const [cookTime, setCookTime] = useState(initialValues.cookTime)
  const [servings, setServings] = useState(initialValues.servings)
  const [tags, setTags] = useState(initialValues.tags)
  const [tagDraft, setTagDraft] = useState('')
  const [ingredients, setIngredients] = useState<string[]>(initialValues.ingredients)
  const [instructions, setInstructions] = useState<Instruction[]>([])
  const [imagePath, setImagePath] = useState<string | null>(initialValues.imagePath ?? null)
  const [imageUrl, setImageUrl] = useState(initialValues.imageUrl ?? '')
  const [imageDraft, setImageDraft] = useState<ImagePicker.ImagePickerAsset | null>(null)
  const [categoryId, setCategoryId] = useState<string | null>(initialValues.categoryId ?? null)

  useEffect(() => {
    setTitle(initialValues.title)
    setDescription(initialValues.description)
    setCookTime(initialValues.cookTime)
    setServings(initialValues.servings)
    setTags(initialValues.tags)
    setTagDraft('')
    setIngredients(initialValues.ingredients.length ? initialValues.ingredients : [''])
    setInstructions(
      initialValues.instructions.length
        ? initialValues.instructions.map((step) => ({ id: createInstructionId(), body: step }))
        : [{ id: createInstructionId(), body: '' }],
    )
    setImagePath(initialValues.imagePath ?? null)
    setImageUrl(initialValues.imageUrl ?? '')
    setImageDraft(null)
    setCategoryId(initialValues.categoryId ?? null)
  }, [initialKey, initialValues])

  const canSave = useMemo(
    () => title.trim().length > 0 && description.trim().length > 0,
    [description, title],
  )
  const deleteDisabled = isSaving || Boolean(isDeleting)

  const handleAddTag = () => {
    const nextTag = tagDraft.trim().slice(0, TAG_LIMIT)
    if (!nextTag) return
    if (tags.some((tag) => tag.toLowerCase() === nextTag.toLowerCase())) {
      setTagDraft('')
      return
    }
    setTags((current) => [...current, nextTag])
    setTagDraft('')
  }

  const handleRemoveTag = (index: number) => {
    setTags((current) => current.filter((_, tagIndex) => tagIndex !== index))
  }

  const handleIngredientChange = (index: number, value: string) => {
    setIngredients((current) =>
      current.map((ingredient, ingredientIndex) =>
        ingredientIndex === index ? value : ingredient,
      ),
    )
  }

  const handleInstructionChange = (index: number | undefined, value: string) => {
    if (typeof index !== 'number') return
    setInstructions((current) =>
      current.map((instruction, instructionIndex) =>
        instructionIndex === index ? { ...instruction, body: value } : instruction,
      ),
    )
  }

  const handleChangeImage = async () => {
    if (isSaving) return
    try {
      const asset = await pickImageFromLibrary()
      if (!asset?.uri) return
      setImageDraft(asset)
    } catch (error) {
      onImageError?.(error)
    }
  }

  const handlePasteImage = async () => {
    if (isSaving || !isWeb) return
    try {
      const clipboardItems = await navigator.clipboard.read()
      for (const item of clipboardItems) {
        const imageType = item.types.find((type) => type.startsWith('image/'))
        if (imageType) {
          const blob = await item.getType(imageType)
          const url = URL.createObjectURL(blob)
          // Create an asset-like object for the form
          setImageDraft({
            uri: url,
            width: 0,
            height: 0,
            mimeType: imageType,
            fileName: `pasted-image.${imageType.split('/')[1] || 'png'}`,
          } as ImagePicker.ImagePickerAsset)
          return
        }
      }
      // No image found in clipboard
      onImageError?.(new Error('No image found in clipboard'))
    } catch (error) {
      onImageError?.(error)
    }
  }

  const handleAddStep = () => {
    setInstructions((current) =>
      current.length >= MAX_STEP_COUNT
        ? current
        : [...current, { id: createInstructionId(), body: '' }],
    )
  }

  const normalizeTags = (values: string[]) => {
    const trimmed = values.map((tag) => tag.trim().slice(0, TAG_LIMIT)).filter((tag) => tag.length)
    return Array.from(new Set(trimmed.map((tag) => tag.toLowerCase()))).map(
      (tag) => trimmed.find((item) => item.toLowerCase() === tag) ?? tag,
    )
  }

  const handleSubmit = async () => {
    if (!canSave || isSaving) return
    const normalizedTags = normalizeTags(tags)
    const normalizedIngredients = ingredients.map((ingredient) => ingredient.trim()).filter(Boolean)
    const normalizedInstructions = instructions
      .map((instruction) => instruction.body.trim())
      .filter(Boolean)
      .slice(0, MAX_STEP_COUNT)
    await onSubmit({
      title: title.trim(),
      description: description.trim(),
      cookTime: cookTime.trim(),
      servings: servings.trim(),
      tags: normalizedTags,
      ingredients: normalizedIngredients,
      instructions: normalizedInstructions,
      imagePath,
      imageUrl,
      imageDraft,
      categoryId,
    })
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F0F0F0]">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View className="px-5 pb-3 pt-4">
          <View className="flex-row items-center justify-between">
            <Pressable onPress={onCancel} className="active:opacity-70">
              <Ionicons name="close" size={26} color="#3B2A26" />
            </Pressable>
            <Text className="text-2xl text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
              {screenTitle}
            </Text>
            {onDelete ? (
              <Pressable onPress={onDelete} disabled={deleteDisabled} className="active:opacity-70">
                <Ionicons name="trash-outline" size={22} color="#C2412D" />
              </Pressable>
            ) : (
              <View className="w-6" />
            )}
          </View>
        </View>

        {isWeb ? (
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingBottom: 32 + insets.bottom, paddingHorizontal: 20 }}
            keyboardShouldPersistTaps="handled"
          >
            <ProfileImagePickerCard
              title="Recipe photo"
              imageUrl={imageDraft?.uri ?? imageUrl}
              onPress={() => void handleChangeImage()}
              isBusy={isSaving}
              placeholderIcon="image-outline"
              actionLabel={imageDraft ? 'Replace photo' : undefined}
              imageClassName="h-44 w-44"
              className="mb-2"
              titleClassName="text-sm text-[#9F8B86]"
            />
            <Pressable
              onPress={() => void handlePasteImage()}
              disabled={isSaving}
              className="mb-4 flex-row items-center justify-center rounded-full border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-2 active:opacity-80"
            >
              <Ionicons name="clipboard-outline" size={16} color="#B84B30" />
              <Text className="ml-2 text-xs font-semibold text-[#B84B30]">
                Paste from clipboard
              </Text>
            </Pressable>

            <Card className="bg-[#FFFAEB]">
              <View className="gap-4">
                <View className="gap-2">
                  <Text className="text-sm text-[#9F8B86]">Title</Text>
                  <Input
                    value={title}
                    onChangeText={setTitle}
                    placeholder="Recipe title"
                    maxLength={TITLE_LIMIT}
                    autoCapitalize="words"
                    returnKeyType="next"
                  />
                </View>
                <View className="gap-2">
                  <Text className="text-sm text-[#9F8B86]">Description</Text>
                  <TextInput
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Short description"
                    multiline
                    maxLength={DESCRIPTION_LIMIT}
                    textAlignVertical="top"
                    className="w-full rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-3 text-[#3B2A26]"
                    placeholderTextColor="#9F8B86"
                    style={{ minHeight: 90, fontSize: 16, lineHeight: 20 }}
                  />
                </View>
                <View className="flex-row gap-3">
                  <View className="flex-1 gap-2">
                    <Text className="text-sm text-[#9F8B86]">Cook time</Text>
                    <Input
                      value={cookTime}
                      onChangeText={setCookTime}
                      placeholder="e.g. 25 mins"
                      maxLength={SHORT_TEXT_LIMIT}
                      autoCorrect={false}
                      autoCapitalize="none"
                    />
                  </View>
                  <View className="flex-1 gap-2">
                    <Text className="text-sm text-[#9F8B86]">Servings</Text>
                    <Input
                      value={servings}
                      onChangeText={setServings}
                      placeholder="e.g. 4 people"
                      maxLength={SHORT_TEXT_LIMIT}
                      autoCorrect={false}
                      autoCapitalize="none"
                    />
                  </View>
                </View>
                {categories.length > 0 && (
                  <View className="gap-2">
                    <Text className="text-sm text-[#9F8B86]">Category</Text>
                    <View className="flex-row flex-wrap gap-2">
                      {categories.map((cat) => (
                        <Pressable
                          key={cat.id}
                          onPress={() => setCategoryId(categoryId === cat.id ? null : cat.id)}
                          className={`rounded-full border px-4 py-2 ${
                            categoryId === cat.id
                              ? 'border-[#B84B30] bg-[#B84B30]'
                              : 'border-[#E6D6C7] bg-[#FDF2DA]'
                          }`}
                        >
                          <Text
                            className={`text-xs font-medium ${
                              categoryId === cat.id ? 'text-white' : 'text-[#9F8B86]'
                            }`}
                          >
                            {cat.label}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            </Card>

            <Card className="mt-4 bg-[#FFFAEB]">
              <View className="gap-3">
                <Text className="text-sm text-[#9F8B86]">Tags</Text>
                <View className="flex-row flex-wrap">
                  {tags.map((tag, index) => (
                    <View
                      key={`${tag}-${index}`}
                      className="mb-2 mr-2 flex-row items-center rounded-full border border-[#E6D6C7] bg-[#FDF2DA] px-3 py-1"
                    >
                      <Text className="text-xs font-medium text-[#9F8B86]">{tag}</Text>
                      <Pressable
                        onPress={() => handleRemoveTag(index)}
                        hitSlop={10}
                        className="ml-1 h-6 w-6 items-center justify-center"
                      >
                        <Ionicons name="close" size={12} color="#9F8B86" />
                      </Pressable>
                    </View>
                  ))}
                </View>
                <View className="flex-row items-center gap-2">
                  <Input
                    value={tagDraft}
                    onChangeText={setTagDraft}
                    placeholder="Add tag"
                    maxLength={TAG_LIMIT}
                    onSubmitEditing={handleAddTag}
                    className="flex-1"
                    autoCapitalize="words"
                  />
                  <Pressable
                    onPress={handleAddTag}
                    className="h-10 w-10 items-center justify-center rounded-full border border-[#E6D6C7] bg-[#FDF2DA]"
                  >
                    <Ionicons name="add" size={16} color="#B84B30" />
                  </Pressable>
                </View>
              </View>
            </Card>

            <Card className="mt-4 bg-[#FFFAEB]">
              <View className="gap-3">
                <Text className="text-sm text-[#9F8B86]">Ingredients</Text>
                {ingredients.map((ingredient, index) => (
                  <View
                    key={`ingredient-${index}`}
                    className="flex-row items-center rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] px-3 py-2"
                  >
                    <Input
                      value={ingredient}
                      onChangeText={(value) => handleIngredientChange(index, value)}
                      placeholder="Add ingredient"
                      maxLength={INGREDIENT_LIMIT}
                      className="flex-1 border-0 px-0"
                    />
                    <Pressable
                      onPress={() =>
                        setIngredients((current) =>
                          current.filter((_, ingredientIndex) => ingredientIndex !== index),
                        )
                      }
                      hitSlop={10}
                      className="ml-2 h-10 w-10 items-center justify-center rounded-full bg-white/70"
                    >
                      <Ionicons name="trash-outline" size={18} color="#C2412D" />
                    </Pressable>
                  </View>
                ))}
                <Pressable
                  onPress={() => setIngredients((current) => [...current, ''])}
                  className="flex-row items-center justify-center rounded-2xl border border-dashed border-[#E6D6C7] bg-white/70 py-3"
                >
                  <Ionicons name="add" size={16} color="#B84B30" />
                  <Text className="ml-2 text-xs font-semibold text-[#B84B30]">Add ingredient</Text>
                </Pressable>
              </View>
            </Card>

            <Card className="mt-4 bg-[#FFFAEB]">
              <View className="gap-3">
                <View className="gap-2">
                  <Text className="text-sm text-[#9F8B86]">Instructions</Text>
                  <Text className="text-xs text-[#9F8B86]">
                    {isWeb ? 'Use the arrows to reorder steps.' : 'Long press and drag to reorder.'}
                  </Text>
                </View>
                {instructions.map((instruction, index) => {
                  const canMoveUp = index > 0
                  const canMoveDown = index < instructions.length - 1
                  return (
                    <View
                      key={instruction.id}
                      className="mb-3 rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] px-3 py-2"
                    >
                      <View className="flex-row items-center justify-between">
                        <Text className="text-xs uppercase tracking-[2px] text-[#9F8B86]">
                          Step {index + 1}
                        </Text>
                        <View className="flex-row items-center">
                          <Pressable
                            onPress={() =>
                              setInstructions((current) => {
                                if (!canMoveUp) return current
                                const next = [...current]
                                const [moved] = next.splice(index, 1)
                                next.splice(index - 1, 0, moved)
                                return next
                              })
                            }
                            hitSlop={10}
                            className="h-10 w-10 items-center justify-center rounded-full bg-white/70"
                          >
                            <Ionicons name="chevron-up" size={18} color="#9F8B86" />
                          </Pressable>
                          <Pressable
                            onPress={() =>
                              setInstructions((current) => {
                                if (!canMoveDown) return current
                                const next = [...current]
                                const [moved] = next.splice(index, 1)
                                next.splice(index + 1, 0, moved)
                                return next
                              })
                            }
                            hitSlop={10}
                            className="ml-2 h-10 w-10 items-center justify-center rounded-full bg-white/70"
                          >
                            <Ionicons name="chevron-down" size={18} color="#9F8B86" />
                          </Pressable>
                          <Pressable
                            onPress={() =>
                              setInstructions((current) =>
                                current.filter((step) => step.id !== instruction.id),
                              )
                            }
                            hitSlop={10}
                            className="ml-2 h-10 w-10 items-center justify-center rounded-full bg-white/70"
                          >
                            <Ionicons name="trash-outline" size={18} color="#C2412D" />
                          </Pressable>
                        </View>
                      </View>
                      <Input
                        value={instruction.body}
                        onChangeText={(value) => handleInstructionChange(index, value)}
                        placeholder="Write the next step"
                        maxLength={STEP_LIMIT}
                        className="mt-2 border-0 px-0"
                      />
                    </View>
                  )
                })}
                <Pressable
                  onPress={handleAddStep}
                  disabled={instructions.length >= MAX_STEP_COUNT}
                  className="flex-row items-center justify-center rounded-2xl border border-dashed border-[#E6D6C7] bg-white/70 py-3"
                >
                  <Ionicons name="add" size={16} color="#B84B30" />
                  <Text className="ml-2 text-xs font-semibold text-[#B84B30]">Add step</Text>
                </Pressable>
              </View>
            </Card>
          </ScrollView>
        ) : (
          <ReorderableList
            data={instructions}
            keyExtractor={(item: Instruction) => item.id}
            onReorder={({ from, to }: { from: number; to: number }) =>
              setInstructions((current) => reorderItems(current, from, to))
            }
            contentContainerStyle={{ paddingBottom: 32 + insets.bottom, paddingHorizontal: 20 }}
            ListHeaderComponent={
              <View>
                <ProfileImagePickerCard
                  title="Recipe photo"
                  imageUrl={imageDraft?.uri ?? imageUrl}
                  onPress={() => void handleChangeImage()}
                  isBusy={isSaving}
                  placeholderIcon="image-outline"
                  actionLabel={imageDraft ? 'Replace photo' : undefined}
                  imageClassName="h-44 w-44"
                  className="mb-4"
                  titleClassName="text-sm text-[#9F8B86]"
                />

                <Card className="bg-[#FFFAEB]">
                  <View className="gap-4">
                    <View className="gap-2">
                      <Text className="text-sm text-[#9F8B86]">Title</Text>
                      <Input
                        value={title}
                        onChangeText={setTitle}
                        placeholder="Recipe title"
                        maxLength={TITLE_LIMIT}
                        autoCapitalize="words"
                        returnKeyType="next"
                      />
                    </View>
                    <View className="gap-2">
                      <Text className="text-sm text-[#9F8B86]">Description</Text>
                      <TextInput
                        value={description}
                        onChangeText={setDescription}
                        placeholder="Short description"
                        multiline
                        maxLength={DESCRIPTION_LIMIT}
                        textAlignVertical="top"
                        className="w-full rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-3 text-[#3B2A26]"
                        placeholderTextColor="#9F8B86"
                        style={{ minHeight: 90, fontSize: 16, lineHeight: 20 }}
                      />
                    </View>
                    <View className="flex-row gap-3">
                      <View className="flex-1 gap-2">
                        <Text className="text-sm text-[#9F8B86]">Cook time</Text>
                        <Input
                          value={cookTime}
                          onChangeText={setCookTime}
                          placeholder="e.g. 25 mins"
                          maxLength={SHORT_TEXT_LIMIT}
                          autoCorrect={false}
                          autoCapitalize="none"
                        />
                      </View>
                      <View className="flex-1 gap-2">
                        <Text className="text-sm text-[#9F8B86]">Servings</Text>
                        <Input
                          value={servings}
                          onChangeText={setServings}
                          placeholder="e.g. 4 people"
                          maxLength={SHORT_TEXT_LIMIT}
                          autoCorrect={false}
                          autoCapitalize="none"
                        />
                      </View>
                    </View>
                    {categories.length > 0 && (
                      <View className="gap-2">
                        <Text className="text-sm text-[#9F8B86]">Category</Text>
                        <View className="flex-row flex-wrap gap-2">
                          {categories.map((cat) => (
                            <Pressable
                              key={cat.id}
                              onPress={() => setCategoryId(categoryId === cat.id ? null : cat.id)}
                              className={`rounded-full border px-4 py-2 ${
                                categoryId === cat.id
                                  ? 'border-[#B84B30] bg-[#B84B30]'
                                  : 'border-[#E6D6C7] bg-[#FDF2DA]'
                              }`}
                            >
                              <Text
                                className={`text-xs font-medium ${
                                  categoryId === cat.id ? 'text-white' : 'text-[#9F8B86]'
                                }`}
                              >
                                {cat.label}
                              </Text>
                            </Pressable>
                          ))}
                        </View>
                      </View>
                    )}
                  </View>
                </Card>

                <Card className="mt-4 bg-[#FFFAEB]">
                  <View className="gap-3">
                    <Text className="text-sm text-[#9F8B86]">Tags</Text>
                    <View className="flex-row flex-wrap">
                      {tags.map((tag, index) => (
                        <View
                          key={`${tag}-${index}`}
                          className="mb-2 mr-2 flex-row items-center rounded-full border border-[#E6D6C7] bg-[#FDF2DA] px-3 py-1"
                        >
                          <Text className="text-xs font-medium text-[#9F8B86]">{tag}</Text>
                          <Pressable
                            onPress={() => handleRemoveTag(index)}
                            hitSlop={10}
                            className="ml-1 h-6 w-6 items-center justify-center"
                          >
                            <Ionicons name="close" size={12} color="#9F8B86" />
                          </Pressable>
                        </View>
                      ))}
                    </View>
                    <View className="flex-row items-center gap-2">
                      <Input
                        value={tagDraft}
                        onChangeText={setTagDraft}
                        placeholder="Add tag"
                        maxLength={TAG_LIMIT}
                        onSubmitEditing={handleAddTag}
                        className="flex-1"
                        autoCapitalize="words"
                      />
                      <Pressable
                        onPress={handleAddTag}
                        className="h-10 w-10 items-center justify-center rounded-full border border-[#E6D6C7] bg-[#FDF2DA]"
                      >
                        <Ionicons name="add" size={16} color="#B84B30" />
                      </Pressable>
                    </View>
                  </View>
                </Card>

                <Card className="mt-4 bg-[#FFFAEB]">
                  <View className="gap-3">
                    <Text className="text-sm text-[#9F8B86]">Ingredients</Text>
                    {ingredients.map((ingredient, index) => (
                      <View
                        key={`ingredient-${index}`}
                        className="flex-row items-center rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] px-3 py-2"
                      >
                        <Input
                          value={ingredient}
                          onChangeText={(value) => handleIngredientChange(index, value)}
                          placeholder="Add ingredient"
                          maxLength={INGREDIENT_LIMIT}
                          className="flex-1 border-0 px-0"
                        />
                        <Pressable
                          onPress={() =>
                            setIngredients((current) =>
                              current.filter((_, ingredientIndex) => ingredientIndex !== index),
                            )
                          }
                          hitSlop={10}
                          className="ml-2 h-10 w-10 items-center justify-center rounded-full bg-white/70"
                        >
                          <Ionicons name="trash-outline" size={18} color="#C2412D" />
                        </Pressable>
                      </View>
                    ))}
                    <Pressable
                      onPress={() => setIngredients((current) => [...current, ''])}
                      className="flex-row items-center justify-center rounded-2xl border border-dashed border-[#E6D6C7] bg-white/70 py-3"
                    >
                      <Ionicons name="add" size={16} color="#B84B30" />
                      <Text className="ml-2 text-xs font-semibold text-[#B84B30]">
                        Add ingredient
                      </Text>
                    </Pressable>
                  </View>
                </Card>

                <View className="mt-4 rounded-t-2xl border border-b-0 border-[#E6D6C7] bg-[#FFFAEB] px-3 py-3">
                  <View className="gap-2">
                    <Text className="text-sm text-[#9F8B86]">Instructions</Text>
                    <Text className="text-xs text-[#9F8B86]">Long press and drag to reorder.</Text>
                  </View>
                </View>
              </View>
            }
            renderItem={({ item, index }: { item: Instruction; index: number }) => (
              <View className="border-x border-t border-[#E6D6C7] bg-[#FFFAEB] px-3 py-2">
                <View className="flex-row items-center justify-between">
                  <InstructionDragHandle label={`Step ${index + 1}`} />
                  <Pressable
                    onPress={() =>
                      setInstructions((current) => current.filter((step) => step.id !== item.id))
                    }
                    hitSlop={10}
                    className="h-10 w-10 items-center justify-center rounded-full bg-white/70"
                  >
                    <Ionicons name="trash-outline" size={18} color="#C2412D" />
                  </Pressable>
                </View>
                <Input
                  value={item.body}
                  onChangeText={(value) => handleInstructionChange(index, value)}
                  placeholder="Write the next step"
                  maxLength={STEP_LIMIT}
                  className="mt-2 border-0 px-0"
                />
              </View>
            )}
            ListFooterComponent={
              <View>
                <View className="rounded-b-2xl border border-t-0 border-[#E6D6C7] bg-[#FFFAEB] px-3 py-3">
                  <Pressable
                    onPress={handleAddStep}
                    disabled={instructions.length >= MAX_STEP_COUNT}
                    className="flex-row items-center justify-center rounded-2xl border border-dashed border-[#E6D6C7] bg-white/70 py-3"
                  >
                    <Ionicons name="add" size={16} color="#B84B30" />
                    <Text className="ml-2 text-xs font-semibold text-[#B84B30]">Add step</Text>
                  </Pressable>
                </View>
              </View>
            }
          />
        )}

        <View className="border-t border-[#E6D6C7] px-5 pt-4 pb-4">
          <Button onPress={() => void handleSubmit()} disabled={!canSave} isLoading={isSaving}>
            {submitLabel}
          </Button>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
