import { ActivityIndicator, Text, TouchableOpacity, TouchableOpacityProps } from 'react-native'

import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost'

const variantStyles: Record<Variant, string> = {
  primary: 'bg-[#B84B30] active:bg-[#A1402A]',
  secondary: 'bg-[#F0F0F0] border border-[#E6D6C7] active:bg-[#E6D6C7]',
  ghost: 'active:bg-[#F0F0F0]',
}

const staticVariantStyles: Record<Variant, string> = {
  primary: 'bg-[#B84B30]',
  secondary: 'bg-[#F0F0F0] border border-[#E6D6C7]',
  ghost: '',
}

const textStyles: Record<Variant, string> = {
  primary: 'text-white',
  secondary: 'text-[#3B2A26]',
  ghost: 'text-[#3B2A26]',
}

export interface ButtonProps extends TouchableOpacityProps {
  variant?: Variant
  isLoading?: boolean
  disableActiveStyle?: boolean
  children: React.ReactNode
}

export const Button = ({
  className,
  children,
  variant = 'primary',
  isLoading = false,
  disableActiveStyle = false,
  disabled,
  ...props
}: ButtonProps) => {
  return (
    <TouchableOpacity
      className={cn(
        'flex-row items-center justify-center rounded-xl px-4 py-3 shadow-[0_10px_30px_rgba(59,42,38,0.08)]',
        disableActiveStyle ? staticVariantStyles[variant] : variantStyles[variant],
        (disabled || isLoading) && 'opacity-50',
        className,
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <ActivityIndicator color={variant === 'primary' ? 'white' : '#3B2A26'} className="mr-2" />
      ) : null}
      <Text className={cn('text-base font-medium', textStyles[variant])}>{children}</Text>
    </TouchableOpacity>
  )
}
