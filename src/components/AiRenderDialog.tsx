import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FileImage, ImageIcon, Loader2, Sparkles, ShieldOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';

const STYLES = [
  { value: 'moderan', label: 'Moderan' },
  { value: 'klasican', label: 'Klasičan' },
  { value: 'minimalistican', label: 'Minimalistički' },
  { value: 'industrijski', label: 'Industrijski' },
] as const;
type Style = (typeof STYLES)[number]['value'];

const ANGLES = [
  { value: 'prednji', label: 'Prednji' },
  { value: 'izometrijski', label: 'Izometrijski' },
  { value: 'iz-ugla-sobe', label: 'Iz ugla sobe' },
] as const;
type Angle = (typeof ANGLES)[number]['value'];

type RenderRow = { id: string; image_path: string; created_at: string; style: string; angle: string; url?: string | null };

const MESSAGES = {
  unavailable: 'AI servis za rendere trenutno nije dostupan. Pokušajte kasnije.',
  quota: 'Dostigli ste mjesečni limit rendera. Limit se obnavlja prvog dana sljedećeg mjeseca.',
  generic: 'Render nije uspio. Pokušajte ponovo.',
} as const;

const ANON_HINT = 'Za izradu AI rendera potrebna je prijava.';

export function captureScene(canvas: HTMLCanvasElement | null): string | null {
  if (!canvas) return null;
  try { return canvas.toDataURL('image/png'); } catch { return null; }
}

function download(url: string, format: 'png' | 'jpg', name: string) {
  const a = document.createElement('a');
  if (format === 'png') {
    a.href = url;
    a.download = `${name}.png`;
    a.click();
    return;
  }
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    a.href = canvas.toDataURL('image/jpeg', 0.92);
    a.download = `${name}.jpg`;
    a.click();
  };
  img.src = url;
}

interface Props { open: boolean; onOpenChange: (open: boolean) => void; projectId: string; screenshot: () => string | null }

export default function AiRenderDialog({ open, onOpenChange, projectId, screenshot }: Props) {
  const [style, setStyle] = useState<Style>('moderan');
  const [angle, setAngle] = useState<Angle>('izometrijski');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [history, setHistory] = useState<RenderRow[]>([]);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const urls = useRef<string[]>([]);

  useEffect(() => {
    if (!open) return;
    void supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session)));
    return () => sub.subscription.unsubscribe();
  }, [open]);

  const loadHistory = useCallback(async () => {
    if (signedIn === null) return;
    if (!signedIn) { setHistory([]); return; }
    const { data } = await supabase
      .from('render_history')
      .select('id, image_path, created_at, style, angle')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false })
      .limit(20);
    if (!data) return;
    const withUrls = await Promise.all(data.map(async (row: RenderRow) => {
      const { data: signed } = await supabase.storage.from('ai-renders').createSignedUrl(row.image_path, 3600);
      return { ...row, url: signed?.signedUrl ?? null };
    }));
    setHistory(withUrls);
  }, [projectId, signedIn]);

  useEffect(() => {
    if (!open) return;
    setResult(null);
    setMessage('');
    void loadHistory();
    return () => {
      urls.current.forEach(u => URL.revokeObjectURL(u));
      urls.current = [];
    };
  }, [open, loadHistory]);

  const render = async () => {
    const shot = screenshot();
    if (!shot) { setMessage('3D prikaz još nije spreman. Pokušajte za tren.'); return; }
    setBusy(true); setMessage(''); setResult(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) { setMessage('Za AI render se prvo prijavite.'); return; }
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-render`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ projectId, style, angle, screenshot: shot }),
      });
      if (!response.ok) {
        // Prikazi stvarni uzrok, da se moze otkloniti.
        const failure = await response.json().catch(() => null);
        const reasons: Record<string, string> = {
          quota: MESSAGES.quota,
          missing_key: 'Na serveru nije postavljen ključ IMAGE_AI_API_KEY.',
          provider: `AI servis je odbio zahtjev (${failure?.status} ${failure?.code ?? ''}).`,
          'Sign in required': ANON_HINT,
        };
        setMessage(reasons[failure?.error] ?? (response.status === 404 ? 'Funkcija ai-render nije objavljena.' : `${MESSAGES.generic} (${response.status}: ${failure?.error ?? failure?.message ?? 'nepoznato'})`));
        return;
      }
      const body = await response.json();
      if (typeof body?.imageUrl !== 'string') { setMessage(MESSAGES.unavailable); return; }
      if (typeof body?.used === 'number' && typeof body?.limit === 'number') setRemaining(Math.max(0, body.limit - body.used));
      setResult(body.imageUrl);
      void loadHistory();
    } catch {
      setMessage(navigator.onLine ? MESSAGES.generic : MESSAGES.unavailable);
    } finally {
      setBusy(false);
    }
  };

  const save = (format: 'png' | 'jpg', source?: string, stamp?: string) => {
    const url = source ?? result;
    if (!url) return;
    const name = `ai-render-${stamp ?? new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}`;
    if (url.startsWith('blob:')) {
      if (format === 'png') download(url, 'png', name);
      else void fetch(url).then(r => r.blob()).then(blob => {
        const objectUrl = URL.createObjectURL(new Blob([blob], { type: 'image/png' }));
        download(objectUrl, 'jpg', name);
        URL.revokeObjectURL(objectUrl);
      });
      return;
    }
    download(url, format, name);
  };

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-lg">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" />AI render</DialogTitle>
        <DialogDescription>Pretvorite 3D prikaz u realističnu sliku za ponudu klijentu.</DialogDescription>
      </DialogHeader>
      {busy ? <div className="flex flex-col items-center justify-center gap-3 py-12" role="status" aria-live="polite">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Render se izrađuje… to obično traje do minutu.</p>
      </div> : <div className="space-y-4">
        {result && <div className="space-y-2">
          <img src={result} alt="AI render namještaja" className="w-full rounded-lg border border-border" />
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="flex-1" onClick={() => save('png')}><ImageIcon className="h-4 w-4 mr-2" />PNG</Button>
            <Button variant="outline" size="sm" className="flex-1" onClick={() => save('jpg')}><FileImage className="h-4 w-4 mr-2" />JPG</Button>
          </div>
        </div>}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2"><Label htmlFor="render-style">Stil</Label>
            <Select value={style} onValueChange={v => setStyle(v as Style)}>
              <SelectTrigger id="render-style" className="h-12"><SelectValue /></SelectTrigger>
              <SelectContent>{STYLES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
            </Select></div>
          <div className="space-y-2"><Label htmlFor="render-angle">Ugao</Label>
            <Select value={angle} onValueChange={v => setAngle(v as Angle)}>
              <SelectTrigger id="render-angle" className="h-12"><SelectValue /></SelectTrigger>
              <SelectContent>{ANGLES.map(a => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}</SelectContent>
            </Select></div>
        </div>
        {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
        {remaining !== null && remaining > 0 && <p className="text-xs text-muted-foreground">Ostalo je još {remaining} rendera ovog mjeseca.</p>}
        <Button className="w-full h-12" onClick={render} disabled={!signedIn}><Sparkles className="h-4 w-4 mr-2" />Izradi render</Button>
        {!signedIn && <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
          <ShieldOff className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{ANON_HINT}</span>
        </div>}
        {history.length > 0 && <div className="space-y-2 border-t border-border pt-3">
          <p className="text-sm font-medium">Historija rendera</p>
          <ScrollArea className="h-40">
            <ul className="space-y-2 pr-2">
              {history.map(row => <li key={row.id} className="flex items-center gap-2 text-sm">
                {row.url
                  ? <img src={row.url} alt="" className="h-10 w-10 rounded border border-border object-cover" />
                  : <span className="h-10 w-10 rounded border border-border bg-muted" />}
                <span className="flex-1 min-w-0">
                  <span className="block">{STYLES.find(s => s.value === row.style)?.label ?? row.style} · {ANGLES.find(a => a.value === row.angle)?.label ?? row.angle}</span>
                  <span className="block text-xs text-muted-foreground">{new Date(row.created_at).toLocaleString('hr-HR')}</span>
                </span>
                {row.url && <Button variant="ghost" size="icon" aria-label="Preuzmi render" onClick={() => save('png', row.url!, row.id)}><Download className="h-4 w-4" /></Button>}
              </li>)}
            </ul>
          </ScrollArea>
        </div>}
      </div>}
    </DialogContent>
  </Dialog>;
}
