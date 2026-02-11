import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'

type SegmentedOption<T extends string> = {
  label: string
  value: T
}

type SegmentedPillControlProps<T extends string> = {
  options: SegmentedOption<T>[]
  value: T | null
  onChange: (value: T) => void
  disabled?: boolean
  className?: string
}

export const SegmentedPillControl = <T extends string>({
  options,
  value,
  onChange,
  disabled = false,
  className,
}: SegmentedPillControlProps<T>) => {
  const [trackWidth, setTrackWidth] = useState(0)
  const hasValue = value !== null
  const activeIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  )
  const segmentWidth = trackWidth ? (trackWidth - 8) / options.length : 0
  const left = useSharedValue(0)

  useEffect(() => {
    if (!trackWidth || !hasValue) return
    left.value = withTiming(activeIndex * segmentWidth, { duration: 180 })
  }, [activeIndex, hasValue, left, segmentWidth, trackWidth])

  const indicatorStyle = useAnimatedStyle(
    () => ({
      width: segmentWidth,
      opacity: hasValue ? 1 : 0,
      transform: [{ translateX: left.value }],
    }),
    [segmentWidth, hasValue],
  )

  const containerClassName = className
    ? `flex-row rounded-full bg-[#EFE7DB] p-1 ${className}`
    : 'flex-row rounded-full bg-[#EFE7DB] p-1'

  return (
    <View
      className={containerClassName}
      onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
    >
      <Animated.View
        pointerEvents="none"
        className="absolute rounded-full bg-white"
        style={[{ left: 4, top: 4, bottom: 4 }, indicatorStyle]}
      />
      {options.map((option) => {
        const selected = value === option.value
        return (
          <Pressable
            key={option.label}
            onPress={() => onChange(option.value)}
            disabled={disabled}
            className="flex-1 rounded-full px-3 py-2"
          >
            <Text
              className={`text-center text-xs font-semibold ${
                selected ? 'text-[#1F1A14]' : 'text-[#6C645B]'
              }`}
            >
              {option.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
