import type { ReactNode } from 'react'
import { Text, View } from 'react-native'

import { cn } from '@/lib/cn'

type ScreenHeaderProps = {
  title: string
  subtitle?: string | null
  rightSlot?: ReactNode
  className?: string
  titleClassName?: string
}

export const ScreenHeader = ({
  title,
  subtitle,
  rightSlot,
  className,
  titleClassName,
}: ScreenHeaderProps) => (
  <View className={cn('flex-row items-start justify-between', className)}>
    <View className="flex-row items-center">
      <View>
        {subtitle ? (
          <Text className="text-xs uppercase tracking-[2px] text-[#9F8B86]">{subtitle}</Text>
        ) : null}
        <Text
          className={cn(
            subtitle ? 'mt-2 text-4xl text-[#2F3D34]' : 'text-4xl text-[#2F3D34]',
            titleClassName,
          )}
          style={{ fontFamily: 'Bebas Neue' }}
        >
          {title}
        </Text>
      </View>
    </View>
    {rightSlot ? <View className="flex-row items-center gap-3">{rightSlot}</View> : null}
  </View>
)
