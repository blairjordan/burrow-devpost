import { useEffect, useState } from 'react'
import { View, ViewProps } from 'react-native'
import { SvgXml } from 'react-native-svg'

import { loaderFrames, loaderViewBox } from './loaderFrames'
import { cn } from '@/lib/cn'

type IllustrationLoaderProps = ViewProps & {
  size?: number
  frameDurationMs?: number
}

const getViewBoxSize = () => {
  const parts = loaderViewBox.split(' ')
  const width = Number.parseFloat(parts[2]) || 1
  const height = Number.parseFloat(parts[3]) || 1
  return { width, height }
}

export const IllustrationLoader = ({
  className,
  size = 100,
  frameDurationMs = 50,
  ...props
}: IllustrationLoaderProps) => {
  const [currentFrame, setCurrentFrame] = useState(0)

  useEffect(() => {
    if (loaderFrames.length === 0) return
    const interval = setInterval(() => {
      setCurrentFrame((frame) => (frame + 1) % loaderFrames.length)
    }, frameDurationMs)
    return () => clearInterval(interval)
  }, [frameDurationMs])

  const { width, height } = getViewBoxSize()
  const scaledHeight = Math.round((size * height) / width)

  return (
    <View className={cn('items-center justify-center', className)} {...props}>
      {loaderFrames.length > 0 ? (
        <SvgXml
          xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${loaderViewBox}"><g fill="#B84B30">${loaderFrames[currentFrame]}</g></svg>`}
          width={size}
          height={scaledHeight}
        />
      ) : null}
    </View>
  )
}
