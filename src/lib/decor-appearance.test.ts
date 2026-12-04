import { describe, expect, it } from 'vitest';
import { decorAppearance, panelGrainAxis, textureResolution, textureUploadError } from './decor-appearance';
import { getAllMaterialsFlat } from './materials';
import { boardsToParts, createLayout, drawFurniture, type KitchenConfig } from './kitchen';

describe('Decor textures', () => {
  it('provides an illustrative finish for every existing decor, including MDF', () => {
    const materials = getAllMaterialsFlat();
    expect(materials.length).toBeGreaterThan(70);
    for (const material of materials) {
      expect(['wood','stone','solid']).toContain(decorAppearance(material).pattern);
      expect(decorAppearance(material).roughness).toBeGreaterThan(0);
    }
    expect(decorAppearance({id:'h1145',name:'Hrast Sonoma'}).pattern).toBe('wood');
    expect(decorAppearance({id:'w1000-hg',name:'Bijela visoki sjaj'}).roughness).toBeLessThan(decorAppearance({id:'w1000-matt',name:'Bijela mat'}).roughness);
  });
  it('reduces mobile image resolution', () => { expect(textureResolution(true)).toBe(128); expect(textureResolution(false)).toBe(512); });
  it('follows the cut-list grain axis on fronts, sides and horizontal panels', () => {
    expect(panelGrainAxis({size:[596,716,18],length:716,thickness:18})).toBe(1);
    expect(panelGrainAxis({size:[18,720,560],length:720,thickness:18})).toBe(1);
    expect(panelGrainAxis({size:[564,18,560],length:564,thickness:18})).toBe(0);
  });
  it('does not mutate fabrication dimensions while resolving grain for rotated layouts', () => {
    const config: KitchenConfig = {kind:'l',length:3000,sideLength:2400,uppers:true,body:'h1145',bodyName:'Hrast Sonoma',front:'w1000-matt',frontName:'Bijela mat'};
    const {boards} = drawFurniture(config,createLayout(config));
    const before = boardsToParts(boards,config);
    boards.forEach(panelGrainAxis);
    expect(boardsToParts(boards,config)).toEqual(before);
    expect(boards.some(b=>b.rotation !== 0 && b.rotation !== undefined)).toBe(true);
  });
  it('accepts bitmap uploads and rejects active or oversized files', () => {
    expect(textureUploadError({type:'image/png',size:1000})).toBe('');
    expect(textureUploadError({type:'image/svg+xml',size:1000})).not.toBe('');
    expect(textureUploadError({type:'image/jpeg',size:11*1024*1024})).not.toBe('');
  });
});