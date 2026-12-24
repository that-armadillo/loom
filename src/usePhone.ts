import { useSyncExternalStore } from 'react'

/** Same breakpoint as the phone layout in `styles.css`. */
const query = window.matchMedia('(max-width: 899px)')

const subscribe = (onChange: () => void) => {
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

export const usePhone = (): boolean => useSyncExternalStore(subscribe, () => query.matches)
