import type { ReactNode } from 'react'
import { Platform, StyleSheet, View } from 'react-native'

const MOBILE_WIDTH = 390
const MOBILE_HEIGHT = 844

type MobileViewportProviderProps = {
  children: ReactNode
  maxWidth?: number
  maxHeight?: number
}

export const MobileViewportProvider = ({
  children,
  maxWidth = MOBILE_WIDTH,
  maxHeight = MOBILE_HEIGHT,
}: MobileViewportProviderProps) => {
  if (Platform.OS !== 'web') {
    return <>{children}</>
  }

  return (
    <View style={styles.container}>
      <View style={[styles.viewport, { maxWidth, maxHeight }]}>{children}</View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1a1a1a',
  },
  viewport: {
    flex: 1,
    width: '100%',
    overflow: 'hidden',
    borderRadius: 0,
    boxShadow: '0 0 40px rgba(0, 0, 0, 0.3)',
  },
})
