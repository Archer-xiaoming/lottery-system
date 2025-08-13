import { create } from 'zustand'
import { Prize, LotteryRecord } from '../lib/supabase'

interface AuthState {
  isAdminAuthenticated: boolean
  adminToken: string | null
  login: (token: string) => void
  logout: () => void
}

interface LotteryState {
  isDrawing: boolean
  currentCode: string
  participantName: string
  lastResult: LotteryRecord | null
  prizes: Prize[]
  setDrawing: (drawing: boolean) => void
  setCode: (code: string) => void
  setParticipantName: (name: string) => void
  setLastResult: (result: LotteryRecord | null) => void
  setPrizes: (prizes: Prize[]) => void
}

type Store = AuthState & LotteryState

export const useStore = create<Store>((set) => ({
  // Auth state
  isAdminAuthenticated: false,
  adminToken: null,
  login: (token: string) => set({ isAdminAuthenticated: true, adminToken: token }),
  logout: () => set({ isAdminAuthenticated: false, adminToken: null }),

  // Lottery state
  isDrawing: false,
  currentCode: '',
  participantName: '',
  lastResult: null,
  prizes: [],
  setDrawing: (drawing: boolean) => set({ isDrawing: drawing }),
  setCode: (code: string) => set({ currentCode: code }),
  setParticipantName: (name: string) => set({ participantName: name }),
  setLastResult: (result: LotteryRecord | null) => set({ lastResult: result }),
  setPrizes: (prizes: Prize[]) => set({ prizes }),
}))