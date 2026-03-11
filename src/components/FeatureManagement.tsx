'use client'

import React, { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'

interface Store {
  id: string
  name: string
  address: string
  features: {
    inventory_tracking: boolean
    loyalty_points: boolean
    sms_notifications: boolean
    email_receipts: boolean
    advanced_reporting: boolean
    delivery_tracking: boolean
    multiple_currencies: boolean
    tax_calculation: boolean
  }
  settings: {
    currency: string
    currency_symbol: string
    tax_rate: number
    loyalty_points_rate: number
    low_stock_threshold: number
  }
}

const FEATURE_DEFINITIONS = [
  {
    key: 'inventory_tracking',
    label: 'Inventory Tracking',
    description: 'Track detergent, soap, supplies and auto-deduct on orders',
    icon: '📦',
    tier: 'Pro'
  },
  {
    key: 'loyalty_points',
    label: 'Loyalty Points',
    description: 'Customer rewards and points system',
    icon: '⭐',
    tier: 'Pro'
  },
  {
    key: 'sms_notifications',
    label: 'SMS Notifications',
    description: 'Send SMS alerts for order status updates',
    icon: '📱',
    tier: 'Enterprise'
  },
  {
    key: 'email_receipts',
    label: 'Email Receipts',
    description: 'Automatically email receipts to customers',
    icon: '📧',
    tier: 'Enterprise'
  },
  {
    key: 'advanced_reporting',
    label: 'Advanced Reporting',
    description: 'Detailed analytics and business insights',
    icon: '📊',
    tier: 'Enterprise'
  },
  {
    key: 'delivery_tracking',
    label: 'Delivery Tracking',
    description: 'Track delivery status and location',
    icon: '🚚',
    tier: 'Enterprise'
  },
  {
    key: 'multiple_currencies',
    label: 'Multiple Currencies',
    description: 'Support for USD, EUR, and other currencies',
    icon: '💱',
    tier: 'Enterprise'
  },
  {
    key: 'tax_calculation',
    label: 'Tax Calculation',
    description: 'Automatic sales tax calculation',
    icon: '🧮',
    tier: 'Pro'
  }
]

const PRICING_TIERS = {
  Basic: {
    price: '$50/month',
    features: ['POS System', 'Order Management', 'Customer Management', 'Basic Dashboard']
  },
  Pro: {
    price: '$100/month',
    features: ['Everything in Basic', 'Inventory Tracking', 'Loyalty Points', 'Tax Calculation']
  },
  Enterprise: {
    price: '$200/month',
    features: ['Everything in Pro', 'SMS Notifications', 'Email Receipts', 'Advanced Reporting', 'Delivery Tracking']
  }
}

export default function FeatureManagement() {
  const [stores, setStores] = useState<Store[]>([])
  const [filteredStores, setFilteredStores] = useState<Store[]>([])
  const [selectedStore, setSelectedStore] = useState<Store | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showPricingModal, setShowPricingModal] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    loadStores()
  }, [])

  const loadStores = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('stores')
        .select('*')
        .order('name')

      if (error) throw error

      // Ensure features and settings have default values
      const storesWithDefaults = data?.map(store => ({
        ...store,
        features: store.features || {
          inventory_tracking: false,
          loyalty_points: false,
          sms_notifications: false,
          email_receipts: false,
          advanced_reporting: false,
          delivery_tracking: false,
          multiple_currencies: false,
          tax_calculation: false
        },
        settings: store.settings || {
          currency: 'PHP',
          currency_symbol: '₱',
          tax_rate: 0,
          loyalty_points_rate: 1,
          low_stock_threshold: 10
        }
      })) || []

      setStores(storesWithDefaults)
      setFilteredStores(storesWithDefaults)
    } catch (error: any) {
      console.error('Error loading stores:', error)
      alert('Failed to load stores: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredStores(stores)
      return
    }

    const query = searchQuery.toLowerCase()
    const filtered = stores.filter(store => 
      store.name.toLowerCase().includes(query) ||
      store.address.toLowerCase().includes(query)
    )
    setFilteredStores(filtered)
  }, [searchQuery, stores])

  const toggleFeature = async (storeId: string, featureKey: string, currentValue: boolean) => {
    try {
      setSaving(true)
      
      const store = stores.find(s => s.id === storeId)
      if (!store) return

      const updatedFeatures = {
        ...store.features,
        [featureKey]: !currentValue
      }

      const { error } = await supabase
        .from('stores')
        .update({ features: updatedFeatures })
        .eq('id', storeId)

      if (error) throw error

      // Update local state
      setStores(stores.map(s => 
        s.id === storeId 
          ? { ...s, features: updatedFeatures }
          : s
      ))

      if (selectedStore?.id === storeId) {
        setSelectedStore({ ...selectedStore, features: updatedFeatures })
      }

      alert(`Feature ${!currentValue ? 'enabled' : 'disabled'} successfully! Users will see changes after app restart.`)
    } catch (error: any) {
      console.error('Error updating feature:', error)
      alert('Failed to update feature: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  const getTierForStore = (features: any): string => {
    const enabledCount = Object.values(features).filter(v => v === true).length
    if (enabledCount === 0) return 'Basic'
    if (enabledCount <= 3) return 'Pro'
    return 'Enterprise'
  }

  const getEnabledFeaturesCount = (features: any): number => {
    return Object.values(features).filter(v => v === true).length
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading stores...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-start mb-6">
        <div className="flex-1 mr-4">
          <h2 className="text-2xl font-bold text-gray-900">Feature Management</h2>
          <p className="text-gray-600 mt-1">Enable or disable features for each store</p>
        </div>
        <button
          onClick={() => setShowPricingModal(true)}
          className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap"
        >
          📋 View Pricing Tiers
        </button>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search stores by name or address..."
            className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-base"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
        {searchQuery && (
          <p className="mt-2 text-sm text-gray-600">
            Found <span className="font-bold text-blue-600">{filteredStores.length}</span> store{filteredStores.length !== 1 ? 's' : ''} matching "{searchQuery}"
          </p>
        )}
      </div>

      {/* Stores Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {filteredStores.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">No stores found</h3>
            <p className="mt-1 text-sm text-gray-500">Try adjusting your search query</p>
            <button
              onClick={() => setSearchQuery('')}
              className="mt-4 text-blue-600 hover:text-blue-700 font-medium text-sm"
            >
              Clear search
            </button>
          </div>
        ) : (
          filteredStores.map((store) => {
          const tier = getTierForStore(store.features)
          const enabledCount = getEnabledFeaturesCount(store.features)
          
          return (
            <div
              key={store.id}
              className="bg-white rounded-lg shadow-md border border-gray-200 hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => setSelectedStore(store)}
            >
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-gray-900 mb-1">{store.name}</h3>
                    <p className="text-sm text-gray-500">{store.address}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    tier === 'Basic' ? 'bg-gray-100 text-gray-700' :
                    tier === 'Pro' ? 'bg-blue-100 text-blue-700' :
                    'bg-purple-100 text-purple-700'
                  }`}>
                    {tier}
                  </span>
                </div>
                
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Features Enabled:</span>
                    <span className="font-bold text-blue-600">{enabledCount} / 8</span>
                  </div>
                  <div className="mt-2 bg-gray-100 rounded-full h-2 overflow-hidden">
                    <div 
                      className="bg-blue-600 h-full transition-all"
                      style={{ width: `${(enabledCount / 8) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )
        })
        )}
      </div>

      {/* Selected Store Details */}
      {selectedStore && (
        <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold text-gray-900">{selectedStore.name}</h3>
              <p className="text-gray-600">Manage features for this store</p>
            </div>
            <button
              onClick={() => setSelectedStore(null)}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FEATURE_DEFINITIONS.map((feature) => {
              const isEnabled = selectedStore.features[feature.key as keyof typeof selectedStore.features]
              
              return (
                <div
                  key={feature.key}
                  className={`border rounded-lg p-4 transition-all ${
                    isEnabled 
                      ? 'bg-blue-50 border-blue-200' 
                      : 'bg-gray-50 border-gray-200'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-2xl">{feature.icon}</span>
                        <div>
                          <h4 className="font-bold text-gray-900">{feature.label}</h4>
                          <span className="text-xs text-gray-500">{feature.tier} Plan</span>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600">{feature.description}</p>
                    </div>
                    <button
                      onClick={() => toggleFeature(selectedStore.id, feature.key, isEnabled)}
                      disabled={saving}
                      className={`ml-4 relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                        isEnabled ? 'bg-blue-600' : 'bg-gray-300'
                      } ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          isEnabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-start gap-2">
              <span className="text-yellow-600 text-xl">⚠️</span>
              <div>
                <p className="font-medium text-yellow-800">Important Note</p>
                <p className="text-sm text-yellow-700 mt-1">
                  After enabling or disabling features, users will need to <strong>restart their mobile app</strong> to see the changes.
                  The inventory tab will automatically appear or disappear based on the settings.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pricing Modal */}
      {showPricingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-gray-900">Pricing Tiers</h3>
                <button
                  onClick={() => setShowPricingModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {Object.entries(PRICING_TIERS).map(([tier, details]) => (
                  <div key={tier} className={`border-2 rounded-lg p-6 ${
                    tier === 'Pro' ? 'border-blue-500 shadow-lg' : 'border-gray-200'
                  }`}>
                    <h4 className="text-xl font-bold text-gray-900 mb-2">{tier}</h4>
                    <p className="text-3xl font-bold text-blue-600 mb-4">{details.price}</p>
                    <ul className="space-y-2">
                      {details.features.map((feature, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm">
                          <span className="text-green-500 mt-1">✓</span>
                          <span className="text-gray-700">{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

