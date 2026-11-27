export const DOCUMENT_KEYS = ['cutmaster_projects', 'cutmaster_folders', 'cutmaster_app_settings'] as const;
export type DocumentKey = typeof DOCUMENT_KEYS[number];
let owner: string | null = null;
export function setStorageOwner(id: string | null) { owner = id; window.dispatchEvent(new Event('workshop-owner')); }
export function storageKey(key: string) { return owner && DOCUMENT_KEYS.includes(key as DocumentKey) ? `${key}:user:${owner}` : key; }
export function notifyStorage(key: string, remote = false) { window.dispatchEvent(new CustomEvent('workshop-storage', { detail: { key, remote } })); }
export function writeDocument(key: string, value: unknown, remote = false) { localStorage.setItem(storageKey(key), JSON.stringify(value)); notifyStorage(key, remote); }
export type SyncDecision = 'upload' | 'download' | 'conflict' | 'unchanged';
export function reconcileDocument(dirty: boolean, localRevision: number, remoteRevision: number): SyncDecision {
  if (dirty) return localRevision === remoteRevision ? 'upload' : 'conflict';
  return localRevision === remoteRevision ? 'unchanged' : 'download';
}
