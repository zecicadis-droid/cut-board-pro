import { fitRun } from './kitchen';
import type { FurnitureKind, FurnitureRun, KitchenModule } from './kitchen';

// Cijena preuzimanja: kad se uvede naplata, ukljuciti i dodati provjeru na SERVERU.
export const CUTLIST_PAID = false;

// Jednostavno prepoznavanje opisa (bez AI servisa).
export function parseDescription(text: string) {
  const t = text.toLowerCase();
  const kind: FurnitureKind = /\bl[ -]?(kuhinj|oblik)|na slovo l|ugaon/.test(t) ? 'l' : /\bu[ -]?(kuhinj|oblik)|na slovo u/.test(t) ? 'u' : /paraleln/.test(t) ? 'parallel'
    : /plakar/.test(t) ? 'closet' : /komod/.test(t) ? 'sideboard' : /stepeni|potkrov|kos[iu]/.test(t) ? 'understairs' : /ormar/.test(t) ? 'wardrobe' : 'straight';
  const sizes = [...t.matchAll(/(\d+(?:[.,]\d+)?)\s*(mm|cm|m)(?![a-z0-9²])/g)].map(m => Math.round(Number(m[1].replace(',', '.')) * (m[2] === 'm' ? 1000 : m[2] === 'cm' ? 10 : 1))).filter(v => v >= 900 && v <= 10000);
  return { kind, length: sizes[0], side: sizes[1], oak: /hrast|drvo|drveni/.test(t), white: /bijel|bjel/.test(t), split: /do plafona|dva dijela|iz dva/.test(t), dishwasher: /perilic|ma[sš]in[ua] (za )?su[dđ]/.test(t), microwave: /mikrovaln|mikrotalasn/.test(t), hood: /\bnap[aue]\b|aspirator/.test(t) };
}

// Redoslijed: frizider, odlaganje, sudoper, priprema, ploca, odlaganje, rerna.
// Dodaje trazene aparate na vec slozen red.
export function withAppliances(run: FurnitureRun, want: { dishwasher?: boolean; microwave?: boolean; hood?: boolean }): FurnitureRun {
  const modules = run.modules.map(m => ({ ...m }));
  const drawer = modules.find(m => m.style === 'drawers' && m.width >= 600), hob = modules.find(m => m.style === 'hob');
  if (want.dishwasher && drawer) {
    const rest = drawer.width - 600;
    drawer.style = 'dishwasher'; drawer.width = 600;
    if (rest >= 300) modules.splice(modules.indexOf(drawer) + 1, 0, { id: crypto.randomUUID(), width: rest, style: 'doors', upper: 'doors' });
  }
  if (want.hood && hob) hob.upper = 'hood';
  const free = modules.find(m => m.style === 'doors' && m.width >= 450 && m.upper === 'doors');
  if (want.microwave && free) free.upper = 'microwave';
  return fitRun({ ...run, modules });
}

// AI odgovor pretvara se u recenicu koju parseDescription sigurno razumije.
export function canonical(a: Record<string, unknown>) {
  const kinds: Record<string, string> = { l: 'L kuhinja', u: 'U kuhinja', parallel: 'paralelna kuhinja', closet: 'plakar', wardrobe: 'ormar', sideboard: 'komoda', understairs: 'ispod stepenica' };
  const mm = (v: unknown) => (typeof v === 'number' && v > 0 ? `${Math.round(v)} mm` : '');
  return [kinds[String(a.kind)] ?? 'kuhinja', mm(a.length), mm(a.side), a.white && 'bijela', a.oak && 'hrast', a.split && 'do plafona', a.dishwasher && 'perilica', a.microwave && 'mikrovalna', a.hood && 'napa'].filter(Boolean).join(' ');
}

export function ergonomicRun(run: FurnitureRun): FurnitureRun {
  const m = (width: number, style: KitchenModule['style'], upper: KitchenModule['upper'] = 'doors'): KitchenModule => ({ id: crypto.randomUUID(), width, style, upper });
  const L = run.length;
  if (L < 2000) return run;
  const fridge = L >= 2800, oven = L >= 3800;
  const fixed = (fridge ? 600 : 0) + 800 + 600 + (oven ? 600 : 0);
  let free = L - fixed;
  const take = (want: number) => { const w = Math.min(want, free); if (w < 300) return 0; free -= w; return w; };
  const before = take(460), after = take(380), prep = take(900);
  const rest: KitchenModule[] = [];
  while (free >= 300) { const w = free > 900 ? 600 : Math.min(free, 900); rest.push(m(w, 'doors')); free -= w; }
  const list = [fridge && m(600, 'fridge', 'none'), before && m(before, 'doors'), m(800, 'sink'), prep && m(prep, 'drawers'), m(600, 'hob', 'hood'), after && m(after, 'doors'), ...rest, oven && m(600, 'oven')];
  return fitRun({ ...run, modules: list.filter(Boolean) as KitchenModule[] });
}

export function ergonomicWarnings(run?: FurnitureRun): string[] {
  if (!run) return [];
  const list = run.modules, out: string[] = [];
  const at = (s: string) => list.findIndex(x => x.style === s);
  const counter = (from: number, step: number) => { let sum = 0; for (let i = from + step; list[i] && !['fridge', 'tall', 'sink', 'hob'].includes(list[i].style ?? ''); i += step) sum += list[i].width; return sum; };
  for (const [style, name, big, small] of [['sink', 'Sudoper', 610, 455], ['hob', 'Ploča za kuhanje', 380, 305]] as const) {
    const i = at(style);
    if (i < 0) continue;
    const sides = [counter(i, -1), counter(i, 1)].sort((a, b) => b - a);
    if (sides[0] < big || sides[1] < small) out.push(`${name}: preporuka je radna površina ${big} mm s jedne i ${small} mm s druge strane.`);
  }
  const s = at('sink'), h = at('hob');
  if (s >= 0 && h >= 0 && Math.abs(s - h) === 1) out.push('Sudoper i ploča su jedan do drugog: ostavite radnu površinu između.');
  if (list.some((x, i) => x.style === 'hob' && [list[i - 1], list[i + 1]].some(n => n?.style === 'fridge' || n?.style === 'tall'))) out.push('Ploča za kuhanje je uz frižider ili visoku kolonu.');
  return out;
}
