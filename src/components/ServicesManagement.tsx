'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { 
  Button, 
  TextField, 
  Dialog, 
  Flex, 
  Text, 
  Card, 
  Badge,
  Select,
  Switch,
  TextArea,
  IconButton,
  Box,
  Tabs
} from '@radix-ui/themes'
import { PlusIcon, Pencil2Icon, TrashIcon, GlobeIcon } from '@radix-ui/react-icons'

interface Service {
  id: string
  store_id: string | null
  name: string
  description: string | null
  price: number
  icon: string
  category: string | null
  is_active: boolean
  is_global: boolean
  sort_order: number
}

interface Store {
  id: string
  name: string
}

export default function ServicesManagement() {
  const [services, setServices] = useState<Service[]>([])
  const [stores, setStores] = useState<Store[]>([])
  const [loading, setLoading] = useState(true)
  const [showDialog, setShowDialog] = useState(false)
  const [editingService, setEditingService] = useState<Service | null>(null)
  const [selectedStore, setSelectedStore] = useState<string>('all')
  const [activeTab, setActiveTab] = useState('global')
  const [filterByStore, setFilterByStore] = useState<string>('all')
  const [error, setError] = useState<string | null>(null)

  // Form state
  const [serviceName, setServiceName] = useState('')
  const [serviceDescription, setServiceDescription] = useState('')
  const [servicePrice, setServicePrice] = useState('')
  const [serviceIcon, setServiceIcon] = useState('shirt-outline')
  const [serviceCategory, setServiceCategory] = useState('wash')
  const [isActive, setIsActive] = useState(true)
  const [isGlobal, setIsGlobal] = useState(true)
  const [serviceStoreId, setServiceStoreId] = useState<string>('')

  const availableIcons = [
    { value: 'shirt-outline', label: '👕 Shirt' },
    { value: 'sparkles-outline', label: '✨ Sparkles' },
    { value: 'flame-outline', label: '🔥 Flame' },
    { value: 'cut-outline', label: '✂️ Cut' },
    { value: 'cube-outline', label: '📦 Cube' },
    { value: 'flash-outline', label: '⚡ Flash' },
    { value: 'water-outline', label: '💧 Water' },
    { value: 'snow-outline', label: '❄️ Snow' },
  ]

  const categories = [
    { value: 'wash', label: 'Wash' },
    { value: 'dry-clean', label: 'Dry Clean' },
    { value: 'press', label: 'Press' },
    { value: 'alterations', label: 'Alterations' },
    { value: 'express', label: 'Express' },
    { value: 'other', label: 'Other' },
  ]

  useEffect(() => {
    loadData()
  }, [selectedStore, filterByStore])

  const loadData = async () => {
    setLoading(true)
    await Promise.all([loadServices(), loadStores()])
    setLoading(false)
  }

  const loadStores = async () => {
    try {
      const { data, error } = await supabase
        .from('stores')
        .select('id, name')
        .eq('status', 'active')
        .order('name')

      if (error) throw error
      setStores(data || [])
    } catch (error: any) {
      console.error('Error loading stores:', error)
    }
  }

  const loadServices = async () => {
    try {
      console.log('🔍 Loading services with filter:', filterByStore)
      
      // First, let's test if the services table exists at all
      const { data: testData, error: testError } = await supabase
        .from('services')
        .select('id')
        .limit(1)
      
      console.log('🧪 Table existence test:', { testData, testError })
      
      if (testError) {
        console.error('❌ Services table test failed:', testError)
        throw new Error(`Services table not accessible: ${testError.message}`)
      }
      
      let query = supabase.from('services').select('*')

      if (filterByStore === 'all') {
        // Show all services (global + all custom)
        query = query.order('is_global', { ascending: false }).order('sort_order')
      } else if (filterByStore === 'global') {
        // Show only global services
        query = query.eq('is_global', true).order('sort_order')
      } else {
        // Show global + selected store's custom services
        query = query.or(`is_global.eq.true,store_id.eq.${filterByStore}`)
          .order('is_global', { ascending: false })
          .order('sort_order')
      }

      const { data, error } = await query
      console.log('📊 Services query result:', { 
        dataLength: data?.length || 0, 
        error: error,
        filter: filterByStore 
      })

      if (error) {
        console.error('❌ Supabase query error:', error)
        throw new Error(`Database query failed: ${error.message}`)
      }
      
      console.log('✅ Services loaded successfully:', data?.length || 0, 'services')
      setServices(data || [])
    } catch (error: any) {
      console.error('💥 Error loading services:', error)
      setError(`Failed to load services: ${error.message || 'Unknown error'}`)
    }
  }

  const openDialog = (service?: Service) => {
    if (service) {
      setEditingService(service)
      setServiceName(service.name)
      setServiceDescription(service.description || '')
      setServicePrice(service.price.toString())
      setServiceIcon(service.icon)
      setServiceCategory(service.category || 'wash')
      setIsActive(service.is_active)
      setIsGlobal(service.is_global)
      setServiceStoreId(service.store_id || '')
    } else {
      resetForm()
    }
    setShowDialog(true)
  }

  const resetForm = () => {
    setEditingService(null)
    setServiceName('')
    setServiceDescription('')
    setServicePrice('')
    setServiceIcon('shirt-outline')
    setServiceCategory('wash')
    setIsActive(true)
    setIsGlobal(activeTab === 'global')
    setServiceStoreId('')
  }

  const handleSave = async () => {
    if (!serviceName || !servicePrice) {
      alert('Please fill in service name and price')
      return
    }

    const price = parseFloat(servicePrice)
    if (isNaN(price) || price < 0) {
      alert('Please enter a valid price')
      return
    }

    if (!isGlobal && !serviceStoreId) {
      alert('Please select a store for custom service')
      return
    }

    try {
      const serviceData = {
        name: serviceName,
        description: serviceDescription || null,
        price: price,
        icon: serviceIcon,
        category: serviceCategory,
        is_active: isActive,
        is_global: isGlobal,
        store_id: isGlobal ? null : serviceStoreId,
        sort_order: editingService ? editingService.sort_order : services.length,
      }

      if (editingService) {
        const { error } = await supabase
          .from('services')
          .update(serviceData)
          .eq('id', editingService.id)

        if (error) throw error
        alert('Service updated successfully')
      } else {
        const { error } = await supabase
          .from('services')
          .insert(serviceData)

        if (error) throw error
        alert('Service created successfully')
      }

      setShowDialog(false)
      resetForm()
      loadServices()
    } catch (error: any) {
      console.error('Error saving service:', error)
      alert(`Failed to save service: ${error.message}`)
    }
  }

  const handleDelete = async (service: Service) => {
    if (!confirm(`Are you sure you want to delete "${service.name}"?`)) return

    try {
      const { error } = await supabase
        .from('services')
        .delete()
        .eq('id', service.id)

      if (error) throw error
      alert('Service deleted successfully')
      loadServices()
    } catch (error: any) {
      console.error('Error deleting service:', error)
      alert(`Failed to delete service: ${error.message}`)
    }
  }

  const toggleServiceStatus = async (service: Service) => {
    try {
      const { error } = await supabase
        .from('services')
        .update({ is_active: !service.is_active })
        .eq('id', service.id)

      if (error) throw error
      loadServices()
    } catch (error: any) {
      console.error('Error updating service status:', error)
      alert(`Failed to update service status: ${error.message}`)
    }
  }

  const getStoreName = (storeId: string | null) => {
    if (!storeId) return 'All Stores'
    const store = stores.find(s => s.id === storeId)
    return store?.name || 'Unknown Store'
  }

  if (loading) {
    return (
      <Box>
        <Text>Loading services...</Text>
        <Text size="2" color="gray" mt="2">
          If this takes too long, the services table might need to be created. 
          Please run the fix_services_table.sql script in Supabase.
        </Text>
      </Box>
    )
  }

  if (error) {
    return (
      <Box>
        <Card>
          <Flex direction="column" gap="3">
            <Text size="4" weight="bold" color="red">Error Loading Services</Text>
            <Text>{error}</Text>
            <Text size="2" color="gray">
              Please run the fix_services_table.sql script in your Supabase SQL editor to create the services table.
            </Text>
            <Flex gap="2">
              <Button onClick={() => {
                setError(null)
                loadData()
              }}>
                Retry
              </Button>
              <Button variant="outline" onClick={async () => {
                try {
                  console.log('🧪 Testing Supabase connection...')
                  const { data, error } = await supabase.from('services').select('count').limit(1)
                  console.log('Connection test result:', { data, error })
                  if (error) {
                    alert(`Connection failed: ${error.message}`)
                  } else {
                    alert('Connection successful! Services table exists.')
                  }
                } catch (err: any) {
                  console.error('Connection test error:', err)
                  alert(`Connection test failed: ${err.message}`)
                }
              }}>
                Test Connection
              </Button>
            </Flex>
          </Flex>
        </Card>
      </Box>
    )
  }

  return (
    <Box>
      <Flex direction="column" gap="4">
        {/* Header */}
        <Flex justify="between" align="center">
          <Box>
            <Text size="6" weight="bold">Services Management</Text>
            <Text size="2" color="gray">Manage global default services and store-specific custom services</Text>
          </Box>
          <Flex gap="2">
            <Button onClick={() => {
              setActiveTab('global')
              openDialog()
            }}>
              <PlusIcon /> Add Service
            </Button>
          </Flex>
        </Flex>

        {/* Store Filter */}
        <Flex gap="3" align="center">
          <Text size="3" weight="bold">Filter by Store:</Text>
          <Select.Root value={filterByStore} onValueChange={setFilterByStore}>
            <Select.Trigger placeholder="Select store..." style={{ minWidth: 200 }} />
            <Select.Content>
              <Select.Item value="all">All Services (Global + All Custom)</Select.Item>
              <Select.Item value="global">Global Services Only</Select.Item>
              <Select.Separator />
              {stores.map(store => (
                <Select.Item key={store.id} value={store.id}>
                  {store.name} (Global + Custom)
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Root>
          {filterByStore !== 'all' && filterByStore !== 'global' && (
            <Text size="2" color="gray">
              Showing: Global services + {getStoreName(filterByStore)} custom services
            </Text>
          )}
        </Flex>

        {/* Summary */}
        {filterByStore !== 'all' && (
          <Card>
            <Flex direction="column" gap="2">
              <Text size="3" weight="bold">Current View Summary</Text>
              <Flex gap="4">
                <Text size="2">
                  <strong>Global Services:</strong> {services.filter(s => s.is_global).length} 
                  {filterByStore === 'global' ? ' (Global only)' : ' (Available to all stores)'}
                </Text>
                {filterByStore !== 'global' && (
                  <Text size="2">
                    <strong>Custom Services:</strong> {services.filter(s => !s.is_global).length}
                    {filterByStore !== 'all' ? ` (${getStoreName(filterByStore)} only)` : ' (All stores)'}
                  </Text>
                )}
                <Text size="2">
                  <strong>Total Services:</strong> {services.length}
                </Text>
              </Flex>
            </Flex>
          </Card>
        )}

        {/* Tabs for Global vs Custom */}
        <Tabs.Root value={activeTab} onValueChange={setActiveTab}>
          <Tabs.List>
            <Tabs.Trigger value="global">
              <GlobeIcon /> Global Services ({services.filter(s => s.is_global).length})
            </Tabs.Trigger>
            <Tabs.Trigger value="custom">
              Custom Services ({services.filter(s => !s.is_global).length})
            </Tabs.Trigger>
          </Tabs.List>

          <Box pt="4">
            <Tabs.Content value="global">
              <Flex direction="column" gap="3">
                {services.filter(s => s.is_global).length === 0 ? (
                  <Card>
                    <Text color="gray">No global services yet. Create one to make it available to all stores.</Text>
                  </Card>
                ) : (
                  services.filter(s => s.is_global).map(service => (
                    <Card key={service.id}>
                      <Flex justify="between" align="center">
                        <Flex gap="3" align="center">
                          <Badge color="blue" variant="soft">
                            <GlobeIcon /> GLOBAL
                          </Badge>
                          <Box>
                            <Flex gap="2" align="center">
                              <Text weight="bold" size="4">{service.name}</Text>
                              {!service.is_active && <Badge color="gray">Inactive</Badge>}
                            </Flex>
                            {service.description && (
                              <Text size="2" color="gray">{service.description}</Text>
                            )}
                            <Flex gap="2" mt="1">
                              <Badge variant="outline">{service.category}</Badge>
                              <Badge variant="outline">{service.icon}</Badge>
                            </Flex>
                          </Box>
                        </Flex>
                        <Flex gap="3" align="center">
                          <Text size="5" weight="bold" color="green">₱{service.price.toFixed(2)}</Text>
                          <Flex gap="2">
                            <Switch
                              checked={service.is_active}
                              onCheckedChange={() => toggleServiceStatus(service)}
                            />
                            <IconButton
                              variant="soft"
                              onClick={() => openDialog(service)}
                            >
                              <Pencil2Icon />
                            </IconButton>
                            <IconButton
                              variant="soft"
                              color="red"
                              onClick={() => handleDelete(service)}
                            >
                              <TrashIcon />
                            </IconButton>
                          </Flex>
                        </Flex>
                      </Flex>
                    </Card>
                  ))
                )}
              </Flex>
            </Tabs.Content>

            <Tabs.Content value="custom">
              <Flex direction="column" gap="3">
                {services.filter(s => !s.is_global).length === 0 ? (
                  <Card>
                    <Text color="gray">No custom services yet. Create store-specific services here.</Text>
                  </Card>
                ) : (
                  services.filter(s => !s.is_global).map(service => (
                    <Card key={service.id}>
                      <Flex justify="between" align="center">
                        <Flex gap="3" align="center">
                          <Badge color="green" variant="soft">
                            {getStoreName(service.store_id)}
                          </Badge>
                          <Box>
                            <Flex gap="2" align="center">
                              <Text weight="bold" size="4">{service.name}</Text>
                              {!service.is_active && <Badge color="gray">Inactive</Badge>}
                            </Flex>
                            {service.description && (
                              <Text size="2" color="gray">{service.description}</Text>
                            )}
                            <Flex gap="2" mt="1">
                              <Badge variant="outline">{service.category}</Badge>
                              <Badge variant="outline">{service.icon}</Badge>
                            </Flex>
                          </Box>
                        </Flex>
                        <Flex gap="3" align="center">
                          <Text size="5" weight="bold" color="green">₱{service.price.toFixed(2)}</Text>
                          <Flex gap="2">
                            <Switch
                              checked={service.is_active}
                              onCheckedChange={() => toggleServiceStatus(service)}
                            />
                            <IconButton
                              variant="soft"
                              onClick={() => openDialog(service)}
                            >
                              <Pencil2Icon />
                            </IconButton>
                            <IconButton
                              variant="soft"
                              color="red"
                              onClick={() => handleDelete(service)}
                            >
                              <TrashIcon />
                            </IconButton>
                          </Flex>
                        </Flex>
                      </Flex>
                    </Card>
                  ))
                )}
              </Flex>
            </Tabs.Content>
          </Box>
        </Tabs.Root>
      </Flex>

      {/* Add/Edit Dialog */}
      <Dialog.Root open={showDialog} onOpenChange={setShowDialog}>
        <Dialog.Content style={{ maxWidth: 600 }}>
          <Dialog.Title>{editingService ? 'Edit Service' : 'Add New Service'}</Dialog.Title>
          <Dialog.Description size="2" mb="4">
            {editingService ? 'Update service details' : 'Create a new service'}
          </Dialog.Description>

          <Flex direction="column" gap="3">
            {/* Service Type */}
            {!editingService && (
              <Flex direction="column" gap="2">
                <Text size="2" weight="bold">Service Type</Text>
                <Flex gap="3">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="radio"
                      checked={isGlobal}
                      onChange={() => setIsGlobal(true)}
                    />
                    <Text size="2">Global (All Stores)</Text>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="radio"
                      checked={!isGlobal}
                      onChange={() => setIsGlobal(false)}
                    />
                    <Text size="2">Custom (Specific Store)</Text>
                  </label>
                </Flex>
              </Flex>
            )}

            {/* Store Selection (for custom services) */}
            {!isGlobal && (
              <Flex direction="column" gap="2">
                <Text size="2" weight="bold">Store *</Text>
                <Select.Root value={serviceStoreId} onValueChange={setServiceStoreId}>
                  <Select.Trigger placeholder="Select store..." />
                  <Select.Content>
                    {stores.map(store => (
                      <Select.Item key={store.id} value={store.id}>
                        {store.name}
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select.Root>
              </Flex>
            )}

            {/* Service Name */}
            <Flex direction="column" gap="2">
              <Text size="2" weight="bold">Service Name *</Text>
              <TextField.Root
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                placeholder="e.g., Wash & Fold"
              />
            </Flex>

            {/* Description */}
            <Flex direction="column" gap="2">
              <Text size="2" weight="bold">Description</Text>
              <TextArea
                value={serviceDescription}
                onChange={(e) => setServiceDescription(e.target.value)}
                placeholder="Brief description of the service"
                rows={3}
              />
            </Flex>

            {/* Price */}
            <Flex direction="column" gap="2">
              <Text size="2" weight="bold">Price (₱) *</Text>
              <TextField.Root
                value={servicePrice}
                onChange={(e) => setServicePrice(e.target.value)}
                placeholder="0.00"
                type="number"
                step="0.01"
              />
            </Flex>

            {/* Icon */}
            <Flex direction="column" gap="2">
              <Text size="2" weight="bold">Icon</Text>
              <Select.Root value={serviceIcon} onValueChange={setServiceIcon}>
                <Select.Trigger />
                <Select.Content>
                  {availableIcons.map(icon => (
                    <Select.Item key={icon.value} value={icon.value}>
                      {icon.label}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select.Root>
            </Flex>

            {/* Category */}
            <Flex direction="column" gap="2">
              <Text size="2" weight="bold">Category</Text>
              <Select.Root value={serviceCategory} onValueChange={setServiceCategory}>
                <Select.Trigger />
                <Select.Content>
                  {categories.map(cat => (
                    <Select.Item key={cat.value} value={cat.value}>
                      {cat.label}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select.Root>
            </Flex>

            {/* Active Status */}
            <Flex align="center" gap="2">
              <Switch checked={isActive} onCheckedChange={setIsActive} />
              <Text size="2">Service Active</Text>
            </Flex>
          </Flex>

          <Flex gap="3" mt="4" justify="end">
            <Dialog.Close>
              <Button variant="soft" color="gray">Cancel</Button>
            </Dialog.Close>
            <Button onClick={handleSave}>
              {editingService ? 'Update Service' : 'Create Service'}
            </Button>
          </Flex>
        </Dialog.Content>
      </Dialog.Root>
    </Box>
  )
}

