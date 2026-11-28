import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { DOCUMENT_KEYS, reconcileDocument, setStorageOwner, storageKey, writeDocument, type DocumentKey } from '@/lib/workshop-storage';
import type { Json } from '@/integrations/supabase/types';

type Meta = { revision: number; dirty: boolean };
type Status = 'local' | 'syncing' | 'synced' | 'offline' | 'error' | 'conflict';
type Cloud = { user: User | null; ready: boolean; status: Status; name: string; recovery: boolean; sync: () => Promise<void>; conflicts: DocumentKey[]; resolve: (choice: 'local' | 'cloud') => Promise<void>; saveName: (name: string) => Promise<void> };
const Context = createContext<Cloud | null>(null);
export function useWorkshopCloud() { const ctx = useContext(Context); if (!ctx) throw new Error('Cloud context missing'); return ctx; }
export function WorkshopCloudProvider({ children }: { children: ReactNode }) {
  const [user,setUser] = useState<User | null>(null), [ready,setReady] = useState(false), [status,setStatus] = useState<Status>('local'), [name,setName] = useState('');
  const [recovery,setRecovery] = useState(()=>window.location.hash.includes('type=recovery'));
  const [conflicts,setConflicts] = useState<DocumentKey[]>([]);
  const current = useRef<string | null>(null), busy = useRef(false), again = useRef(false), syncRef = useRef<() => Promise<void>>(async()=>{});
  const metaKey = (id: string, key: string) => `workshop-sync:${id}:${key}`;
  const readMeta = (id: string,key: string): Meta => { try { return JSON.parse(localStorage.getItem(metaKey(id,key)) ?? '{"revision":0,"dirty":false}'); } catch { return { revision:0,dirty:false }; } };
  const putMeta = (id: string,key: string,meta: Meta) => localStorage.setItem(metaKey(id,key),JSON.stringify(meta));
  const sync = async () => {
    const id = current.current;
    if (!id) return;
    if (!navigator.onLine) { setStatus('offline'); return; }
    if (busy.current) { again.current = true; return; }
    busy.current = true; setStatus('syncing');
    try {
      const verified = await supabase.auth.getUser();
      if (verified.error || verified.data.user?.id !== id) throw new Error('Prijavite se ponovo.');
      const { data,error } = await supabase.from('workshop_documents').select('*').eq('user_id',id);
      if (error) throw error;
      if (current.current !== id) return;
      const found: DocumentKey[] = [];
      for (const key of DOCUMENT_KEYS) {
        if (current.current !== id) return;
        const remote = data.find(d=>d.document_key===key), meta = readMeta(id,key);
        const revision = remote?.revision ?? 0;
        const decision = reconcileDocument(meta.dirty,meta.revision,revision);
        if (decision === 'conflict') { found.push(key); continue; }
        if (decision === 'download' && remote) {
          writeDocument(key,remote.payload,true); putMeta(id,key,{revision,dirty:false});
        } else if (decision === 'upload') {
          const snapshot = localStorage.getItem(storageKey(key));
          if (snapshot === null) continue;
          const result = await supabase.rpc('save_workshop_document',{doc_key:key,doc_payload:JSON.parse(snapshot) as Json,expected_revision:revision});
          if (result.error) throw result.error;
          if (current.current !== id) return;
          if (result.data === -1) { found.push(key); continue; }
          const changed = localStorage.getItem(storageKey(key)) !== snapshot;
          putMeta(id,key,{revision:result.data,dirty:changed});
          if (changed) again.current = true;
        }
      }
      if (current.current === id) { setConflicts(found); setStatus(found.length ? 'conflict' : 'synced'); }
    } catch { if (current.current === id) setStatus(navigator.onLine ? 'error' : 'offline'); }
    finally { busy.current = false; if (again.current) { again.current=false; void syncRef.current(); } }
  };
  syncRef.current = sync;
  useEffect(()=>{
    let alive = true;
    const apply = async (next: User | null) => {
      if (!alive) return;
      const changed = current.current !== (next?.id ?? null);
      current.current = next?.id ?? null;
      if (changed) { setStorageOwner(current.current); setName(''); setConflicts([]); }
      setUser(next);
      if (changed && next) setReady(false);
      if (!next) { setStatus('local'); setReady(true); return; }
      if (changed) {
        const profile = await supabase.from('profiles').select('display_name').eq('id',next.id).maybeSingle();
        if (alive && current.current === next.id) setName(profile.data?.display_name ?? '');
      }
      await syncRef.current();
      if (alive && current.current === next.id) setReady(true);
    };
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event,session)=> { if(event==='PASSWORD_RECOVERY') setRecovery(true); if(event==='SIGNED_OUT') setRecovery(false); setTimeout(()=>void apply(session?.user ?? null),0); });
    void supabase.auth.getUser().then(result=> { if (result.data.user) void apply(result.data.user); else if (!navigator.onLine) void supabase.auth.getSession().then(s=>apply(s.data.session?.user ?? null)); else void apply(null); });
    const onChange = (e: Event) => {
      const {key,remote} = (e as CustomEvent).detail ?? {};
      const id = current.current;
      if (!id || remote || !DOCUMENT_KEYS.includes(key)) return;
      putMeta(id,key,{...readMeta(id,key),dirty:true});
      setStatus(navigator.onLine ? 'syncing' : 'offline');
      clearTimeout(timer); timer = window.setTimeout(()=>void syncRef.current(),700);
    };
    let timer: number | undefined;
    const reconnect = () => void syncRef.current();
    const offline = () => { if (current.current) setStatus('offline'); };
    const focus = () => { if (document.visibilityState === 'visible') reconnect(); };
    window.addEventListener('workshop-storage',onChange); window.addEventListener('online',reconnect); window.addEventListener('offline',offline); window.addEventListener('focus',reconnect); document.addEventListener('visibilitychange',focus);
    return ()=>{ alive=false; subscription.unsubscribe(); clearTimeout(timer); window.removeEventListener('workshop-storage',onChange); window.removeEventListener('online',reconnect); window.removeEventListener('offline',offline); window.removeEventListener('focus',reconnect); document.removeEventListener('visibilitychange',focus); };
  },[]);
  const resolve = async (choice: 'local' | 'cloud') => {
    const id = current.current; if (!id) return;
    const verified = await supabase.auth.getUser(); if (verified.error || verified.data.user?.id !== id) throw new Error('Prijavite se ponovo.');
    const {data,error} = await supabase.from('workshop_documents').select('*').eq('user_id',id);
    if (error) throw error;
    if (current.current !== id) return;
    for (const key of conflicts) {
      const remote = data.find(d=>d.document_key===key); if (!remote) continue;
      // Keep a local safety copy of the replaced version for recovery.
      localStorage.setItem(`workshop-backup:${id}:${key}:${Date.now()}`, choice === 'cloud' ? localStorage.getItem(storageKey(key)) ?? 'null' : JSON.stringify(remote.payload));
      if (choice === 'cloud') writeDocument(key,remote.payload,true);
      putMeta(id,key,{revision:remote.revision,dirty:choice==='local'});
    }
    setConflicts([]); await syncRef.current();
  };
  const saveName = async (value: string) => {
    if (!user) return;
    const {error} = await supabase.from('profiles').update({display_name:value.trim()}).eq('id',user.id);
    if (error) throw error; setName(value.trim());
  };
  return <Context.Provider value={{user,ready,status,name,recovery,sync,conflicts,resolve,saveName}}>{ready ? <div key={user?.id ?? 'guest'}>{children}</div> : <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground">Učitavanje radionice…</div>}</Context.Provider>;
}
