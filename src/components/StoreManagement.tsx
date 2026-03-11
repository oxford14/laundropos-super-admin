'use client'

import React, { useState, useEffect } from 'react'
import { Theme } from '@radix-ui/themes'
import { Button, Card, Text, Heading, Table, Badge, Flex, Box } from '@radix-ui/themes'
import { supabase } from '@/lib/supabase'
import { PlusIcon, Pencil1Icon, TrashIcon } from '@radix-ui/react-icons'

interface Store {
  id: string
  name: string
  address: string
  status: 'active' | 'inactive'
  created_at: string
}

const StoreManagement = () => {
  const [stores, setStores] = useState<Store[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingStore, setEditingStore] = useState<Store | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    status: 'active' as 'active' | 'inactive'
  })

  useEffect(() => {
    loadStores()
  }, [])

  const loadStores = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Check if user is authenticated
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setError('User not authenticated. Please log in.')
        setStores([])
        return
      }

      console.log('Loading stores for user:', user.email)
      
      // Get user role to verify permissions
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('role')
        .eq('id', user.id)
        .maybeSingle()
      
      if (userError) {
        console.error('Error getting user role:', userError)
        setError(`Cannot verify user permissions: ${userError.message}`)
        return
      }
      
      if (!userData) {
        console.error('User not found in users table. Auth ID:', user.id)
        setError(`Your user account is not properly configured. Please contact support. (Auth ID: ${user.id})`)
        return
      }
      
      console.log('User role:', userData?.role)
      
      if (userData.role !== 'super_admin') {
        setError(`You don't have permission to manage stores. Current role: ${userData.role}`)
        return
      }
      
      const { data, error } = await supabase
        .from('stores')
        .select('*')
        .order('name')

      if (error) {
        console.error('Supabase error details:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        })
        setError(`Database error: ${error.message || 'Unknown error'}. ${error.hint || 'Check RLS policies.'}`)
        throw error
      }
      
      console.log('Stores loaded successfully:', data)
      setStores(data || [])
    } catch (error: any) {
      console.error('Error loading stores:', {
        message: error?.message || 'Unknown error',
        details: error,
        errorType: typeof error
      })
      setError(error?.message || 'Failed to load stores. Please check if the stores table exists.')
      setStores([])
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      if (editingStore) {
        // Update existing store
        const { error } = await supabase
          .from('stores')
          .update(formData)
          .eq('id', editingStore.id)

        if (error) throw error
      } else {
        // Create new store
        const { error } = await supabase
          .from('stores')
          .insert([formData])

        if (error) throw error
      }

      setShowForm(false)
      setEditingStore(null)
      setFormData({ name: '', address: '', status: 'active' })
      loadStores()
    } catch (error) {
      console.error('Error saving store:', error)
    }
  }

  const handleEdit = (store: Store) => {
    setEditingStore(store)
    setFormData({
      name: store.name,
      address: store.address,
      status: store.status
    })
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this store?')) return

    try {
      const { error } = await supabase
        .from('stores')
        .delete()
        .eq('id', id)

      if (error) throw error
      loadStores()
    } catch (error) {
      console.error('Error deleting store:', error)
    }
  }

  const resetForm = () => {
    setShowForm(false)
    setEditingStore(null)
    setFormData({ name: '', address: '', status: 'active' })
  }

  return (
    <Theme appearance="light">
      <div className="space-y-6">
        <Flex justify="between" align="center">
          <Heading size="8">Store Management</Heading>
          <Button onClick={() => setShowForm(true)}>
            <PlusIcon className="w-4 h-4 mr-2" />
            Add Store
          </Button>
        </Flex>

        {showForm && (
          <Card className="p-6">
            <Heading size="5" className="mb-4">
              {editingStore ? 'Edit Store' : 'Add New Store'}
            </Heading>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Text size="2" weight="medium" className="mb-2 block">
                  Store Name *
                </Text>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter store name"
                />
              </div>

              <div>
                <Text size="2" weight="medium" className="mb-2 block">
                  Address
                </Text>
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter store address"
                  rows={3}
                />
              </div>

              <div>
                <Text size="2" weight="medium" className="mb-2 block">
                  Status
                </Text>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <Flex gap="3" className="mt-6">
                <Button type="submit">
                  {editingStore ? 'Update Store' : 'Create Store'}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              </Flex>
            </form>
          </Card>
        )}

        {error && (
          <Card className="p-4 border-red-200 bg-red-50">
            <Text color="red" weight="medium">
              Error: {error}
            </Text>
            <Text size="2" color="red" className="mt-2">
              Please make sure you have run the setup script to create the stores table.
            </Text>
          </Card>
        )}

        <Card>
          <Table.Root>
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeaderCell>Store Name</Table.ColumnHeaderCell>
                <Table.ColumnHeaderCell>Address</Table.ColumnHeaderCell>
                <Table.ColumnHeaderCell>Status</Table.ColumnHeaderCell>
                <Table.ColumnHeaderCell>Created</Table.ColumnHeaderCell>
                <Table.ColumnHeaderCell>Actions</Table.ColumnHeaderCell>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {loading ? (
                <Table.Row>
                  <Table.Cell colSpan={5} className="text-center py-8">
                    <Text>Loading stores...</Text>
                  </Table.Cell>
                </Table.Row>
              ) : error ? (
                <Table.Row>
                  <Table.Cell colSpan={5} className="text-center py-8">
                    <Text color="red">Error loading stores. Check the error message above.</Text>
                  </Table.Cell>
                </Table.Row>
              ) : stores.length === 0 ? (
                <Table.Row>
                  <Table.Cell colSpan={5} className="text-center py-8">
                    <Text>No stores found. Create your first store!</Text>
                  </Table.Cell>
                </Table.Row>
              ) : (
                stores.map((store) => (
                  <Table.Row key={store.id}>
                    <Table.Cell>
                      <Text weight="medium">{store.name}</Text>
                    </Table.Cell>
                    <Table.Cell>
                      <Text>{store.address || '-'}</Text>
                    </Table.Cell>
                    <Table.Cell>
                      <Badge color={store.status === 'active' ? 'green' : 'gray'}>
                        {store.status}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell>
                      <Text size="2">
                        {new Date(store.created_at).toLocaleDateString()}
                      </Text>
                    </Table.Cell>
                    <Table.Cell>
                      <Flex gap="2">
                        <Button
                          size="1"
                          variant="outline"
                          onClick={() => handleEdit(store)}
                        >
                          <Pencil1Icon className="w-3 h-3" />
                        </Button>
                        <Button
                          size="1"
                          variant="outline"
                          color="red"
                          onClick={() => handleDelete(store.id)}
                        >
                          <TrashIcon className="w-3 h-3" />
                        </Button>
                      </Flex>
                    </Table.Cell>
                  </Table.Row>
                ))
              )}
            </Table.Body>
          </Table.Root>
        </Card>
      </div>
    </Theme>
  )
}

export default StoreManagement
