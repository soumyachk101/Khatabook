import React from 'react'
import { Outlet, Navigate } from 'react-router-dom'
import { Sidebar, MobileHeader, BottomNav } from '@/components/layout/Sidebar'
import { useAuth } from '@/store/authStore'
import { cn } from '@/lib/utils'

export default function DashboardLayout() {
 const { isAuthenticated } = useAuth()

 if (!isAuthenticated) {
 return <Navigate to="/auth" replace />
 }

 return (
 <div className="min-h-screen bg-gray-50">
 {/* Mobile Header */}
 <MobileHeader />

 {/* Desktop Sidebar */}
 <Sidebar />

 {/* Main Content */}
 <main className={cn('lg:ml-[240px] pb-20 lg:pb-0')}>
 <div className="min-h-[calc(100vh-56px)] lg:min-h-screen">
 <Outlet />
 </div>
 </main>

 {/* Mobile Bottom Nav */}
 <BottomNav activeRoute="dashboard" />
 </div>
 )
}
