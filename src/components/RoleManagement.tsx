'use client'

import React, { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Button, Card, Heading, Flex, Text, Checkbox, TextField, Dialog, Select } from '@radix-ui/themes'
import { PlusIcon, Pencil2Icon, TrashIcon } from '@radix-ui/react-icons'

interface Permission {
  id: string
  code: string
  name: string
  description: string
  category: string
}

interface CustomRole {
  id: string
  name: string
  display_name: string
  description: string
  is_system_role: boolean
  is_active: boolean
  permissions: Permission[]
}

interface RoleFormData {
  name: string
  display_name: string
  description: string
  is_active: boolean
}

const RoleManagement: React.FC = () => {
  const [roles, setRoles] = useState<CustomRole[]>([])
  const [permissions, setPermissions] = useState<Permission[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingRole, setEditingRole] = useState<CustomRole | null>(null)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState<RoleFormData>({
    name: '',
    display_name: '',
    description: '',
    is_active: true
  })
  const [selectedPermissions, setSelectedPermissions] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Load roles with their permissions
      const { data: rolesData, error: rolesError } = await supabase
        .from('custom_roles')
        .select(`
          *,
          role_permissions (
            permissions (*)
          )
        `)
        .order('display_name')

      if (rolesError) throw rolesError

      // Load all permissions
      const { data: permissionsData, error: permissionsError } = await supabase
        .from('permissions')
        .select('*')
        .eq('is_active', true)
        .order('category', { ascending: true })

      if (permissionsError) throw permissionsError

      // Transform roles data
      const transformedRoles = rolesData?.map(role => ({
        ...role,
        permissions: role.role_permissions?.map((rp: any) => rp.permissions).filter(Boolean) || []
      })) || []

      setRoles(transformedRoles)
      setPermissions(permissionsData || [])
    } catch (error: any) {
      console.error('Error loading role management data:', error)
      setError(error.message || 'Failed to load role management data')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateRole = async () => {
    if (!formData.name.trim() || !formData.display_name.trim()) {
      alert('Please fill in all required fields')
      return
    }

    setSaving(true)
    try {
      // Create the role
      const { data: roleData, error: roleError } = await supabase
        .from('custom_roles')
        .insert({
          name: formData.name.trim(),
          display_name: formData.display_name.trim(),
          description: formData.description.trim() || null,
          is_active: formData.is_active,
          is_system_role: false
        })
        .select()
        .single()

      if (roleError) throw roleError

      // Assign permissions
      if (selectedPermissions.size > 0) {
        const rolePermissions = Array.from(selectedPermissions).map(permissionId => ({
          role_id: roleData.id,
          permission_id: permissionId
        }))

        const { error: permissionsError } = await supabase
          .from('role_permissions')
          .insert(rolePermissions)

        if (permissionsError) throw permissionsError
      }

      alert('Role created successfully!')
      resetForm()
      loadData()
    } catch (error: any) {
      console.error('Error creating role:', error)
      alert(`Failed to create role: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateRole = async () => {
    if (!editingRole || !formData.name.trim() || !formData.display_name.trim()) {
      alert('Please fill in all required fields')
      return
    }

    setSaving(true)
    try {
      // Update the role
      const { error: roleError } = await supabase
        .from('custom_roles')
        .update({
          name: formData.name.trim(),
          display_name: formData.display_name.trim(),
          description: formData.description.trim() || null,
          is_active: formData.is_active
        })
        .eq('id', editingRole.id)

      if (roleError) throw roleError

      // Update permissions
      // First, remove all existing permissions
      const { error: deleteError } = await supabase
        .from('role_permissions')
        .delete()
        .eq('role_id', editingRole.id)

      if (deleteError) throw deleteError

      // Then add the selected permissions
      if (selectedPermissions.size > 0) {
        const rolePermissions = Array.from(selectedPermissions).map(permissionId => ({
          role_id: editingRole.id,
          permission_id: permissionId
        }))

        const { error: permissionsError } = await supabase
          .from('role_permissions')
          .insert(rolePermissions)

        if (permissionsError) throw permissionsError
      }

      alert('Role updated successfully!')
      resetForm()
      loadData()
    } catch (error: any) {
      console.error('Error updating role:', error)
      alert(`Failed to update role: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteRole = async (role: CustomRole) => {
    if (role.is_system_role) {
      alert('Cannot delete system roles')
      return
    }

    if (!confirm(`Are you sure you want to delete the role "${role.display_name}"?`)) {
      return
    }

    try {
      const { error } = await supabase
        .from('custom_roles')
        .delete()
        .eq('id', role.id)

      if (error) throw error
      alert('Role deleted successfully!')
      loadData()
    } catch (error: any) {
      console.error('Error deleting role:', error)
      alert(`Failed to delete role: ${error.message}`)
    }
  }

  const handleEdit = (role: CustomRole) => {
    setEditingRole(role)
    setFormData({
      name: role.name,
      display_name: role.display_name,
      description: role.description || '',
      is_active: role.is_active
    })
    
    // Set selected permissions
    const permissionIds = new Set(role.permissions.map(p => p.id))
    setSelectedPermissions(permissionIds)
    
    setShowForm(true)
  }

  const resetForm = () => {
    setShowForm(false)
    setEditingRole(null)
    setFormData({
      name: '',
      display_name: '',
      description: '',
      is_active: true
    })
    setSelectedPermissions(new Set())
  }

  const handlePermissionToggle = (permissionId: string) => {
    const newSelected = new Set(selectedPermissions)
    if (newSelected.has(permissionId)) {
      newSelected.delete(permissionId)
    } else {
      newSelected.add(permissionId)
    }
    setSelectedPermissions(newSelected)
  }

  const handleCategoryToggle = (category: string) => {
    const categoryPermissions = permissions.filter(p => p.category === category)
    const allSelected = categoryPermissions.every(p => selectedPermissions.has(p.id))
    
    const newSelected = new Set(selectedPermissions)
    
    if (allSelected) {
      // Remove all permissions from this category
      categoryPermissions.forEach(p => newSelected.delete(p.id))
    } else {
      // Add all permissions from this category
      categoryPermissions.forEach(p => newSelected.add(p.id))
    }
    
    setSelectedPermissions(newSelected)
  }

  const getPermissionsByCategory = () => {
    const grouped: { [key: string]: Permission[] } = {}
    permissions.forEach(permission => {
      if (!grouped[permission.category]) {
        grouped[permission.category] = []
      }
      grouped[permission.category].push(permission)
    })
    return grouped
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Text>Loading role management...</Text>
      </div>
    )
  }

  if (error) {
    return (
      <Card className="p-6">
        <Text color="red">Error: {error}</Text>
        <Button onClick={loadData} className="mt-4">
          Retry
        </Button>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <Flex justify="between" align="center">
        <Heading size="8">Role Management</Heading>
        <Button onClick={() => setShowForm(true)}>
          <PlusIcon className="w-4 h-4 mr-2" />
          Create Role
        </Button>
      </Flex>

      {/* Roles List */}
      <div className="grid gap-4">
        {roles.map((role) => (
          <Card key={role.id} className="p-6">
            <Flex justify="between" align="start">
              <div className="flex-1">
                <Flex align="center" gap="3" className="mb-2">
                  <Heading size="5">{role.display_name}</Heading>
                  {role.is_system_role && (
                    <Text size="2" color="blue" className="bg-blue-100 px-2 py-1 rounded">
                      System Role
                    </Text>
                  )}
                  {!role.is_active && (
                    <Text size="2" color="red" className="bg-red-100 px-2 py-1 rounded">
                      Inactive
                    </Text>
                  )}
                </Flex>
                
                <Text size="3" color="gray" className="mb-3">
                  {role.description || 'No description provided'}
                </Text>

                <div className="flex flex-wrap gap-2">
                  {role.permissions.map((permission) => (
                    <span
                      key={permission.id}
                      className="text-xs bg-gray-100 px-2 py-1 rounded"
                    >
                      {permission.name}
                    </span>
                  ))}
                  {role.permissions.length === 0 && (
                    <Text size="2" color="gray">No permissions assigned</Text>
                  )}
                </div>
              </div>

              <Flex gap="2">
                <Button
                  variant="soft"
                  size="2"
                  onClick={() => handleEdit(role)}
                >
                  <Pencil2Icon className="w-4 h-4" />
                </Button>
                {!role.is_system_role && (
                  <Button
                    variant="soft"
                    color="red"
                    size="2"
                    onClick={() => handleDeleteRole(role)}
                  >
                    <TrashIcon className="w-4 h-4" />
                  </Button>
                )}
              </Flex>
            </Flex>
          </Card>
        ))}
      </div>

      {/* Role Form Dialog */}
      {showForm && (
        <Dialog.Root open={showForm} onOpenChange={setShowForm}>
          <Dialog.Content className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <Dialog.Title>
              {editingRole ? 'Edit Role' : 'Create New Role'}
            </Dialog.Title>

            <div className="space-y-4">
              {/* Basic Information */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Role Name *
                  </label>
                  <TextField.Root
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., senior_cashier"
                    disabled={editingRole?.is_system_role}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Display Name *
                  </label>
                  <TextField.Root
                    value={formData.display_name}
                    onChange={(e) => setFormData({ ...formData, display_name: e.target.value })}
                    placeholder="e.g., Senior Cashier"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Description
                </label>
                <TextField.Root
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe the role's responsibilities"
                />
              </div>

              <div className="flex items-center gap-2">
                <Checkbox
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: !!checked })}
                />
                <label className="text-sm">Active Role</label>
              </div>

              {/* Permissions */}
              <div>
                <Heading size="4" className="mb-4">Permissions</Heading>
                <div className="space-y-4">
                  {Object.entries(getPermissionsByCategory()).map(([category, categoryPermissions]) => {
                    const allSelected = categoryPermissions.every(p => selectedPermissions.has(p.id))
                    const someSelected = categoryPermissions.some(p => selectedPermissions.has(p.id))
                    
                    return (
                      <div key={category} className="border rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-3">
                          <Checkbox
                            checked={allSelected}
                            ref={(el) => {
                              if (el) (el as HTMLInputElement).indeterminate = someSelected && !allSelected
                            }}
                            onCheckedChange={() => handleCategoryToggle(category)}
                          />
                          <Heading size="3" className="capitalize">
                            {category.replace('_', ' ')} ({categoryPermissions.length})
                          </Heading>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2 ml-6">
                          {categoryPermissions.map((permission) => (
                            <div key={permission.id} className="flex items-center gap-2">
                              <Checkbox
                                checked={selectedPermissions.has(permission.id)}
                                onCheckedChange={() => handlePermissionToggle(permission.id)}
                              />
                              <div>
                                <Text size="2" className="font-medium">
                                  {permission.name}
                                </Text>
                                {permission.description && (
                                  <Text size="1" color="gray" className="block">
                                    {permission.description}
                                  </Text>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            <Flex gap="3" justify="end" className="mt-6">
              <Dialog.Close>
                <Button variant="soft" color="gray">
                  Cancel
                </Button>
              </Dialog.Close>
              <Button
                onClick={editingRole ? handleUpdateRole : handleCreateRole}
                disabled={saving}
              >
                {saving ? 'Saving...' : editingRole ? 'Update Role' : 'Create Role'}
              </Button>
            </Flex>
          </Dialog.Content>
        </Dialog.Root>
      )}
    </div>
  )
}

export default RoleManagement
