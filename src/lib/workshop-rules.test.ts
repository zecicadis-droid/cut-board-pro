import { describe,it,expect } from 'vitest';
import { estimateHardware, hingesPerDoor, mergeHardwareCosts } from './hardware';
import { createLayout,drawFurniture,boardsToParts,type KitchenConfig } from './kitchen';
import { calculateNesting } from './nesting';
import { reconcileDocument } from './workshop-storage';
import { calculateProjectPrice } from './price-calculator';
import type { Part } from '@/types';
const config:KitchenConfig={length:600,uppers:false,body:'w980',bodyName:'Bijela',front:'w1000-matt',frontName:'Bijela mat',ceilingHeight:2600};
const part=(length:number,width:number,extra:Partial<Part>={}):Part=>({id:'p',material:'w980',length,width,quantity:1,edgeBanding:{uSmjeruGoda:0,kontraSmjeraGoda:0},...extra});
const settings={sheetLength:2800,sheetWidth:2070,defaultMaterial:'w980'};
describe('Fabrication additions',()=>{
  it('changes only hinge side, not cut dimensions',()=>{const runs=createLayout(config); const before=boardsToParts(drawFurniture(config,runs).boards,config); runs[0].modules[0].hinge='right'; const after=drawFurniture(config,runs).boards; expect(after.find(b=>b.hinge)?.hinge).toBe('right'); expect(boardsToParts(after,config)).toEqual(before);});
  it('independently selects upper door hinge',()=>{const next={...config,uppers:true};const runs=createLayout(next);runs[0].modules[0].upperHinge='right';const boards=drawFurniture(next,runs).boards;expect(boards.find(b=>b.label.includes('G1')&&b.hinge)?.hinge).toBe('right');expect(boards.find(b=>b.label.includes('D1')&&b.hinge)?.hinge).toBe('left');});
  it('builds floor-to-ceiling 2600 mm unit without a worktop or extra upper unit',()=>{const next={...config,uppers:true};const runs=createLayout(next);runs[0].modules[0].style='tall';const boards=drawFurniture(next,runs).boards;const side=boards.find(b=>b.label.includes('bočna'));expect(side?.size).toEqual([18,2450,560]);expect((side?.position[1]??0)+(side?.size[1]??0)/2).toBe(2600);expect(boards.filter(b=>b.role==='counter')).toHaveLength(0);expect(boards.some(b=>b.label.includes('G1'))).toBe(false);expect(boards.filter(b=>b.hinge)).toHaveLength(2);expect(boardsToParts(boards,next).reduce((s,p)=>s+p.quantity,0)).toBe(boards.length);});
});
describe('Hardware estimates',()=>{
  it.each([[900,2],[901,3],[1600,3],[1601,4],[2100,4],[2101,5]])('estimates %s mm door at %s hinges',(height,count)=>expect(hingesPerDoor(height)).toBe(count));
  it('counts three pairs of runners and prices them independently',()=>{const runs=createLayout(config);runs[0].modules[0].style='drawers';const costs=estimateHardware(config,runs,{runners:25});expect(costs.find(c=>c.id==='auto-hardware-runners')).toMatchObject({quantity:3,total:75});expect(costs.find(c=>c.id==='auto-hardware-legs')?.quantity).toBe(4);});
  it('reapplying automatic costs keeps manual costs and never doubles hardware',()=>{const costs=estimateHardware(config,createLayout(config));const manual={id:'manual',name:'Vijci',category:'vijci' as const,quantity:10,pricePerUnit:1,total:10};expect(mergeHardwareCosts([manual,...costs],costs)).toEqual([manual,...costs]);});
});
describe('Nesting rules',()=>{
  it('packs four 1383 × 1018 mm pieces on one 2800 × 2070 mm sheet',()=>{const result=calculateNesting([part(1383,1018,{quantity:4})],settings);expect(result.totalSheets).toBe(1);expect(result.efficiency).toBeCloseTo(97.17,1);expect(result.unplaced).toHaveLength(0);});
  it('never rotates directional oak unless explicitly allowed',()=>{const p=part(2000,2500,{material:'h1145'});expect(calculateNesting([p],settings).unplaced).toHaveLength(1);const result=calculateNesting([{...p,allowRotation:true}],settings);expect(result.sheets[0].pieces[0].rotated).toBe(true);});
  it('uses 2800 × 1220 mm MDF separately from chipboard',()=>{const result=calculateNesting([part(2000,1500),part(2000,1500,{material:'w1000-matt'})],settings);expect(result.totalSheets).toBe(1);expect(result.unplaced?.[0].material).toBe('w1000-matt');const mdf=calculateNesting([part(1000,1000,{material:'w1000-matt'})],settings);expect(mdf.sheets[0].sheetWidth).toBe(1220);});
  it('reports reusable offcuts and prevents any overlap or missing quantity',()=>{const result=calculateNesting([part(800,400,{quantity:8})],settings);expect(result.unplaced).toHaveLength(0);expect(result.sheets.flatMap(s=>s.pieces)).toHaveLength(8);expect(result.sheets[0].offcuts?.length).toBeGreaterThan(0);for(const s of result.sheets)for(const [i,a] of s.pieces.entries())for(const b of s.pieces.slice(i+1)){const w=(p:typeof a)=>p.rotated?p.part.width:p.part.length,h=(p:typeof a)=>p.rotated?p.part.length:p.part.width;expect(a.x+w(a)<=b.x || b.x+w(b)<=a.x || a.y+h(a)<=b.y || b.y+h(b)<=a.y).toBe(true);}});
});
describe('Cloud reconciliation',()=>{
  it('keeps offline edits ready to upload when remote revision is unchanged',()=>expect(reconcileDocument(true,2,2)).toBe('upload'));
  it('does not overwrite concurrent edits from another device',()=>expect(reconcileDocument(true,2,3)).toBe('conflict'));
  it('downloads a new Cloud version when no local edits exist',()=>expect(reconcileDocument(false,2,3)).toBe('download'));
});
describe('Independent board and area pricing',()=>{
  it('charges one square metre at its independent 30 KM price',()=>expect(calculateProjectPrice([part(1000,1000)],settings,{w980:{pricePerSheet:100,pricePerSqm:30}},0,'sqm').totalPrice).toBe(30));
  it('charges a complete board at its 100 KM board price',()=>expect(calculateProjectPrice([part(1400,1035,{quantity:4})],settings,{w980:{pricePerSheet:100,pricePerSqm:30}},0,'sqm').totalPrice).toBe(100));
});
