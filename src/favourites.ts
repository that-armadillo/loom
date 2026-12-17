import { useCallback, useEffect, useState } from 'react'
import { fromSearch, toSearch, type WallpaperState } from './core/state'

const KEY = 'loom.favourites'
const MAX = 60

/** A favourite is the same string that goes in a shared link, so it round-trips exactly. */
export const favouriteKey = (state: WallpaperState): string => toSearch(state)

function read(): string[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === 'string' && fromSearch(v) !== null) : []
  } catch {
    return []
  }
}

/**
 * Favourites live in this browser (localStorage), newest first, and stay in
 * sync across tabs. Storage can be blocked: then they last for the visit.
 */
export function useFavourites() {
  const [keys, setKeys] = useState<string[]>(read)

  const commit = useCallback((next: string[]) => {
    setKeys(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      // Blocked or full: keep them in memory only.
    }
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setKeys(read())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const has = useCallback((state: WallpaperState) => keys.includes(favouriteKey(state)), [keys])

  /** Returns whether the wallpaper is a favourite afterwards. */
  const toggle = useCallback(
    (state: WallpaperState): boolean => {
      const key = favouriteKey(state)
      if (keys.includes(key)) {
        commit(keys.filter((k) => k !== key))
        return false
      }
      commit([key, ...keys].slice(0, MAX))
      return true
    },
    [keys, commit],
  )

  const remove = useCallback((key: string) => commit(keys.filter((k) => k !== key)), [keys, commit])

  const items = keys.map((key) => ({ key, state: fromSearch(key)! }))
  return { items, has, toggle, remove }
}
