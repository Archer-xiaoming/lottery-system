export interface LotterySession {
  id: string
  name: string
  description?: string
  status: 'active' | 'inactive' | 'ended'
  start_time?: string
  end_time?: string
  participant_count: number
  probability_mode: 'custom' | 'random'
  probability_settings: Record<string, any>
  codes_generated: boolean
  created_at: string
  updated_at: string
}

export interface CreateSessionData {
  name: string
  description?: string
  start_time?: string
  end_time?: string
  participant_count?: number
  probability_mode?: 'custom' | 'random'
  probability_settings?: Record<string, any>
}

export interface UpdateSessionData {
  name?: string
  description?: string
  status?: 'active' | 'inactive' | 'ended'
  start_time?: string
  end_time?: string
  participant_count?: number
  probability_mode?: 'custom' | 'random'
  probability_settings?: Record<string, any>
  codes_generated?: boolean
}