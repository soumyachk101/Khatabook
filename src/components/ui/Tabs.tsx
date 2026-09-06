import React from 'react'
import { cn } from '@/lib/utils'

interface TabsProps {
 tabs: { id: string; label: string }[]
 activeTab: string
 onChange: (id: string) => void
 className?: string
}

export function Tabs({ tabs, activeTab, onChange, className }: TabsProps) {
 return (
 <div className={cn('flex border-b border-gray-200', className)}>
 {tabs.map((tab) => (
 <button
 key={tab.id}
 onClick={() => onChange(tab.id)}
 className={cn(
 'px-4 py-2.5 text-sm font-medium transition-colors relative',
 activeTab === tab.id ? 'text-primary-500' : 'text-gray-500 hover:text-gray-700'
 )}
 >
 {tab.label}
 {activeTab === tab.id && (
 <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-500 rounded-full" />
 )}
 </button>
 ))}
 </div>
 )
}
