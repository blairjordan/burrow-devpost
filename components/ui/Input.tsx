import { cn } from '@/lib/cn'
import { Platform, TextInput, TextInputProps } from 'react-native'

export const Input = ({ className, style, ...props }: TextInputProps) => {
  const baseStyle = {
    fontSize: 16,
    lineHeight: 20,
    minHeight: 44,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    paddingBottom: Platform.OS === 'ios' ? 11 : 8,
  }

  return (
    <TextInput
      className={cn(
        'w-full rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] px-4 text-[#3B2A26]',
        className,
      )}
      placeholderTextColor="#9F8B86"
      style={[baseStyle, style]}
      {...props}
    />
  )
}
