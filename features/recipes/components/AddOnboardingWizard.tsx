import * as Haptics from 'expo-haptics'
import { useRef, useState } from 'react'
import type { ImageSourcePropType } from 'react-native'
import { Image, Pressable, Text, View } from 'react-native'
import PagerView from 'react-native-pager-view'
import { SafeAreaView } from 'react-native-safe-area-context'

import { ProfileAvatarButton } from '@/components/profile/ProfileAvatarButton'
import { BackButton } from '@/components/ui/BackButton'

type WizardStep = {
  title: string
  description: string
  image: ImageSourcePropType
  imageClassName?: string
  bullets?: string[]
}

const WIZARD_STEPS: WizardStep[] = [
  {
    title: 'Your Recipes, Organized',
    description:
      'All your favorite recipes in one place — no more screenshots buried in your camera roll.',
    image: require('../../../assets/images/taking-photos.png'),
  },
  {
    title: 'Add Recipes Your Way',
    description: 'Pick whichever works for you:',
    image: require('../../../assets/images/badger-open-arms.png'),
    imageClassName: 'h-80 w-80',
    bullets: [
      'Take a photo — AI extracts the rest',
      'Import from URL (web, TikTok, Instagram)',
      'Add manually',
    ],
  },
]

type StepIndicatorProps = {
  currentStep: number
  totalSteps: number
}

const StepIndicator = ({ currentStep, totalSteps }: StepIndicatorProps) => (
  <View className="flex-row items-center justify-center gap-2">
    {Array.from({ length: totalSteps }, (_, index) => (
      <View
        key={index}
        className={`h-2 rounded-full ${
          index === currentStep ? 'w-6 bg-[#B84B30]' : 'w-2 bg-[#E6D6C7]'
        }`}
      />
    ))}
  </View>
)

type WizardContentProps = {
  step: WizardStep
}

const WizardContent = ({ step }: WizardContentProps) => (
  <View className="flex-1 items-center px-6 pt-4">
    <Image
      source={step.image}
      className={step.imageClassName ?? 'h-72 w-72'}
      resizeMode="contain"
      accessibilityLabel={step.title}
    />
    <Text className="mt-4 text-center text-2xl text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
      {step.title}
    </Text>
    {step.description ? (
      <Text className="mt-3 text-center text-base text-[#9F8B86]">{step.description}</Text>
    ) : null}
    {step.bullets ? (
      <View className="mt-4">
        {step.bullets.map((bullet) => (
          <View key={bullet} className="mb-2 flex-row items-center">
            <View className="mr-3 h-2 w-2 rounded-full bg-[#B84B30]" />
            <Text className="text-base text-[#9F8B86]">{bullet}</Text>
          </View>
        ))}
      </View>
    ) : null}
  </View>
)

type AddOnboardingWizardProps = {
  onComplete: () => void
  isCompletingOnboarding: boolean
}

export const AddOnboardingWizard = ({
  onComplete,
  isCompletingOnboarding,
}: AddOnboardingWizardProps) => {
  const [currentStep, setCurrentStep] = useState(0)
  const pagerRef = useRef<PagerView>(null)
  const isLastStep = currentStep === WIZARD_STEPS.length - 1
  const isFirstStep = currentStep === 0

  const handleNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
    if (isLastStep) {
      onComplete()
    } else {
      pagerRef.current?.setPage(currentStep + 1)
    }
  }

  const handleBack = () => {
    if (isFirstStep || isCompletingOnboarding) return
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
    pagerRef.current?.setPage(currentStep - 1)
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F0F0F0]" edges={['top']}>
      <View className="px-5 pt-6">
        <View className="flex-row items-center justify-between">
          <Text className="text-4xl text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
            Add a Recipe
          </Text>
          <ProfileAvatarButton />
        </View>
      </View>
      <View className="flex-row items-center px-5 pt-4">
        <View className="flex-1">
          <View
            className={isFirstStep ? 'opacity-0' : undefined}
            pointerEvents={isFirstStep ? 'none' : 'auto'}
          >
            <BackButton onPress={handleBack} />
          </View>
        </View>
        <StepIndicator currentStep={currentStep} totalSteps={WIZARD_STEPS.length} />
        <View className="flex-1" />
      </View>

      <PagerView
        ref={pagerRef}
        style={{ flex: 1 }}
        initialPage={0}
        scrollEnabled={!isCompletingOnboarding}
        onPageSelected={(event) => setCurrentStep(event.nativeEvent.position)}
      >
        {WIZARD_STEPS.map((step) => (
          <View key={step.title} style={{ flex: 1 }}>
            <WizardContent step={step} />
          </View>
        ))}
      </PagerView>

      <View className="px-6 pb-8">
        <Pressable
          onPress={handleNext}
          disabled={isCompletingOnboarding}
          className="w-full items-center rounded-full bg-[#B84B30] px-5 py-4 active:opacity-80"
        >
          <Text className="text-base font-semibold text-white">
            {isCompletingOnboarding ? 'Loading…' : isLastStep ? 'Get started' : 'Next'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  )
}
