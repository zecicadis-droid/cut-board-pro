import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useWorkshopCloud } from '@/contexts/WorkshopCloud';

export type UserMode = 'pro' | 'diy';
const KEY = 'cutmaster:user-mode';
const valid = (v: unknown): v is UserMode => v === 'pro' || v === 'diy';

// Izbor iskustva (nije sigurnosna uloga): lokalno + profil prijavljenog korisnika.
export function useUserMode() {
  const { user } = useWorkshopCloud();
  const [mode, setLocal] = useState<UserMode | null>(() => { try { const v = localStorage.getItem(KEY); return valid(v) ? v : null; } catch { return null; } });
  const remember = (next: UserMode) => { setLocal(next); try { localStorage.setItem(KEY, next); } catch { /* privatni nacin */ } };

  useEffect(() => {
    if (!user) return;
    let active = true;
    void supabase.from('profiles').select('user_mode').eq('id', user.id).maybeSingle().then(({ data }) => {
      if (active && valid(data?.user_mode)) remember(data.user_mode);
    });
    return () => { active = false; };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const setMode = (next: UserMode) => {
    remember(next);
    if (user) void supabase.from('profiles').update({ user_mode: next }).eq('id', user.id).then(({ error }) => { if (error) console.warn('user_mode', error.message); });
  };
  return { mode, setMode };
}
