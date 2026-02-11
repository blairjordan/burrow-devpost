import { View } from 'react-native'

export const ReorderableList = View

export const reorderItems = <T,>(data: T[], from: number, to: number) => {
  const next = [...data]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}

export const useReorderableDrag = () => () => {}
