import { View, type ViewProps } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { cn } from '@/lib/cn'

type SafeAreaEdge = 'top' | 'bottom' | 'left' | 'right'

type ModalSafeAreaViewProps = ViewProps & {
  edges?: readonly SafeAreaEdge[]
}

export const ModalSafeAreaView = ({
  edges = ['top', 'bottom', 'left', 'right'],
  className,
  style,
  ...props
}: ModalSafeAreaViewProps) => {
  const insets = useSafeAreaInsets()

  return (
    <View
      className={cn(className)}
      style={[
        style,
        {
          paddingTop: edges.includes('top') ? insets.top : 0,
          paddingBottom: edges.includes('bottom') ? insets.bottom : 0,
          paddingLeft: edges.includes('left') ? insets.left : 0,
          paddingRight: edges.includes('right') ? insets.right : 0,
        },
      ]}
      {...props}
    />
  )
}
