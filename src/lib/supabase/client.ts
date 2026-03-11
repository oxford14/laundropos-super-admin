import { createBrowserClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://huwqsicrwqhxfinhpxsg.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh1d3FzaWNyd3FoeGZpbmhweHNnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk5NDcwODksImV4cCI6MjA3NTUyMzA4OX0.fO3h-jBOSI4hFDMFUfvXY_hR7aoOP_uJnWCaplkxpOk'

// Browser client for client components - uses cookies automatically
export const createClient = () => {
  return createBrowserClient(supabaseUrl, supabaseAnonKey)
}

