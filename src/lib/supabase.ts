// Export a singleton instance for client components
// This uses cookies automatically for session management
import { createClient } from './supabase/client'

// Create a singleton instance for backward compatibility
export const supabase = createClient()

// Admin client for password updates (requires service role key)
// Note: This still uses the old client for admin operations
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://huwqsicrwqhxfinhpxsg.supabase.co'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh1d3FzaWNyd3FoeGZpbmhweHNnIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1OTk0NzA4OSwiZXhwIjoyMDc1NTIzMDg5fQ.TgjYYhDI94NCfEp70F80xySFL3667B9ISX6Uo01O1HM'

export const supabaseAdmin = createSupabaseClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})
