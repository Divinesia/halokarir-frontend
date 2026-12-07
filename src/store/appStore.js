import { create } from 'zustand';
import { persist } from 'zustand/middleware';


const normalizeTheme = (value) => (value === 'light' ? 'light' : 'dark');
const normalizeLang = (value) => (value === 'en' ? 'en' : 'id');

export const useAppStore = create(
  persist(
    (set) => ({
      theme: 'light',
      lang: 'id',

      setTheme: (theme) => set({ theme: normalizeTheme(theme) }),
      setLang: (lang) => set({ lang: normalizeLang(lang) }),

      toggleTheme: () => set((state) => ({
        theme: state.theme === 'dark' ? 'light' : 'dark',
      })),

      toggleLang: () => set((state) => ({
        lang: state.lang === 'id' ? 'en' : 'id',
      })),
    }),
    {
      name: 'lokerbumiayu-preferences',
      version: 2,
      partialize: (state) => ({
        theme: normalizeTheme(state.theme),
        lang: normalizeLang(state.lang),
      }),
      migrate: (persistedState) => ({
        ...(persistedState || {}),
        theme: normalizeTheme(persistedState?.theme),
        lang: normalizeLang(persistedState?.lang),
      }),
    },
  ),
);
