import React from 'react'

export type StatusType = 'paid' | 'pending' | 'overdue' | 'draft' | 'processing'

export interface Receipt {
 id: string
 vendor: string
 amount: number
 date: string
 category: string
 paymentMode: string
 imageUri: string
 status: StatusType
 createdAt: string
}

export interface Transaction {
 id: string
 type: 'receipt' | 'invoice' | 'expense'
 title: string
 amount: number
 date: string
 status: StatusType
 icon: string
}

export interface StatCardData {
 label: string
 value: string
 rawValue: number
 trend: string
 trendUp: boolean
 icon: string
 color: 'primary' | 'success' | 'accent' | 'error'
}

export interface NavItem {
 label: string
 href: string
 icon: string
 activeIcon: string
}
