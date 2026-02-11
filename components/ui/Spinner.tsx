import { ActivityIndicator, View, ViewProps } from 'react-native'

import { cn } from '@/lib/cn'

export const Spinner = ({ className, ...props }: ViewProps) => (
  <View className={cn('items-center justify-center', className)} {...props}>
    <ActivityIndicator color="#B84B30" />
  </View>
)
