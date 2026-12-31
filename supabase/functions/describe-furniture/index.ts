// Opis namjestaja -> strukturirani podaci. Kljuc GEMINI_API_KEY ostaje na serveru.
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const SYSTEM = `Iz opisa namjestaja na bosanskom vrati samo JSON: {"kind":"straight|l|u|parallel|closet|wardrobe|sideboard|understairs","length":broj u mm ili null,"side":broj u mm ili null,"white":bool,"oak":bool,"split":bool (gornji elementi do plafona),"dishwasher":bool,"microwave":bool,"hood":bool}. Ne izmisljaj mjere.`;

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) return json({ error: 'missing_key' }, 503);
  const { text, image } = await req.json().catch(() => ({}));
  const photo = typeof image === 'string' && image.startsWith('data:image/jpeg;base64,') && image.length < 2_000_000;
  if (!photo && (typeof text !== 'string' || !text.trim() || text.length > 600)) return json({ error: 'bad_input' }, 400);
  const content = photo ? [{ type: 'text', text: 'Ovo je rukom crtan namjestaj. Procitaj vrstu i upisane mjere.' }, { type: 'image_url', image_url: { url: image } }] : text;
  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', {
    method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'gemini-3.5-flash-lite', response_format: { type: 'json_object' }, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content }] }),
  });
  if (!response.ok) { console.error('gemini', response.status); return json({ error: 'provider' }, 502); }
  try { return json(JSON.parse((await response.json()).choices[0].message.content)); } catch { return json({ error: 'bad_answer' }, 502); }
});
