import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Types for database tables
export interface Participant {
  id: string
  name: string
  phone?: string
  address?: string
  created_at: string
}

export interface LotteryCode {
  id: string
  code: string
  participant_id?: string
  is_used: boolean
  created_at: string
  used_at?: string
}

export interface Prize {
  id: string
  name: string
  description?: string
  total_quantity: number
  remaining_quantity: number
  probability: number
  image_url?: string
  created_at: string
}

export interface LotteryRecord {
  id: string
  code_id: string
  prize_id?: string
  participant_name: string
  is_winner: boolean
  drawn_at: string
  prize?: Prize
}

export interface Admin {
  id: string
  username: string
  password_hash: string
  created_at: string
}