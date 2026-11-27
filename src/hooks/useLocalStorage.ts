import { useState, useEffect, useCallback, useRef } from 'react';
import { storageKey, notifyStorage } from '@/lib/workshop-storage';

export function useLocalStorage<T>(key: string, initialValue: T) {
  const initial = useRef(initialValue);
  // Čitanje iz localStorage
  const readValue = useCallback((): T => {
    if (typeof window === 'undefined') {
      return initial.current;
    }

    try {
      const item = window.localStorage.getItem(storageKey(key));
      return item ? (JSON.parse(item) as T) : initial.current;
    } catch (error) {
      console.warn(`Greška pri čitanju localStorage key "${key}":`, error);
      return initial.current;
    }
  }, [key]);

  const [storedValue, setStoredValue] = useState<T>(readValue);

  // Spremanje u localStorage
  const setValue = useCallback(
    (value: T | ((val: T) => T)) => {
      try {
        const valueToStore = value instanceof Function ? value(readValue()) : value;
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(storageKey(key), JSON.stringify(valueToStore));
          notifyStorage(key);
        }
        setStoredValue(valueToStore);
      } catch (error) {
        console.warn(`Greška pri spremanju localStorage key "${key}":`, error);
      }
    },
    [key, readValue]
  );

  // Osluškivanje promjena iz drugih tabova
  useEffect(() => {
    const refresh = () => setStoredValue(readValue());
    const handleStorageChange = (e: StorageEvent) => { if (e.key === storageKey(key)) refresh(); };
    const handleLocal = (e: Event) => { if ((e as CustomEvent).detail?.key === key) refresh(); };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('workshop-storage', handleLocal);
    window.addEventListener('workshop-owner', refresh);
    refresh();
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('workshop-storage', handleLocal);
      window.removeEventListener('workshop-owner', refresh);
    };
  }, [key, readValue]);

  return [storedValue, setValue] as const;
}
