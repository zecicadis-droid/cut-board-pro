import { fitRun, isKitchen, type FurnitureRun, type KitchenConfig, type KitchenModule } from './kitchen';

export type OvenPlace = 'tall' | 'base';
type Part = Omit<KitchenModule, 'id'>;

// Redoslijed po pravilima: frizider i visoka kolona na kraju, zatim odlaganje, perilica uz sudoper,
// priprema (ladice) pa ploca s napom. Bez visoke kolone pecnica ide ispod ploce.
export function fullKitchen(runs: FurnitureRun[], config: KitchenConfig, ovens: OvenPlace = 'tall'): FurnitureRun[] {
  if (!isKitchen(config.kind)) return runs;
  const work = runs.filter(r => r.id !== 'O');
  let space = work.reduce((s, r) => s + r.length, 0);
  const take = (w: number) => (space >= w ? ((space -= w), true) : false);
  const sink = take(600), hob = take(600), fridge = take(600), dishwasher = take(600);
  const tower = ovens === 'tall' && take(600);
  const ovenBase = ovens === 'base' && take(600), micro = ovens === 'base' && take(600);
  const prep = take(600), beside = take(400), landing = take(450);
  const list = <T,>(...items: (T | false)[]) => items.filter(Boolean) as T[];
  const tall = list<Part>(fridge && { width: 600, style: 'fridge', upper: 'none' }, tower && { width: 600, style: 'ovens', upper: 'none' });
  const wet = list<Part>(landing && { width: 450, style: 'doors' }, sink && { width: 600, style: 'sink' }, dishwasher && { width: 600, style: 'dishwasher' });
  const cook = list<Part>(
    prep && { width: 600, style: 'drawers' },
    ovenBase && { width: 600, style: 'oven' },
    micro && { width: 600, style: 'open', microwave: true },
    hob && (tower || ovenBase ? { width: 600, style: 'hob', upper: 'hood' } : { width: 600, style: 'oven', cooktop: true, upper: 'hood' }),
    beside && { width: 400, style: 'doors' },
  );
  // Ravna: sve u jednom redu. L/U/paralelna: mokri dio na zidu A, kuhanje i visoki elementi na drugom.
  const plan: Part[][] = work.length === 1 ? [[...tall, ...wet, ...cook]] : work.length === 2 ? [wet, [...cook, ...tall]] : [wet, cook, tall];
  // Sto ne stane u predvidjeni red prelazi u red gdje ima mjesta.
  const filled: Part[][] = plan.map(() => []), waiting: Part[] = [];
  const room = (i: number) => work[i].length - filled[i].reduce((s, m) => s + m.width, 0);
  plan.forEach((items, i) => items.forEach(m => (m.width <= room(i) ? filled[i] : waiting).push(m)));
  for (const m of waiting) { const i = filled.findIndex((_, n) => room(n) >= m.width); if (i >= 0) filled[i].push(m); }
  return runs.map(run => {
    const i = work.indexOf(run);
    if (i < 0) return run;
    const modules = filled[i].map((m, n): KitchenModule => ({ id: `${run.id}-full-${n}`, upper: 'doors', drawers: 3, interior: 'shelves', ...m }));
    // Prazan red popunjava fitRun.
    return fitRun({ ...run, modules: modules.length ? modules : [{ id: `${run.id}-full-0`, width: Math.min(600, run.length), style: 'doors', upper: 'doors' }] });
  });
}
