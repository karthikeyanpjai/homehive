import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user:         null,
      family:       null,
      accessToken:  null,
      refreshToken: null,
      isAuthenticated: false,

      setAuth: ({ user, family, accessToken, refreshToken }) => {
        set({ user, family, accessToken, refreshToken, isAuthenticated: true })
      },

      setUser: (user) => set({ user }),
      setFamily: (family) => set({ family }),
      setAccessToken: (accessToken) => set({ accessToken }),

      logout: () => {
        set({ user: null, family: null, accessToken: null, refreshToken: null, isAuthenticated: false })
      },

      updateUser: (updates) => set((state) => ({
        user: state.user ? { ...state.user, ...updates } : null,
      })),
    }),
    {
      name: 'homehive-auth',
      partialize: (state) => ({
        user:            state.user,
        family:          state.family,
        accessToken:     state.accessToken,
        refreshToken:    state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)
