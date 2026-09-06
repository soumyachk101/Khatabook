import React from 'react'
import { cn } from '@/lib/utils'
import { Avatar as AvatarPrimitive } from '@radix-ui/react-avatar'

interface AvatarProps {
 src?: string
 alt: string
 name?: string
 size?: 'sm' | 'md' | 'lg'
}

const sizeMap = {
 sm: 'w-8 h-8 text-xs',
 md: 'w-10 h-10 text-sm',
 lg: 'w-12 h-12 text-base',
}

function getInitials(name: string): string {
 return name
 .split(' ')
 .map((n) => n[0])
 .join('')
 .toUpperCase()
 .slice(0, 2)
}

function stringToColor(str: string): string {
 let hash = 0
 for (let i = 0; i < str.length; i++) {
 hash = str.charCodeAt(i) + ((hash << 5) - hash)
 }
 const colors = ['#6366F1', '#10B981', '#F59E0B', '#F43F5E', '#8B5CF6', '#EC4899', '#3B82F6']
 return colors[Math.abs(hash) % colors.length]
}

export function Avatar({ src, alt, name, size = 'md' }: AvatarProps) {
 const initials = name ? getInitials(name) : alt[0].toUpperCase()
 const bgColor = stringToColor(alt)

 return (
 <div
 className={cn('rounded-full flex items-center justify-center font-semibold text-white shrink-0', sizeMap[size])}
 style={{ backgroundColor: bgColor }}
 title={name || alt}
 >
 {src ? (
 <img src={src} alt={alt} className="w-full h-full rounded-full object-cover" />
 ) : (
 initials
 )}
 </div>
 )
}
