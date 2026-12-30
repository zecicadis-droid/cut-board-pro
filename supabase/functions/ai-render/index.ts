// AI render edge function: validates input, enforces the monthly quota,
// calls the image AI service with the captured 3D scene screenshot, stores the
// result in the private ai-renders bucket and records it in render_history.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const MONTHLY_LIMIT = 5;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STYLES = ['moderan', 'klasican', 'minimalistican', 'industrijski'] as const;
const ANGLES = ['prednji', 'izometrijski', 'iz-ugla-sobe'] as const;

const STYLE_PROMPTS: Record<(typeof STYLES)[number], string> = {
  moderan: 'modern flat-panel furniture with clean lines and matte finishes',
  klasican: 'classic furniture with raised panel fronts, warm wood tones and traditional handles',
  minimalistican: 'minimalist handleless furniture with monochrome surfaces and flush fronts',
  industrijski: 'industrial style furniture with dark metal frames, raw textures and concrete tones',
};

const ANGLE_PROMPTS: Record<(typeof ANGLES)[number], string> = {
  prednji: 'straight-on front view',
  izometrijski: 'three-quarter isometric view',
  'iz-ugla-sobe': 'view from the corner of the room showing depth',
};

function json(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: CORS_HEADERS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const authHeader = req.headers.get('Authorization') ?? '';
  const hasAuthHeader = authHeader.startsWith('Bearer ') && authHeader.length > 'Bearer '.length;
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    { global: { headers: hasAuthHeader ? { Authorization: authHeader } : {} } },
  );

  // Only signed-in users: a browser-supplied id cannot enforce a quota.
  if (!hasAuthHeader) return json({ error: 'Sign in required' }, 401);
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return json({ error: 'Sign in required' }, 401);
  const user = { id: auth.user.id };

  let body: { projectId?: unknown; style?: unknown; angle?: unknown; screenshot?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  const projectId = typeof body.projectId === 'string' && body.projectId.length > 0 && body.projectId.length <= 100 ? body.projectId : null;
  const style = typeof body.style === 'string' && (STYLES as readonly string[]).includes(body.style) ? (body.style as (typeof STYLES)[number]) : null;
  const angle = typeof body.angle === 'string' && (ANGLES as readonly string[]).includes(body.angle) ? (body.angle as (typeof ANGLES)[number]) : null;
  const screenshot = typeof body.screenshot === 'string' && body.screenshot.startsWith('data:image/png;base64,') ? body.screenshot : null;
  if (!projectId || !style || !angle || !screenshot) return json({ error: 'Invalid input' }, 400);

  const base64 = screenshot.slice('data:image/png;base64,'.length);
  if (base64.length * 3 / 4 > MAX_IMAGE_BYTES) return json({ error: 'Screenshot too large' }, 413);

  // Service role client for quota count, storage write and history insert.
  const admin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  );

  // Quota is enforced here, server-side, at the moment of the action.
  let used = 0;
  {
    const monthStart = new Date();
    monthStart.setUTCDate(1);
    monthStart.setUTCHours(0, 0, 0, 0);
    const countQuery = admin
      .from('render_history')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', monthStart.toISOString());
    const { count, error } = await countQuery.eq('user_id', user.id);
    if (error) return json({ error: 'Database unavailable' }, 500);
    used = count ?? 0;
    if (used >= MONTHLY_LIMIT) return json({ error: 'quota', used, limit: MONTHLY_LIMIT }, 429);
  }

  const apiKey = Deno.env.get('IMAGE_AI_API_KEY');
  if (!apiKey) return json({ error: 'missing_key' }, 503);

  const prompt = `Turn this 3D CAD screenshot into a photorealistic interior photograph. Keep the camera angle, proportions, number and position of cabinets, doors, drawers, handles and appliances exactly as shown. Do not add or remove furniture. Keep the colours and wood decors. Remove CAD lines, grid and labels. Style of room, lighting and decoration: ${STYLE_PROMPTS[style]}. Natural daylight, soft shadows, realistic materials, ${ANGLE_PROMPTS[angle] === ANGLE_PROMPTS.prednji ? 'level architectural photo' : 'professional interior photography'}.`;

  let imageData: string | null = null;
  try {
    const form = new FormData();
    form.append('model', 'gpt-image-2.6-sunburst');
    form.append('quality', 'high');
    form.append('prompt', prompt);
    form.append('size', '1536x1024');
    form.append('image', new Blob([Uint8Array.from(atob(base64), c => c.charCodeAt(0))], { type: 'image/png' }), 'scene.png');
    const response = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST', headers: { Authorization: `Bearer ${apiKey}` }, body: form,
    });
    if (!response.ok) {
      const failure = await response.json().catch(() => null);
      console.error('image provider', response.status, failure?.error?.code, failure?.error?.message);
      return json({ error: 'provider', status: response.status, code: failure?.error?.code ?? failure?.error?.type ?? null }, 502);
    }
    const result = await response.json();
    imageData = result?.data?.[0]?.b64_json ?? null;
    if (!imageData) return json({ error: 'unavailable' }, 503);
  } catch {
    return json({ error: 'unavailable' }, 503);
  }

  const path = `${user.id}/${crypto.randomUUID()}.png`;
  {
    const { error } = await admin.storage.from('ai-renders').upload(path, Uint8Array.from(atob(imageData), c => c.charCodeAt(0)), {
      contentType: 'image/png',
      upsert: false,
    });
    if (error) return json({ error: 'Storage unavailable' }, 500);
  }

  {
    const { error } = await admin.from('render_history').insert(
      { user_id: user.id, project_id: projectId, style, angle, image_path: path },
    );
    if (error) return json({ error: 'Database unavailable' }, 500);
  }

  const { data } = await admin.storage.from('ai-renders').createSignedUrl(path, 3600);
  return json({ path, imageUrl: data?.signedUrl ?? null, used: used + 1, limit: MONTHLY_LIMIT });
});

// redeploy: verify_jwt=false so guest requests (no token) reach the function
