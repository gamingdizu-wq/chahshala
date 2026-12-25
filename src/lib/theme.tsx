import {
  useCallback,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react'
import { ThemeContext, type Theme } from '@/lib/theme-context'

const STORAGE_KEY = 'aetherbite-theme'

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme: Theme = 'light'

  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('dark')
    root.classList.add('light')
    try {
      window.localStorage.setItem(STORAGE_KEY, 'light')
    } catch {
      // Ignore storage access errors
    }
  }, [])

  const setTheme = useCallback((_next: Theme) => {
    // Light mode only
  }, [])

  const toggleTheme = useCallback(() => {
    // Light mode only
  }, [])

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
