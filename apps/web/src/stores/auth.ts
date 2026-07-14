import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from '@agri-sage/shared'
import { authApi } from '@/api/modules'
import { tokenStore } from '@/api/client'

interface AuthState {
  user: User | null
  token: string | null
  loading: boolean
  login: (username: string, password: string) => Promise<void>
  register: (payload: {
    username: string
    password: string
    name: string
    phone?: string
  }) => Promise<void>
  logout: () => Promise<void>
  hydrateFromToken: () => Promise<void>
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      loading: false,
      login: async (username, password) => {
        set({ loading: true })
        try {
          const session = await authApi.login(username, password)
          tokenStore.set(session.token)
          set({ user: session.user, token: session.token })
        } finally {
          set({ loading: false })
        }
      },
      register: async (payload) => {
        set({ loading: true })
        try {
          const session = await authApi.register(payload)
          tokenStore.set(session.token)
          set({ user: session.user, token: session.token })
        } finally {
          set({ loading: false })
        }
      },
      logout: async () => {
        try {
          await authApi.logout()
        } finally {
          tokenStore.clear()
          set({ user: null, token: null })
        }
      },
      hydrateFromToken: async () => {
        const token = tokenStore.get()
        if (!token) return
        try {
          const user = await authApi.me()
          set({ user, token })
        } catch {
          tokenStore.clear()
          set({ user: null, token: null })
        }
      },
    }),
    {
      name: 'agri-sage-mango-auth',
      partialize: (s) => ({ user: s.user, token: s.token }),
    },
  ),
)
