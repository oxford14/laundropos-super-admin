'use client'

import React from 'react'

const Services = () => {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Services Management</h2>
      
      <div className="space-y-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-semibold text-blue-900 mb-2">🚀 Coming Soon</h3>
          <p className="text-blue-700">
            Services management functionality will be implemented here. 
            This will allow you to manage laundry services, pricing, and categories.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
            <h4 className="font-medium text-gray-900 mb-2">📋 Service Categories</h4>
            <p className="text-sm text-gray-600">Manage different types of laundry services</p>
          </div>
          
          <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
            <h4 className="font-medium text-gray-900 mb-2">💰 Pricing Management</h4>
            <p className="text-sm text-gray-600">Set and update service prices</p>
          </div>
          
          <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
            <h4 className="font-medium text-gray-900 mb-2">⏱️ Service Times</h4>
            <p className="text-sm text-gray-600">Configure service duration and availability</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Services
