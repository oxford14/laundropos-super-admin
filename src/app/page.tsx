'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { User } from '@supabase/supabase-js'
import { Theme } from '@radix-ui/themes'
import ServicesManagement from '@/components/ServicesManagement'
import UserManagement from '@/components/UserManagement'
import StoreManagement from '@/components/StoreManagement'
import RoleManagement from '@/components/RoleManagement'
import FeatureManagement from '@/components/FeatureManagement'
import OrderManagement from '@/components/OrderManagement'
import CustomerManagement from '@/components/CustomerManagement'

const tabs = [
  { id: 0, label: 'Services & Pricing', component: ServicesManagement },
  { id: 1, label: 'Stores', component: StoreManagement },
  { id: 2, label: 'Customers', component: CustomerManagement },
  { id: 3, label: 'User Management', component: UserManagement },
  { id: 4, label: 'Feature Management', component: FeatureManagement },
  { id: 5, label: 'Role Management', component: RoleManagement },
  { id: 6, label: 'Orders & QR Codes', component: OrderManagement },
]

export default function Home() {
  const [activeTab, setActiveTab] = useState(0)
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<User | null>(null)
  const router = useRouter()

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        router.push('/login')
        return
      }

      // Check if user is super admin
      const { data: userData, error } = await supabase
        .from('users')
        .select('role')
        .eq('email', user.email)
        .single()

      if (error || !userData || userData.role !== 'super_admin') {
        router.push('/login')
        return
      }

      setUser(user)
    } catch (error) {
      console.error('Auth check error:', error)
      router.push('/login')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  if (loading) {
    return (
      <Theme appearance="light">
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      </Theme>
    )
  }

  if (!user) {
    return null
  }

  return (
    <Theme appearance="light" accentColor="blue" grayColor="slate" radius="medium" scaling="100%">
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-slate-800 text-white p-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold mb-2">LaundroPOS Admin Dashboard</h1>
              <p className="text-slate-300">
                Manage your laundry business operations
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white border-b border-gray-200 shadow-sm">
          <div className="flex">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-8 py-4 font-medium text-sm transition-all duration-200 border-b-2 ${
                  activeTab === tab.id
                    ? 'text-blue-600 border-blue-600 bg-blue-50'
                    : 'text-gray-600 border-transparent hover:text-gray-900 hover:border-gray-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {React.createElement(tabs.find(tab => tab.id === activeTab)?.component || ServicesManagement)}
        </div>
      </div>
    </Theme>
  )
}