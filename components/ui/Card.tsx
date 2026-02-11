import { View, ViewProps } from 'react-native'

import { cn } from '@/lib/cn'

export const Card = ({ className, style, ...props }: ViewProps) => (
  <View
    className={cn('rounded-3xl border border-[#E6D6C7] bg-[#F0F0F0] p-4', className)}
    style={[
      {
        shadowColor: '#3B2A26',
        shadowOpacity: 0.08,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 8 },
        elevation: 4,
      },
      style,
    ]}
    {...props}
  />
)
