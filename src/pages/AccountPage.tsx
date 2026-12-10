import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Cloud, RefreshCw, LogOut, Save, Download } from 'lucide-react';
import { LovableMark } from '@lovable.dev/cloud-auth-js/react';
import { lovable } from '@/integrations/lovable';
import { supabase } from '@/integrations/supabase/client';
import type { Provider } from '@supabase/supabase-js';
import { useWorkshopCloud } from '@/contexts/WorkshopCloud';
import { useProjects } from '@/hooks/useProjects';
import { storageKey, writeDocument } from '@/lib/workshop-storage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Project, Folder } from '@/types';
import { toast } from 'sonner';
export const SYNC_LABELS = { local:'Na ovom uređaju', syncing:'Sinhronizacija…', synced:'Sinhronizovano', offline:'Bez interneta · promjene čekaju', error:'Sinhronizacija nije uspjela', conflict:'Različite izmjene na uređajima' };
function GoogleMark() { return <svg aria-hidden="true" className="w-[18px] h-[18px]" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>; }
export default function AccountPage({ reset = false }: { reset?: boolean }) {
  const navigate = useNavigate(), cloud = useWorkshopCloud();
  const {projects,folders} = useProjects();
  const [mode,setMode] = useState<'login'|'signup'|'forgot'>('login'), [email,setEmail] = useState(''), [password,setPassword] = useState(''), [displayName,setDisplayName] = useState(cloud.name), [busy,setBusy] = useState(false), [message,setMessage] = useState('');
  const [recovery,setRecovery] = useState(()=>cloud.recovery || window.location.hash.includes('type=recovery'));
  useEffect(()=> { if(cloud.recovery) setRecovery(true); },[cloud.recovery]);
  useEffect(()=>setDisplayName(cloud.name),[cloud.name]);
  useEffect(()=>{ const {data:{subscription}}=supabase.auth.onAuthStateChange(event=>{if(event==='PASSWORD_RECOVERY') setRecovery(true);}); return ()=>subscription.unsubscribe(); },[]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMessage('');
    try {
      if (reset) {
        if (!recovery || !cloud.user) throw new Error('Otvorite važeći link za promjenu lozinke iz emaila.');
        const {error}=await supabase.auth.updateUser({password}); if(error) throw error;
        setRecovery(false); toast.success('Lozinka je promijenjena.'); navigate('/account');
      } else if (mode==='signup') {
        const {error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin, data:{display_name:displayName.trim()}}});
        if(error) throw error; setMessage('Provjerite email i potvrdite registraciju prije prijave.');
      } else if (mode==='forgot') {
        const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:`${window.location.origin}/reset-password`});
        if(error) throw error; setMessage('Ako račun postoji, link za novu lozinku poslan je na email.');
      } else {
        const {error}=await supabase.auth.signInWithPassword({email,password}); if(error) throw error; navigate('/');
      }
    } catch(error) { setMessage(error instanceof Error ? error.message : 'Zahtjev nije uspio. Pokušajte ponovo.'); }
    finally { setBusy(false); }
  };
  // The Lovable OAuth broker (~oauth/initiate) exists only on Lovable hosting;
  // elsewhere the Google button goes straight through the database auth instead.
  const lovableBrokerAvailable = ['lovableproject.com','lovableproject-dev.com','lovable.app','gpt-eng.com','gptengineer.run'].some(z => window.location.hostname === z || window.location.hostname.endsWith('.' + z));
  const oauth = async (provider:'google'|'lovable') => {
    setBusy(true); setMessage('');
    try {
      if (provider === 'google') {
        const {error} = await supabase.auth.signInWithOAuth({provider:'google' as Provider, options:{redirectTo:window.location.origin}});
        if(error) setMessage('Prijava nije uspjela. Pokušajte ponovo.');
        return;
      }
      const result=await lovable.auth.signInWithOAuth(provider,{redirect_uri:window.location.origin}); if(result.error) { setMessage('Prijava nije uspjela. Pokušajte ponovo.'); return; } if(!result.redirected) navigate('/');
    }
    catch { setMessage('Prijava nije uspjela. Pokušajte ponovo.'); } finally {setBusy(false);}
  };
  const importLocal = async () => {
    if (!window.confirm('Dodati projekte i foldere koji su na ovom uređaju u vaš korisnički račun? Postojeći projekti neće biti obrisani.')) return;
    try {
      const local:Project[]=JSON.parse(localStorage.getItem('cutmaster_projects')??'[]');
      const localFolders:Folder[]=JSON.parse(localStorage.getItem('cutmaster_folders')??'[]');
      writeDocument('cutmaster_projects',[...projects,...local.filter(p=>!projects.some(x=>x.id===p.id))]);
      writeDocument('cutmaster_folders',[...folders,...localFolders.filter(f=>!folders.some(x=>x.id===f.id))]);
      if (!localStorage.getItem(storageKey('cutmaster_app_settings'))) { const settings=localStorage.getItem('cutmaster_app_settings'); if(settings) writeDocument('cutmaster_app_settings',JSON.parse(settings)); }
      await cloud.sync(); toast.success('Lokalni projekti su dodani računu.');
    } catch {toast.error('Uvoz nije uspio. Lokalni podaci nisu obrisani.');}
  };
  return <div className="min-h-screen bg-workshop text-foreground"><header className="border-b border-border bg-card px-4 py-3"><div className="max-w-4xl mx-auto flex items-center gap-3"><Button variant="ghost" size="icon" aria-label="Nazad" onClick={()=>navigate('/')}><ArrowLeft/></Button><img src="/icon-512.png" alt="" className="w-8 h-8 rounded-lg"/><h1 className="font-semibold text-lg">{reset?'Nova lozinka':'Korisnički račun'}</h1></div></header><main className="max-w-md mx-auto px-5 py-8 space-y-6">
    {cloud.user && !reset ? <><div className="space-y-2"><Cloud className="w-8 h-8 text-primary"/><h2 className="text-2xl font-bold break-words">{cloud.name || 'Moja radionica'}</h2><p className="text-sm text-muted-foreground break-all">{cloud.user.email}</p><p role="status" className="text-sm font-medium">{SYNC_LABELS[cloud.status]}</p></div><div className="space-y-2"><Label htmlFor="display-name">Ime</Label><Input id="display-name" value={displayName} onChange={e=>setDisplayName(e.target.value)}/><Button variant="outline" onClick={()=>void cloud.saveName(displayName).then(()=>toast.success('Ime je spremljeno.')).catch(()=>toast.error('Ime nije spremljeno. Provjerite internet.'))}><Save/>Spremi ime</Button></div>
      {cloud.conflicts.length>0 && <div className="space-y-3 border-y border-border py-4"><p className="text-sm">Isti podaci mijenjani su na više uređaja. Odaberite verziju; druga ostaje u lokalnoj sigurnosnoj kopiji.</p><div className="flex flex-wrap gap-2">{(['local','cloud'] as const).map(choice=><Button key={choice} variant="outline" onClick={()=> { if(window.confirm('Zamijeniti drugu verziju odabranom?')) void cloud.resolve(choice).catch(()=>toast.error('Promjena nije uspjela.')); }}>{choice==='local'?'Zadrži ovu verziju':'Preuzmi Cloud verziju'}</Button>)}</div></div>}
      <div className="space-y-3"><Button variant="outline" className="w-full" disabled={cloud.status==='syncing'} onClick={()=>void cloud.sync()}><RefreshCw/>Sinhronizuj sada</Button><Button variant="outline" className="w-full" onClick={()=>void importLocal()}><Download/>Dodaj lokalne projekte računu</Button><Button variant="secondary" className="w-full" onClick={async()=> { const {error}=await supabase.auth.signOut(); if(error) toast.error('Odjava nije uspjela.'); else navigate('/'); }}><LogOut/>Odjavi se</Button></div>
    </> : <><h2 className="text-2xl font-bold">{reset?'Postavite novu lozinku':mode==='signup'?'Otvorite račun':mode==='forgot'?'Zaboravljena lozinka':'Prijava'}</h2>{reset && !recovery ? <><p className="text-sm text-muted-foreground">Otvorite link iz emaila za promjenu lozinke.</p><Button onClick={()=>navigate('/account')}>Povratak na prijavu</Button></> : <form onSubmit={submit} className="space-y-4">{!reset && mode==='signup' && <div className="space-y-2"><Label htmlFor="signup-name">Ime</Label><Input id="signup-name" required value={displayName} onChange={e=>setDisplayName(e.target.value)} autoComplete="name"/></div>}{!reset && <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" className="h-12"/></div>}{(reset || mode!=='forgot') && <div className="space-y-2"><Label htmlFor="password">Lozinka</Label><Input id="password" type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==='login'&&!reset?'current-password':'new-password'} className="h-12"/></div>}<Button className="w-full h-12" disabled={busy}>{busy?'Molimo sačekajte…':reset?'Spremi lozinku':mode==='signup'?'Registruj se':mode==='forgot'?'Pošalji link':'Prijavi se'}</Button></form>}
      {!reset && mode!=='forgot' && <div className="space-y-3"><Button variant="outline" className="google-auth w-full h-12" disabled={busy} onClick={()=>void oauth('google')}><GoogleMark/>Nastavi s Googleom</Button>{lovableBrokerAvailable && <Button variant="outline" className="w-full h-12" disabled={busy} onClick={()=>void oauth('lovable')}><LovableMark/>Nastavi s Lovableom</Button>}</div>}
      {!reset && <div className="flex flex-wrap justify-center gap-2"><Button variant="link" onClick={()=>{setMode(mode==='signup'?'login':'signup');setMessage('');}}>{mode==='signup'?'Imam račun':'Otvori račun'}</Button><Button variant="link" onClick={()=>{setMode(mode==='forgot'?'login':'forgot');setMessage('');}}>{mode==='forgot'?'Prijava':'Zaboravljena lozinka'}</Button></div>}
    </>}{message && <p role="status" className="text-sm break-words">{message}</p>}
  </main></div>;
}
